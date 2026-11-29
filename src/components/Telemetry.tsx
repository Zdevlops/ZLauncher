import type { SystemStats } from "../lib/types";

export default function Telemetry({ stats }: { stats: SystemStats | null }) {
  const cpu = stats?.cpu_percent ?? 0;
  const active = Math.max(2, Math.round((cpu / 100) * 26));

  return (
    <div className="border-t border-line p-4">
      <div className="flex items-end justify-between mb-2">
        <span className="text-[9.5px] font-semibold tracking-[0.2em] text-mu">SYSTEM</span>
        <span className="text-[9.5px] font-mono text-ok flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ok inline-block" />
          READY
        </span>
      </div>
      <div className="flex items-end gap-[3px] h-8" aria-hidden>
        {Array.from({ length: 26 }, (_, i) => (
          <div
            key={i}
            className="flex-1 rounded-sm transition-all duration-500"
            style={{
              height: `${i < active ? 30 + ((i * 29) % 70) : 14}%`,
              background:
                i < active
                  ? "linear-gradient(to top, rgba(var(--acc2-rgb),0.45), rgba(var(--acc-rgb),0.7))"
                  : "#1B1B21",
            }}
          />
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
        <div>
          <div className="font-mono text-[11.5px] text-tx">
            {stats ? `${stats.cpu_percent.toFixed(0)}%` : "—"}
          </div>
          <div className="text-[8.5px] tracking-[0.14em] text-mu mt-0.5">CPU</div>
        </div>
        <div>
          <div className="font-mono text-[11.5px] text-tx">
            {stats ? `${stats.ram_used_gb.toFixed(1)}G` : "—"}
          </div>
          <div className="text-[8.5px] tracking-[0.14em] text-mu mt-0.5">RAM</div>
        </div>
        <div>
          <div className="font-mono text-[11.5px] text-tx">
            {stats?.cpu_temp != null ? `${stats.cpu_temp.toFixed(0)}°` : "—"}
          </div>
          <div className="text-[8.5px] tracking-[0.14em] text-mu mt-0.5">TEMP</div>
        </div>
      </div>
    </div>
  );
}
