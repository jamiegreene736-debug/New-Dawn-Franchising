import { build as esbuild } from "esbuild";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export async function buildOfflineReader(publicDir: string) {
  // This public bundle can render without network dependencies. The service worker
  // never stores authenticated HTML, API responses, or staff conversations.
  const offline = await esbuild({
    entryPoints: ["client/src/offline-entry.tsx"],
    bundle: true,
    write: false,
    outfile: path.join(publicDir, "crm-offline/reader.js"),
    jsx: "automatic",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const offlineDir = path.join(publicDir, "crm-offline");
  await mkdir(offlineDir, { recursive: true });
  const hash = createHash("sha256");
  for (const file of offline.outputFiles) {
    hash.update(file.contents);
    await writeFile(file.path, file.contents);
  }
  const html =
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline inbox · New Dawn</title><link rel="stylesheet" href="/crm-offline/reader.css"></head><body style="margin:0"><div id="root"></div><script defer src="/crm-offline/reader.js"></script></body></html>';
  await writeFile(offlineDir + "/reader.html", html);
  hash.update(html);
  const worker = await readFile("client/public/crm-offline-worker.js", "utf8");
  await writeFile(
    path.join(publicDir, "crm-offline-worker.js"),
    worker.replace("__OFFLINE_VERSION__", hash.digest("hex").slice(0, 16)),
  );
}
