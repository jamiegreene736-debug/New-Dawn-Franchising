import { createHash, randomBytes } from "node:crypto";
import type { Express } from "express";
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";
import { providerConfig } from "./staff-mailboxes/access";
import { staffPasswordRecord } from "./staff-password-recovery";

const domain = "newdawnfranchising.com";
const loginPage = "/login?portal=staff";
const callback = "/api/crm/mailboxes/oauth/google";
const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const random = () => randomBytes(32).toString("base64url");

declare module "express-session" {
  interface SessionData {
    staffGoogleLogin?: { state: string; verifier: string; nonce: string; until: number; hint?: string };
  }
}

export function verifiedStaffEmail(claims: JWTPayload, nonce: string, eligible: (email: string) => boolean, hint?: string) {
  const email = typeof claims.email === "string" ? claims.email.toLowerCase() : "";
  if (!claims.sub || claims.nonce !== nonce || claims.email_verified !== true || claims.hd !== domain ||
      !email.endsWith("@" + domain) || (hint && email !== hint) || !eligible(email)) return null;
  return email;
}

export function registerStaffGoogleLogin(app: Express, eligible: (email: string) => boolean) {
  app.get("/api/auth/staff-google", (req, res) => {
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    try {
      const cfg = providerConfig("google");
      const supplied = typeof req.query.email === "string" ? req.query.email.trim().toLowerCase() : "";
      const hint = /^[^@\s]{1,64}@newdawnfranchising\.com$/.test(supplied) ? supplied : undefined;
      const state = "login." + random(), verifier = random(), nonce = random();
      req.session.staffGoogleLogin = { state, nonce, verifier, hint, until: Date.now() + 600_000 };
      const params = new URLSearchParams({
        client_id: cfg.clientId, redirect_uri: cfg.redirect, response_type: "code", scope: "openid email",
        hd: domain, state, nonce, code_challenge_method: "S256",
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
      });
      if (hint) params.set("login_hint", hint);
      req.session.save(error => res.redirect(303, error ? loginPage + "&google=failed" : cfg.auth + "?" + params));
    } catch {
      res.redirect(303, loginPage + "&google=failed");
    }
  });

  // Share the registered redirect URI. Mailbox authorizations keep their original
  // handler, scopes and session checks. Login codes only establish a portal session.
  app.get(callback, async (req, res, next) => {
    if (typeof req.query.state !== "string" || !req.query.state.startsWith("login.")) return next();
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    const attempt = req.session.staffGoogleLogin;
    const failed = () => res.redirect(303, loginPage + "&google=failed");
    if (!attempt || attempt.state !== req.query.state || attempt.until <= Date.now()) return failed();
    delete req.session.staffGoogleLogin;
    if (typeof req.query.code !== "string" || req.query.error) return failed();
    try {
      const cfg = providerConfig("google");
      const exchange = await fetch(cfg.token, { method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
        body: new URLSearchParams({ grant_type: "authorization_code", code: req.query.code,
          redirect_uri: cfg.redirect, client_id: cfg.clientId, client_secret: cfg.secret, code_verifier: attempt.verifier }) });
      if (!exchange.ok) return failed();
      const tokens = await exchange.json();
      const { payload } = await jwtVerify(tokens.id_token, googleKeys, {
        issuer: ["https://accounts.google.com","accounts.google.com"], audience: cfg.clientId,
        algorithms: ["RS256"], requiredClaims: ["exp","iat","sub","nonce"],
      });
      if ((payload.azp && payload.azp !== cfg.clientId) || (Array.isArray(payload.aud) && payload.aud.length > 1 && !payload.azp)) return failed();
      const email = verifiedStaffEmail(payload, attempt.nonce, eligible, attempt.hint);
      if (!email) return failed();
      const version = (await staffPasswordRecord(email))?.version ?? 0;
      await new Promise<void>((resolve, reject) => req.session.regenerate(e => e ? reject(e) : resolve()));
      req.session.adminId = email;
      req.session.staffPasswordVersion = version;
      await new Promise<void>((resolve, reject) => req.session.save(e => e ? reject(e) : resolve()));
      res.redirect(303, loginPage + "&google=complete");
    } catch {
      return failed();
    }
  });
}
