interface FooterProps {
  fps: number;
  temp: number | null;
  plan: string;
  activeGame: string | null;
}

export default function Footer({ fps, temp, plan, activeGame }: FooterProps) {
  const items = [
    fps > 0 ? `${fps} FPS` : "0 FPS",
    temp != null ? `${temp.toFixed(0)}°C` : "--°C",
    plan,
    activeGame ?? "tidak ada game berjalan",
  ];

  return (
    <footer className="h-9 flex-none border-t border-line flex items-center gap-3 px-4 lg:px-6 text-[11px] font-mono text-mu overflow-x-auto whitespace-nowrap">
      <span className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-ok" />
        tersambung
      </span>
      {items.map((t, i) => (
        <span key={i} className="flex items-center gap-3">
          <span className="text-line2">·</span>
          <span className={i === 3 && activeGame ? "text-red3" : ""}>{t}</span>
        </span>
      ))}
      <span className="flex-1" />
      <span className="hidden sm:inline text-dim">ZLauncher</span>
    </footer>
  );
}