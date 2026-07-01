import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { registerSW } from "virtual:pwa-register";

// Register Service Worker for offline capabilities
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('New update available. Reload?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {
    console.log('[PWA] Ready to work offline');
  },
});

createRoot(document.getElementById("root")!).render(<App />);
