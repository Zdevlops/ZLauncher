import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

if ("ZLAndroid" in window) {
  document.documentElement.dataset.accent = "blue";
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
