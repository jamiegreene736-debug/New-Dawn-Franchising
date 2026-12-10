import {captureMailtoLaunch} from "./lib/mailto-launch";
import "./lib/staff-recovery-link";
import { createRoot } from "react-dom/client";
import App from "./App";
// Self-hosted fonts so the site renders without Google Fonts, which is blocked in mainland China.
import "@fontsource-variable/dm-sans/opsz.css";
import "@fontsource-variable/dm-sans/opsz-italic.css";
import "@fontsource/libre-baskerville/400.css";
import "@fontsource/libre-baskerville/400-italic.css";
import "@fontsource/libre-baskerville/700.css";
// Public-site typography (editorial serif + Inter); the CRM keeps DM Sans / Baskerville.
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "./index.css";
import "./styles/site-theme.css";
import "./styles/portal-theme.css";

captureMailtoLaunch();
createRoot(document.getElementById("root")!).render(<App />);
