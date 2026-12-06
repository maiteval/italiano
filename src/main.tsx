import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./styles/index.css";
import { App } from "./App";
import { applyTheme } from "./services/settings";
import { ensureProfile } from "./services/profile";
import { loadVoices } from "./services/speech";

applyTheme();
window.matchMedia?.("(prefers-color-scheme: dark)").addEventListener("change", applyTheme);
void ensureProfile();
void loadVoices();
// Ask the browser not to evict IndexedDB data under storage pressure.
void navigator.storage?.persist?.();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "") || "/"}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
