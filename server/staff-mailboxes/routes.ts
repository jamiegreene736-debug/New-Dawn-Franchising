import {mailFormat,validFormat} from "../../shared/mail-compose-format";
import {providerSplitsRouter} from "./provider-splits";
import { changeFolder, changeFolderInput, folderMessages, personalInboxPage } from "./triage";
import { replayOfflineSend } from "./offline-send";
import { cleanupStillMatches } from "../../shared/mail-cleanup";
import { archiveRuleRouter } from "./archive-rules";
import { queuePrivateDraft, scheduleFields } from "../mail-outbox";
import { prepareInbox } from "../lead-inbox-store";
import { InboxError } from "../lead-inbox-instantly";
import express, { Router, type ErrorRequestHandler } from "express";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { pool } from "../db";
import { configuredImapAccounts, environmentImapPassword, listStaffAccounts, permittedImapAccounts } from "./imap-access";
import { FRANCHISING_MAILBOX } from "../email-service";
import { encryptionKey } from "./crypto";
import { limitGmailVerification, saveVerifiedGmailPassword } from "./app-password-store";
import { sharedMailReplyTicket } from "../reply-presence";
import { verifyGoogleAppPassword } from "./verify-google";
import {
  getStaffMailboxAccess,
  MailError,
  providerConfig,
  seal,
  staffMailboxOwner,
  tokenBinding,
  tokenExchange,
  unseal,
} from "./access";
import {
  archiveMailThread,
  attachToMailDraft,
  attachmentBytes,
  fileMail,
  mailFolders,
  listMail,
  markMailRead,
  starMail,
  trashMail,
  providerRequest,
  readMailThread,
  saveMailDraft,
} from "./provider";
import type { MailProvider } from "../../shared/staff-mailboxes";

const provider = z.enum(["google", "microsoft"]);
const connectRequest = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("google"), target: z.literal("personal").optional() }),
  z.object({ provider: z.literal("microsoft"), target: z.never().optional() }),
]);
const resource = z
  .string()
  .min(1)
  .max(4096)
  .refine((v) => v !== "." && v !== ".." && !/[\u0000-\u001f]/.test(v));
const address = z.string().email().max(320);
const gmailCredential = z.object({
  target: z.enum(["personal", "shared"]),
  appPassword: z.string().max(128).transform((value) => value.replace(/\s/g, "")).pipe(z.string().regex(/^[a-zA-Z0-9]{16}$/)),
}).strict();
const compose = z.object({
  to: z.array(address).max(100),
  cc: z.array(address).max(100).default([]),
  bcc: z.array(address).max(100).default([]),
  subject: z
    .string()
    .max(998)
    .refine((v) => !/[\r\n]/.test(v)),
  body: z.string().max(80000),
  format:mailFormat.optional(),
  expectedVersion:resource.optional(), preserveBody:z.boolean().optional(),
  draftId: resource.optional(),
  replyId: resource.optional(),
  forwardId: resource.optional(),
}).refine(v=>validFormat(v.body,v.format),"Formatting must match the message text.");
const hash = (s: string) => createHash("sha256").update(s).digest("base64url");
function configured(p: MailProvider) {
  try {
    providerConfig(p);
    return true;
  } catch {
    return false;
  }
}

export function createStaffMailboxRouter(): Router {
  const r = Router();
  r.use((req, res, next) => {
    res.locals.owner = staffMailboxOwner(req);
    res.set({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" });
    const expectedOwner = req.get("X-Offline-Owner");
    if (expectedOwner && expectedOwner !== res.locals.owner)
      return res.status(403).json({ message: "The offline mailbox session changed." });
    if (req.method === "POST" && !req.is("application/json"))
      return res.status(415).json({ message: "Send a JSON request" });
    next();
  });
  r.get("/", async (_req, res) => {
    res.json({
      accounts: await listStaffAccounts(res.locals.owner),
      appPassword: {
        available: Buffer.from(process.env.STAFF_MAILBOX_ENCRYPTION_KEY || "", "base64").length === 32,
        personalEmail: res.locals.owner,
        sharedEmail: FRANCHISING_MAILBOX,
      },
      configured: { google: configured("google"), microsoft: configured("microsoft") },
    });
  });
  r.post("/google-app-password", async (req, res) => {
    const { target, appPassword } = gmailCredential.parse(req.body);
    const owner: string = res.locals.owner;
    const email = target === "shared" ? FRANCHISING_MAILBOX : address.parse(owner);
    encryptionKey();
    await limitGmailVerification(owner, email);
    await verifyGoogleAppPassword(email, appPassword);
    await saveVerifiedGmailPassword(email, appPassword, owner);
    res.json({ account: configuredImapAccounts(owner, [email]).find((a) => a.email === email) });
  });
  r.post("/connect", async (req, res) => {
    const { provider: p, target } = connectRequest.parse(req.body);
    const expectedEmail = target === "personal" ? address.parse(res.locals.owner) : null;
    const cfg = providerConfig(p);
    const state = randomBytes(32).toString("base64url"),
      verifier = randomBytes(48).toString("base64url");
    await pool.query("DELETE FROM staff_mailbox_oauth WHERE expires_at < now()");
    await pool.query(
      `INSERT INTO staff_mailbox_oauth(state_hash,session_hash,owner_id,provider,verifier,expected_email,expires_at)
      VALUES($1,$2,$3,$4,$5,$6,now()+interval '10 minutes')`,
      [hash(state), hash(req.sessionID), res.locals.owner, p, seal(verifier, state), expectedEmail],
    );
    const query = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: cfg.redirect,
      response_type: "code",
      scope: cfg.scope,
      state,
      code_challenge: hash(verifier),
      code_challenge_method: "S256",
      prompt: p === "google" ? "consent select_account" : "select_account",
    });
    if (p === "google") query.set("access_type", "offline");
    if (expectedEmail) {
      query.set("login_hint", expectedEmail);
      query.set("prompt", "consent");
    }
    res.json({ url: cfg.auth + "?" + query });
  });
  r.get("/oauth/:provider", async (req, res) => {
    const p = provider.parse(req.params.provider);
    const redirect = (status: string, account?: string) => {
      const search = new URLSearchParams({ connection: status });
      if (account) search.set("account", account);
      return res.redirect(303, "/crm/mailboxes?" + search);
    };
    const state = typeof req.query.state === "string" ? req.query.state : "";
    if (!state || state.length > 128) return redirect("expired");
    const { rows } = await pool.query(
      `DELETE FROM staff_mailbox_oauth WHERE state_hash=$1 AND session_hash=$2
      AND owner_id=$3 AND provider=$4 AND expires_at>now() RETURNING verifier,expected_email`,
      [hash(state), hash(req.sessionID), res.locals.owner, p],
    );
    if (!rows.length) return redirect("expired");
    if (req.query.error || typeof req.query.code !== "string") return redirect("cancelled");
    try {
      const tokens = await tokenExchange(p, {
        grant_type: "authorization_code",
        code: req.query.code,
        redirect_uri: providerConfig(p).redirect,
        code_verifier: unseal(rows[0].verifier, state),
      });
      const info = await providerRequest(
        { provider: p, email: "", accessToken: tokens.access },
        p === "google" ? "/profile" : "?$select=id,mail,userPrincipalName",
      );
      const email = address.parse(info.emailAddress || info.mail || info.userPrincipalName).toLowerCase();
      if (rows[0].expected_email && email !== rows[0].expected_email) return redirect("wrong-account");
      const account = await pool.query(
        `INSERT INTO staff_mailboxes(owner_id,provider,email,tokens) VALUES($1,$2,$3,$4)
        ON CONFLICT(owner_id,provider,email) DO UPDATE SET tokens=EXCLUDED.tokens RETURNING id`,
        [res.locals.owner, p, email, seal(JSON.stringify(tokens), tokenBinding(res.locals.owner, p, email))],
      );
      return redirect("connected", rows[0].expected_email ? account.rows[0].id : undefined);
    } catch {
      return redirect("failed");
    }
  });
  r.post("/:account/disconnect", async (req, res) => {
    const id = z.string().uuid().parse(req.params.account);
    const owner: string = res.locals.owner;
    const native = permittedImapAccounts(owner).find((a) => a.id === id);
    if (native) {
      if (native.shared) throw new MailError(403, "The shared mailbox is managed by the workspace.");
      const result = await pool.query("DELETE FROM staff_gmail_passwords WHERE email=$1", [owner]);
      const environmentFallback = Boolean(environmentImapPassword(owner));
      if (!result.rowCount) throw new MailError(environmentFallback ? 409 : 404,
        environmentFallback ? "This mailbox uses a workspace-configured credential." : "Mailbox not found");
      return res.json({ ok: true, environmentFallback });
    }
    const result = await pool.query("DELETE FROM staff_mailboxes WHERE id=$1 AND owner_id=$2", [
      id,
      res.locals.owner,
    ]);
    if (!result.rowCount) throw new MailError(404, "Mailbox not found");
    res.json({ ok: true });
  });
  r.use("/:account", async (req, res, next) => {
    res.locals.access = await getStaffMailboxAccess(res.locals.owner, req.params.account);
    next();
  });
  r.use("/:account/splits",providerSplitsRouter());
  r.get("/:account/folders", async (_req, res) =>
    res.json({ folders: await mailFolders(res.locals.access) }),
  );
  r.post("/:account/offline-send", express.json({limit:"1mb",inflate:false}), async (req, res) => {
    const item = await replayOfflineSend(req.session.adminId!, res.locals.owner, req.params.account, res.locals.access, req.body);
    res.status(202).json(item);
  });
  r.use("/:account/archive-rules", archiveRuleRouter());
  r.post("/:account/file", async (req, res) => {
    const data = z.object({ id: resource, folder: resource }).parse(req.body);
    await fileMail(res.locals.access, data.id, data.folder);
    res.json({ ok: true });
  });
  r.post("/:account/triage", async (req, res) => {
    await changeFolder(
      res.locals.owner,
      req.params.account,
      res.locals.access,
      changeFolderInput.parse(req.body),
    );
    res.json({ ok: true });
  });
  r.post("/:account/archive", async (req, res) => {
    const {threadId,expected}=z.object({threadId:resource,expected:z.object({latestId:resource,sender:address}).optional()}).parse(req.body);
    if(expected){
      const latest=(await readMailThread(res.locals.access,threadId)).at(-1);
      if(!cleanupStillMatches(latest,expected))throw new MailError(409,"A conversation changed. Reopen the preview to review its latest message.");
    }
    await archiveMailThread(res.locals.access, threadId);
    res.json({ ok: true });
  });
  r.get("/:account/messages", async (req, res) => {
    if (req.query.folder === "done" || req.query.folder === "snoozed") {
      const q = z.string().max(250).default("").parse(req.query.q);
      const offset = z.coerce.number().int().min(0).max(1000000).default(0).parse(req.query.cursor);
      return res.json(
        await folderMessages(res.locals.owner, req.params.account, req.query.folder, q, offset),
      );
    }
    const params = z
      .object({
        folder: z.enum(["inbox", "sent", "drafts", "all", "starred", "trash"]).default("inbox"),
        nativeFolder: resource.optional(),
        priority: z.enum(["important", "other"]).optional(),
        field:z.enum(["text","from","to","subject"]).optional(),
        unread:z.literal("true").optional().transform(v=>v==="true"),
        q: z.string().trim().max(250).optional(),
        cursor: z.string().max(16000).optional(),
      })
      .parse(req.query);
    if (params.priority && (params.folder !== "inbox" || params.nativeFolder || params.q))
      throw new MailError(400, "Priority splits apply to the inbox only.");
    const page = await listMail(res.locals.access, params);
    if (params.folder === "inbox" && !params.nativeFolder) {
      page.messages = await personalInboxPage(
        res.locals.owner,
        req.params.account,
        res.locals.access.email,
        page.messages,
        !params.cursor && !params.q && !params.unread && !params.priority,
      );
    }
    res.json(page);
  });
  r.get("/:account/threads/:thread", async (req, res) => {
    const messages = await readMailThread(res.locals.access, resource.parse(req.params.thread));
    res.json({ messages, replyTicket: sharedMailReplyTicket(req, res.locals.access, messages[0]?.threadId) });
  });
  r.post("/:account/read", async (req, res) => {
    const data = z.object({ messageId: resource, read: z.boolean() }).parse(req.body);
    await markMailRead(res.locals.access, data.messageId, data.read);
    res.json({ ok: true });
  });
  r.post("/:account/star", async (req, res) => {
    const { messageId, starred } = z.object({ messageId: resource, starred: z.boolean() }).parse(req.body);
    await starMail(res.locals.access, messageId, starred);
    res.json({ ok: true });
  });
  r.post("/:account/trash", async (req, res) => {
    const { messageId, trashed } = z.object({ messageId: resource, trashed: z.boolean() }).parse(req.body);
    await trashMail(res.locals.access, messageId, trashed);
    res.json({ ok: true });
  });
  r.post("/:account/drafts", express.json({limit:"1mb",inflate:false}), async (req, res) => {
    const id = await saveMailDraft(res.locals.access, compose.parse(req.body));
    res.json({ id });
  });
  r.post("/:account/drafts/:draft/send", async (req, res) => {
    const draft = {
      requestId: z.string().uuid().optional().parse(req.body?.requestId) ?? randomUUID(),
      trackReads: z.boolean().optional().parse(req.body?.trackReads),
      draftId: resource.parse(req.params.draft),
      mailboxId: resource.parse(req.params.account),
      mailboxOwner: res.locals.owner,
    };
    const item = await queuePrivateDraft(
      req.session.adminId!,
      draft,
      scheduleFields.parse(req.body ?? {}),
      res.locals.access,
    );
    res.status(202).json(item);
  });
  r.get("/:account/follow-ups", async (req, res) => {
    await prepareInbox();
    const { rows } = await pool.query(
      `SELECT id,subject,thread_id AS "threadId",remind_at AS "remindAt"
      FROM lead_mail_outbox WHERE admin_id=$1 AND mailbox_owner=$2 AND mailbox_id=$3 AND state='sent'
      AND remind_at<=now() AND reminder_ready AND NOT reminder_replied ORDER BY remind_at DESC`,
      [req.session.adminId, res.locals.owner, req.params.account],
    );
    res.json({ items: rows });
  });
  r.put(
    "/:account/drafts/:draft/attachment",
    express.raw({ type: "application/octet-stream", limit: "3mb" }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body) || !req.body.length) throw new MailError(400, "Select an attachment");
      const filename = z
        .string()
        .trim()
        .min(1)
        .max(255)
        .refine((v) => !/[\x00-\x1f]/.test(v))
        .parse(req.query.name);
      await attachToMailDraft(res.locals.access, resource.parse(req.params.draft), filename, req.body);
      res.json({ ok: true });
    },
  );
  r.get("/:account/attachments/:message/:id", async (req, res) => {
    const bytes = await attachmentBytes(
      res.locals.access,
      resource.parse(req.params.message),
      resource.parse(req.params.id),
    );
    const filename = String(req.query.name || "attachment")
      .replace(/[^\w. -]/g, "_")
      .slice(0, 150);
    res
      .set("X-Content-Type-Options", "nosniff")
      .attachment(filename || "attachment")
      .type("application/octet-stream")
      .send(bytes);
  });
  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err?.type === "entity.too.large")
      return res.status(413).json({ message: "Choose an attachment up to 3 MB" });
    if (err instanceof z.ZodError) return res.status(400).json({ message: "Invalid mailbox request" });
    if (err instanceof MailError) return res.status(err.status).json({ message: err.message, code: err.code });
    if (err instanceof InboxError) return res.status(err.status).json({ message: err.message });
    res.status(502).json({ message: "Mailbox request failed. Refresh your mailbox before retrying a send." });
  };
  r.use(errorHandler);
  return r;
}
