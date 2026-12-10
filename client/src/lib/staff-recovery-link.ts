// Read once, before React mounts or any login component loads. Fragments never
// reach the server. Keep the secret out of browser history and persistent storage.
export function readStaffRecoveryLink(): string | null {
  if (!/(?:^|\/)login\/?$/.test(window.location.pathname) || !window.location.hash.startsWith("#staff-reset=")) {
    return null;
  }
  const candidate = window.location.hash.slice("#staff-reset=".length);
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  return /^[A-Za-z0-9_-]{43}$/.test(candidate) ? candidate : "";
}

let initialToken = readStaffRecoveryLink();
export function initialStaffRecoveryLink() {
  return initialToken;
}
export function clearInitialRecoveryLink() {
  initialToken = null;
}
