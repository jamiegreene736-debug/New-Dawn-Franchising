import React from "react";
import { createRoot } from "react-dom/client";
import OfflineMail from "./pages/offline-mail";

window.addEventListener("online", () => location.reload(), { once: true });
createRoot(document.getElementById("root")!).render(<OfflineMail />);
