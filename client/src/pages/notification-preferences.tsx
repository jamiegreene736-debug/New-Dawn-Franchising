import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

type Kind = "mail" | "text" | "dm" | "activity";
type Grant = { id: string; push: boolean; kinds: Kind[] };
type Install = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};
const labels: Record<Kind, string> = {
  mail: "New mail",
  text: "New text message",
  dm: "New direct message",
  activity: "New team activity",
};
const base = "/api/crm/browser-notifications";
const savedKey = (user: string) => "nd:browser-alerts:" + user.toLowerCase();
function local(user: string): Grant | null {
  try {
    return JSON.parse(localStorage.getItem(savedKey(user)) || "null");
  } catch {
    return null;
  }
}
function save(user: string, grant: Grant | null) {
  if (grant) localStorage.setItem(savedKey(user), JSON.stringify(grant));
  else localStorage.removeItem(savedKey(user));
  window.dispatchEvent(new Event("nd-alerts-change"));
}
async function api<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch(base + path, {
    credentials: "include",
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.message || "Browser alerts are unavailable.");
  return data as T;
}
function serverKey(value: string) {
  return Uint8Array.from(
    atob(value.replace(/-/g, "+").replace(/_/g, "/")),
    (char) => char.charCodeAt(0),
  );
}
async function registration() {
  if (!("serviceWorker" in navigator)) return null;
  const active = await navigator.serviceWorker.getRegistration("/crm");
  if (active?.active) return active;
  const registered = await navigator.serviceWorker.register(
    "/crm-offline-worker.js",
    { scope: "/crm" },
  );
  if (registered.active) return registered;
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 6000)),
  ]);
}
let installEvent: Install | null = null;
export function WorkspaceNotificationListener({ userId }: { userId: string }) {
  useEffect(() => {
    const manifest = document.createElement("link");
    manifest.rel = "manifest";
    manifest.href = "/admin.webmanifest";
    const icon = document.createElement("link");
    icon.rel = "apple-touch-icon";
    icon.href = "/admin-icons/icon-192.png";
    const color = document.createElement("meta");
    color.name = "theme-color";
    color.content = "#19191c";
    document.head.append(manifest, icon, color);
    const capture = (e: Event) => {
      e.preventDefault();
      installEvent = e as Install;
      window.dispatchEvent(new Event("nd-alerts-install"));
    };
    const installed = () => {
      installEvent = null;
      window.dispatchEvent(new Event("nd-alerts-install"));
    };
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    let disposed = false,
      running = false;
    const poll = async () => {
      const grant = local(userId);
      if (
        disposed ||
        running ||
        !grant ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      )
        return;
      running = true;
      try {
        if (grant.push) return;
        const { kinds } = await api<{ kinds: Kind[] }>("/poll", {
          id: grant.id,
        });
        if (!kinds.length || disposed || !local(userId)) return;
        const options = {
          body:
            kinds.length === 1 ? labels[kinds[0]] : "New workspace messages",
          tag: "new-dawn-" + kinds.join("-"),
          icon: "/admin-icons/icon-192.png",
          data: {
            path:
              kinds.length !== 1
                ? "/crm"
                : { mail: "/crm", text: "/crm/texts", dm: "/crm/team", activity: "/crm/team?work=activity" }[
                    kinds[0]
                  ],
          },
        };
        const reg =
          "serviceWorker" in navigator
            ? await navigator.serviceWorker.getRegistration("/crm")
            : null;
        if (reg?.active)
          await reg.showNotification("New Dawn Franchising", options);
        else {
          const note = new Notification("New Dawn Franchising", options);
          note.onclick = () => {
            window.focus();
            window.location.assign(options.data.path);
            note.close();
          };
        }
      } catch {
        /* A later poll resumes after a temporary network failure. */
      } finally {
        running = false;
      }
    };
    void poll();
    const timer = window.setInterval(poll, 45000);
    window.addEventListener("nd-alerts-change", poll);
    return () => {
      disposed = true;
      window.clearInterval(timer);
      manifest.remove();
      icon.remove();
      color.remove();
      window.removeEventListener("nd-alerts-change", poll);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installed);
      installEvent = null;
      void navigator.serviceWorker
        ?.getRegistration("/crm")
        .then((reg) =>
          reg?.active?.postMessage({ type: "clear-workspace-notifications" }),
        )
        .catch(() => {});
    };
  }, [userId]);
  return null;
}
export default function NotificationPreferences() {
  const auth = useQuery<{ email: string }>({ queryKey: ["/api/auth/me"] });
  const user = auth.data?.email || "";
  const [grant, setGrant] = useState<Grant | null>(null);
  const [kinds, setKinds] = useState<Kind[]>(["mail", "text", "dm"]);
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("");
  const [install, setInstall] = useState(!!installEvent);
  useEffect(() => {
    if (!user) return;
    let alive = true;
    const current = local(user);
    setGrant(current);
    if (current) setKinds(current.kinds);
    if (current)
      void api<{ enabled: boolean }>("/status?id=" + current.id)
        .then((s) => {
          if (alive && !s.enabled) {
            setGrant(null);
            save(user, null);
          }
        })
        .catch(() => {});
    const update = () => setInstall(!!installEvent);
    window.addEventListener("nd-alerts-install", update);
    return () => {
      alive = false;
      window.removeEventListener("nd-alerts-install", update);
    };
  }, [user]);
  const capable = "Notification" in window && window.isSecureContext;
  async function enable() {
    setBusy(true);
    setNotice("");
    try {
      if (!capable || (await Notification.requestPermission()) !== "granted")
        throw Error("Allow notifications for this site in browser settings.");
      const reg = await registration().catch(() => null);
      let sub: PushSubscription | null = null;
      if (reg?.pushManager) {
        try {
          const { publicKey } = await api<{ publicKey: string }>("/key");
          sub = await reg.pushManager.getSubscription();
          if (sub && !grant) {
            await sub.unsubscribe();
            sub = null;
          }
          if (!sub)
            sub = await reg.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: serverKey(publicKey),
            });
          if (!sub.toJSON().keys) sub = null;
        } catch {
          /* Tab alerts remain available without Web Push. */
        }
      }
      const next: Grant = {
        id: grant?.id ?? crypto.randomUUID(),
        push: !!sub,
        kinds,
      };
      try {
        await api("/enable", {
          id: next.id,
          subscription: sub?.toJSON() ?? null,
          kinds,
        });
      } catch (err) {
        if (!grant && sub) await sub.unsubscribe().catch(() => {});
        throw err;
      }
      save(user, next);
      setGrant(next);
      setNotice(
        sub
          ? "Alerts enabled, including when the workspace is closed."
          : "Alerts enabled while the workspace is open.",
      );
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Unable to enable alerts.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function disable() {
    if (!grant) return;
    setBusy(true);
    setNotice("");
    try {
      await api("/disable", { id: grant.id });
      const reg = await navigator.serviceWorker?.getRegistration("/crm");
      await (
        await reg?.pushManager?.getSubscription()
      )
        ?.unsubscribe()
        .catch(() => {});
      reg?.active?.postMessage({ type: "clear-workspace-notifications" });
      save(user, null);
      setGrant(null);
      setNotice("Browser alerts muted.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Unable to mute alerts.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="nd-alert-settings"
      style={{ padding: "18px 0", borderTop: "1px solid #e4e0e8" }}
    >
      <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Bell size={17} /> Browser notifications
      </h3>
      <p>
        Choose what appears on this device. Alerts show the activity type and
        keep senders and message text private.
      </p>
      <fieldset
        disabled={busy}
        style={{ display: "flex", gap: 14, flexWrap: "wrap", margin: "12px 0" }}
      >
        {(["mail", "text", "dm", "activity"] as const).map((k) => (
          <label
            key={k}
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <input
              type="checkbox"
              checked={kinds.includes(k)}
              onChange={(e) =>
                setKinds((prev) =>
                  e.target.checked ? [...prev, k] : prev.filter((x) => x !== k),
                )
              }
            />
            {{ mail: "Mail", text: "Texts", dm: "Direct messages", activity: "Team mentions and followed threads" }[k]}
          </label>
        ))}
      </fieldset>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          disabled={busy || !capable || !user || !kinds.length}
          onClick={enable}
        >
          {grant ? "Save alert preferences" : "Enable browser alerts"}
        </button>
        {grant && (
          <button type="button" disabled={busy} onClick={disable}>
            Mute this device
          </button>
        )}
        {install && (
          <button
            type="button"
            onClick={async () => {
              const ev = installEvent;
              if (ev) {
                await ev.prompt();
                await ev.userChoice;
                installEvent = null;
                setInstall(false);
              }
            }}
          >
            Install workspace
          </button>
        )}
      </div>
      <p role="status">
        {notice ||
          (grant
            ? grant.push
              ? "Enabled on this device."
              : "Enabled while this workspace is open."
            : !capable
              ? "On iPhone or iPad, add this workspace to the Home Screen, then open it to enable alerts."
              : "Muted on this device.")}
      </p>
    </section>
  );
}
