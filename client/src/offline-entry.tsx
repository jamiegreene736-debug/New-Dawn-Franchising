import {captureMailtoLaunch} from "./lib/mailto-launch";
import React from "react";
import { createRoot } from "react-dom/client";
import OfflineMail from "./pages/offline-mail";

// Connectivity can return while the service worker is still serving the offline
// document. Wait for the real workspace HTML before leaving the reader.
let checking = false;
async function resumeWorkspace() {
  if (checking || !navigator.onLine || document.hidden) return;
  checking = true;
  try {
    const response = await fetch(location.href, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (response.ok && /<script\b[^>]*\bsrc="\/assets\//.test(await response.text())) location.reload();
  } catch {
    // Stay in the reader until the next connectivity check.
  } finally {
    checking = false;
  }
}
window.addEventListener("online", resumeWorkspace);
document.addEventListener("visibilitychange", resumeWorkspace);
window.setInterval(resumeWorkspace, 3000);
captureMailtoLaunch();
void resumeWorkspace();
createRoot(document.getElementById("root")!).render(<OfflineMail />);
