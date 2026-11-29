import { useState } from "react";
import type { SystemStats } from "../lib/types";

export default function Telemetry({ stats }: { stats: SystemStats | null }) {
  const [bars] = useState(() =>
    Array.from({ length: 26 }, () => ({
      h: 18 + Math.random() * 82,
      d: Math.random() * 1.1,
    })),
  );

  return (
    <div className="border-t border-line p-4">
      <div className="flex items-end justify-between mb-2">
        <span className="text-[10px] font-semibold tracking-[0.22em] text-mu">SYSTEM</span>
        <span className="text-[10px] font-mono text-ok flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ok inline-block" />
          READY
        </span>
      </div>
      <div className="flex items-end gap-[3px] h-8" aria-hidden>
        {bars.map((b, i) => (
          <div
            key={i}
            className="flex-1 rounded-sm eq"
            style={{
              height: `${b.h}%`,
              background: "linear-gradient(to top, rgba(var(--acc2-rgb),0.5), rgba(var(--acc-rgb),0.62))",
              animationDelay: `${b.d.toFixed(2)}s`,
            }}
          />
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="font-mono text-[12px] text-tx">
            {stats ? `${stats.cpu_percent.toFixed(0)}%` : "—"}
          </div>
          <div className="text-[9px] tracking-[0.16em] text-mu">CPU</div>
        </div>
        <div>
          <div className="font-mono text-[12px] text-tx">
            {stats ? `${stats.ram_used_gb.toFixed(1)}G` : "—"}
          </div>
          <div className="text-[9px] tracking-[0.16em] text-mu">RAM</div>
        </div>
        <div>
          <div className="font-mono text-[12px] text-tx">
            {stats?.gpu_temp != null ? `${stats.gpu_temp.toFixed(0)}°` : "—"}
          </div>
          <div className="text-[9px] tracking-[0.16em] text-mu">GPU</div>
        </div>
      </div>
    </div>
  );
}
