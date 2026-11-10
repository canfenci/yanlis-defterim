import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import { requestPersistentStorage } from "./lib/db.ts";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Destekleyen tarayıcılarda IndexedDB'nin otomatik silinmesini önlemek için kalıcı depolama iste
requestPersistentStorage().catch(() => {});

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      /* SW desteklenmeyen ortamlarda sessizce geç */
    });
  });
}
