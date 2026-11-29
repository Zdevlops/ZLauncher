import type { SystemStats } from "../lib/types";

export default function Telemetry({ stats }: { stats: SystemStats | null }) {
  const cpu = stats?.cpu_percent ?? 0;
  const active = Math.max(1, Math.round((cpu / 100) * 24));

  return (
    <div className="border-t border-line px-4 py-3.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-mu">Sistem</span>
        <span className="text-[10.5px] font-mono text-dim flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ok" />
          siap
        </span>
      </div>
      <div className="flex items-end gap-[3px] h-6 mt-2.5" aria-hidden>
        {Array.from({ length: 24 }, (_, i) => (
          <div
            key={i}
            className="flex-1 rounded-[2px]"
            style={{
              height: `${i < active ? 34 + ((i * 29) % 66) : 12}%`,
              background: i < active ? "rgb(var(--acc-rgb))" : "#23262C",
              opacity: i < active ? 0.75 : 1,
            }}
          />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 text-center">
        {[
          ["CPU", stats ? `${stats.cpu_percent.toFixed(0)}%` : "—"],
          ["RAM", stats ? `${stats.ram_used_gb.toFixed(1)}G` : "—"],
          ["Suhu", stats?.cpu_temp != null ? `${stats.cpu_temp.toFixed(0)}°` : "—"],
        ].map(([k, v]) => (
          <div key={k}>
            <div className="font-mono text-[11.5px] text-tx">{v}</div>
            <div className="text-[10px] text-dim mt-0.5">{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}