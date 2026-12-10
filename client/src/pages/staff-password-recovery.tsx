import { useState, type FormEvent } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LoginCopy } from "@/i18n/pages/login";

export type RecoveryView = "login" | "request" | "gmail" | "reset" | "invalid";

type Props = {
  view: Exclude<RecoveryView, "login">;
  token: string | null;
  email: string;
  onEmail: (email: string) => void;
  navigate: (view: RecoveryView) => void;
  clearToken: () => void;
  copy: LoginCopy;
};

const secondary = "text-sm font-medium underline underline-offset-4";
const fieldStyle = "h-11 rounded-[10px] px-3.5 text-base md:text-[15px]";

export function StaffPasswordRecovery({ view, token, email, onEmail, navigate, clearToken, copy }: Props) {
  const t = copy.recovery;
  const [busy, setBusy] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState(view === "invalid");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [googleAppPassword, setGoogleAppPassword] = useState("");
  const gmailSetup = view === "gmail";
  const requesting = view === "request" || gmailSetup;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || completed) return;
    setError("");
    const credential = googleAppPassword.replace(/\s/g, "");
    if (gmailSetup && !/^[A-Za-z0-9]{16}$/.test(credential)) {
      setError(t.gmailPasswordRule);
      return;
    }
    if (!requesting) {
      if (!password.trim() || [...password].length < 12 || new TextEncoder().encode(password).length > 72) {
        setError(t.passwordRule);
        return;
      }
      if (confirmation !== password) {
        setError(t.mismatch);
        return;
      }
    }
    setBusy(true);
    setGoogleAppPassword("");
    try {
      const response = await fetch("/api/auth/staff-password/" + (requesting ? "request" : "reset"), {
        method: "POST", redirect: "error", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requesting
          ? { email: email.trim(), ...(gmailSetup && { googleAppPassword: credential }) }
          : { token, password }),
      });
      if (response.status === 429) {
        setError(t.wait);
      } else if (!requesting && [400, 404, 410].includes(response.status)) {
        setInvalid(true); clearToken(); setPassword(""); setConfirmation("");
      } else if (!response.ok) {
        setError(copy.errors.generic);
      } else {
        setCompleted(true); clearToken(); setPassword(""); setConfirmation("");
      }
    } catch {
      setError(copy.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-7 space-y-4">
    <h3 className="text-xl font-semibold">{gmailSetup ? t.gmailTitle : requesting ? t.requestTitle : t.resetTitle}</h3>
    {invalid ? <>
      <p role="alert">{t.invalid}</p>
      <button className={secondary} type="button" onClick={() => navigate("request")}>{t.newLink}</button>
    </> : completed ? <p role="status">{gmailSetup ? t.gmailRequested : requesting ? t.requested : t.changed}</p> :
      <form className="space-y-4" onSubmit={submit}>
        {requesting ? <div className="space-y-2">
          <p className="text-sm">{gmailSetup ? t.gmailHelp : t.requestHelp}</p>
          <Label htmlFor="recovery-email">{copy.emailLabel}</Label>
          <Input id="recovery-email" className={fieldStyle} type="email" autoComplete="email" value={email} required
            maxLength={254} onChange={event => onEmail(event.target.value)} />
          {gmailSetup && <>
            <p className="text-sm">{t.gmailInstructions}</p>
            <a className={secondary} href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">{t.gmailCreate}</a>
            <Label className="block pt-2" htmlFor="recovery-app-password">{t.gmailPassword}</Label>
            <Input id="recovery-app-password" className={fieldStyle} type="password" autoComplete="off"
              autoCapitalize="none" spellCheck={false} value={googleAppPassword} required maxLength={128}
              onChange={event => setGoogleAppPassword(event.target.value)} />
          </>}
        </div> : <>
          <Label htmlFor="recovery-password">{t.newPassword}</Label>
          <Input id="recovery-password" className={fieldStyle} type="password" autoComplete="new-password"
            aria-describedby="recovery-policy" value={password} required onChange={event => setPassword(event.target.value)} />
          <p id="recovery-policy" className="text-sm">{t.passwordRule}</p>
          <Label htmlFor="recovery-confirm">{t.confirm}</Label>
          <Input id="recovery-confirm" className={fieldStyle} type="password" autoComplete="new-password"
            value={confirmation} required onChange={event => setConfirmation(event.target.value)} />
        </>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy} className="nd-btn nd-btn-primary w-full disabled:opacity-70">
          {requesting ? t.send : t.save}
        </button>
      </form>}
    {view === "request" && <div><button type="button" className={secondary}
      onClick={() => navigate("gmail")}>{t.gmailLink}</button></div>}
    <div><button type="button" className={secondary} onClick={() => navigate("login")}>{t.back}</button></div>
  </div>;
}
