// IndexedDB contains only ciphertext. The unwrapped key belongs to this verified tab session.
import type { RecentThread } from "./offline-mail";

const keyName = "new-dawn:offline-vault-key";
const epochName = "new-dawn:staff-session-generation";
const tabLifetime = 30 * 86400000;
const maxBytes = 128 * 1024 * 1024;
export const maxCachedFile = 10 * 1024 * 1024;
type Session = { owner: string; epoch: string; token: string; key: string };
type Entry = {
  id: string;
  token: string;
  at: number;
  bytes: number;
  iv: Uint8Array;
  encrypted: ArrayBuffer;
};
const request = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
async function database() {
  const req = indexedDB.open("new-dawn-offline-mail", 1);
  req.onupgradeneeded = () => {
    const store = req.result.createObjectStore("entries", { keyPath: "id" });
    store.createIndex("capacity", ["at", "bytes"]);
  };
  return request(req);
}
function session(owner?: string): Session | null {
  try {
    const s: Session | null = JSON.parse(
      sessionStorage.getItem(keyName) || "null",
    );
    return s &&
      s.epoch === localStorage.getItem(epochName) &&
      (!owner || s.owner === owner.trim().toLowerCase())
      ? s
      : null;
  } catch {
    return null;
  }
}
export const offlineVaultId = (owner: string) => session(owner)?.token;
export const extendedOfflineEnabled = (owner: string) => !!session(owner);
function pack(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}
function unpack(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
async function cipherKey(s: Session) {
  return crypto.subtle.importKey("raw", unpack(s.key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}
async function keyFor(s: Session, label: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(label),
  );
  return (
    s.token +
    (label.startsWith("file:") ? ":file:" : ":mail:") +
    pack(new Uint8Array(hash))
  );
}
function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
export function forgetExtendedOffline() {
  try {
    const previous: Session | null = JSON.parse(
      sessionStorage.getItem(keyName) || "null",
    );
    sessionStorage.removeItem(keyName);
    if (!previous) return;
    void database()
      .then((db) => {
        const tx = db.transaction("entries", "readwrite"),
          store = tx.objectStore("entries");
        const cursor = store.openCursor(
          IDBKeyRange.bound(previous.token + ":", previous.token + ":\uffff"),
        );
        cursor.onsuccess = () => {
          if (cursor.result) {
            cursor.result.delete();
            cursor.result.continue();
          }
        };
        tx.oncomplete = () => db.close();
        tx.onabort = () => db.close();
      })
      .catch(() => {});
  } catch {
    /* Storage may be unavailable. */
  }
}
export async function enableExtendedOffline(owner: string, epoch: string) {
  const db = await database();
  db.close();
  const verified = JSON.parse(
    sessionStorage.getItem("new-dawn:offline-mail:v1") || "null",
  );
  if (
    !verified ||
    verified.email !== owner.toLowerCase() ||
    verified.epoch !== epoch ||
    verified.locked
  )
    throw Error("Verify your staff session.");
  if (epoch !== localStorage.getItem(epochName))
    throw Error("Sign in again before saving offline mail.");
  if (session(owner)) return;
  forgetExtendedOffline();
  sessionStorage.setItem(
    keyName,
    JSON.stringify({
      owner: owner.toLowerCase(),
      epoch,
      token: crypto.randomUUID(),
      key: pack(crypto.getRandomValues(new Uint8Array(32))),
    }),
  );
}
async function save(s: Session, label: string, bytes: Uint8Array) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const id = await keyFor(s, label);
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(id) },
    await cipherKey(s),
    bytes,
  );
  const db = await database();
  try {
    if (session(s.owner)?.token !== s.token)
      throw Error("Offline session changed.");
    const tx = db.transaction("entries", "readwrite"),
      store = tx.objectStore("entries");
    const finished = done(tx);
    const at = Date.now();
    let size = encrypted.byteLength,
      count = 1;
    const cursor = store.index("capacity").openKeyCursor(null, "prev");
    cursor.onsuccess = () => {
      const item = cursor.result;
      if (!item) {
        store.put({
          id,
          token: s.token,
          at,
          bytes: encrypted.byteLength,
          iv,
          encrypted,
        });
        return;
      }
      if (item.primaryKey !== id) {
        const [saved, bytes] = item.key as [number, number];
        if (
          saved < at - tabLifetime ||
          size + bytes > maxBytes ||
          count >= 5000
        )
          store.delete(item.primaryKey);
        else {
          size += bytes;
          count++;
        }
      }
      item.continue();
    };
    await finished;
  } finally {
    db.close();
  }
}
type Payload =
  | { type: "preview" | "thread"; thread: RecentThread }
  | { type: "removed"; key: string };
export async function removeOfflineThread(owner: string, key: string) {
  const s = session(owner);
  if (s) await save(s, "thread:" + key, encode([{ type: "removed", key }]));
}
const encode = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value));
export async function saveOfflineThreads(
  owner: string,
  threads: RecentThread[],
  preview: boolean,
) {
  const s = session(owner);
  if (!s || !threads.length) return;
  // Keep each page's excerpts together to avoid a database write per mailbox row.
  const batch = preview ? threads : threads.slice(0, 1);
  await save(
    s,
    (preview ? "page:" : "thread:") + batch[0].key,
    encode(
      batch.map((thread) => ({ type: preview ? "preview" : "thread", thread })),
    ),
  );
}
export const fileKey = (account: string, message: string, file: string) =>
  JSON.stringify([account, message, file]);
export async function saveOfflineFile(
  owner: string,
  key: string,
  bytes: ArrayBuffer,
) {
  const s = session(owner);
  if (!s || bytes.byteLength > maxCachedFile)
    throw Error("Choose a file up to 10 MB with offline access enabled.");
  await save(s, "file:" + key, new Uint8Array(bytes));
}
async function readEntries(s: Session, id?: string) {
  const db = await database();
  try {
    const store = db.transaction("entries").objectStore("entries");
    const result: Entry[] = id
      ? [await request(store.get(id))].filter(Boolean)
      : await request(
          store.getAll(
            IDBKeyRange.bound(s.token + ":mail:", s.token + ":mail:\uffff"),
          ),
        );
    return result
      .filter((r) => r.token === s.token && r.at >= Date.now() - tabLifetime)
      .sort((a, b) => b.at - a.at);
  } finally {
    db.close();
  }
}
const decode = async (s: Session, r: Entry) =>
  crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: r.iv,
      additionalData: new TextEncoder().encode(r.id),
    },
    await cipherKey(s),
    r.encrypted,
  );
export async function readOfflineFile(owner: string, key: string) {
  const s = session(owner);
  if (!s) return;
  const [record] = await readEntries(s, await keyFor(s, "file:" + key));
  if (!record) return;
  const bytes = await decode(s, record);
  return session(owner)?.token === s.token
    ? new Blob([bytes], { type: "application/octet-stream" })
    : undefined;
}
export async function readOfflineThreads(
  owner: string,
): Promise<RecentThread[]> {
  const s = session(owner);
  if (!s) return [];
  const records = await readEntries(s),
    threads = new Map<string, RecentThread>();
  const removed = new Set<string>();
  for (const item of records) {
    if (session(owner)?.token !== s.token) return [];
    try {
      // Files use a different authenticated record namespace. Only mail records contain a JSON envelope.
      if (!item.id.startsWith(s.token + ":mail:")) continue;
      const rows: Payload[] = JSON.parse(
        new TextDecoder().decode(await decode(s, item)),
      );
      for (const row of rows) {
        if (row.type === "removed") {
          removed.add(row.key);
          continue;
        }
        if (removed.has(row.thread.key)) continue;
        if (
          !threads.has(row.thread.key) ||
          (row.type === "thread" && threads.get(row.thread.key)?.preview)
        )
          threads.set(row.thread.key, row.thread);
      }
    } catch {
      /* Unreadable entries are unavailable offline. */
    }
  }
  return session(owner)?.token === s.token ? [...threads.values()] : [];
}
