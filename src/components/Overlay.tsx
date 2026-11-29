import { useEffect, useState } from "react";
import { onFps } from "../lib/api";

export default function Overlay() {
  const [fps, setFps] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.accent = "red";
    document.body.classList.add("overlay-body");
    return onFps(setFps);
  }, []);

  const tone = fps === 0 ? "text-mu" : fps >= 60 ? "text-ok" : fps >= 30 ? "text-red3" : "text-red";

  return (
    <div className="overlay-root">
      <div className="overlay-chip">
        <span className={`overlay-fps ${tone}`}>{fps > 0 ? fps : "--"}</span>
        <span className="overlay-unit">FPS</span>
      </div>
    </div>
  );
}
