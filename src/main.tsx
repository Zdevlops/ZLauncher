import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import Overlay from "./components/Overlay";
import "./index.css";

const params = new URLSearchParams(window.location.search);
const overlayMode =
  params.get("overlay") === "1" || window.location.pathname.endsWith("overlay.html");

if (overlayMode) {
  document.documentElement.dataset.accent = "red";
  document.documentElement.dataset.overlay = "1";
} else if ("ZLAndroid" in window) {
  document.documentElement.dataset.accent = "blue";
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>{overlayMode ? <Overlay /> : <App />}</React.StrictMode>,
);
