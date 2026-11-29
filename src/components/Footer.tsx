interface FooterProps {
  fps: number;
  temp: number | null;
  plan: string;
  activeGame: string | null;
}

export default function Footer({ fps, temp, plan, activeGame }: FooterProps) {
  const items = [
    { t: fps > 0 ? `${fps} FPS` : "0 FPS", c: "text-mu" },
    { t: temp != null ? `${temp.toFixed(0)}°C` : "--°C", c: "text-mu" },
    { t: plan, c: "text-mu" },
    { t: activeGame ?? "no game running", c: activeGame ? "text-red3" : "text-mu/50" },
  ];
  return (
    <footer className="h-9 flex-none border-t border-line bg-sf/70 flex items-center gap-3 px-4 lg:px-7 text-[10.5px] font-mono overflow-x-auto whitespace-nowrap">
      <span className="flex items-center gap-1.5 text-mu">
        <span className="h-1.5 w-1.5 rounded-full bg-ok" />
        CONNECTED
      </span>
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-3">
          <span className="text-line2">|</span>
          <span className={it.c}>{it.t}</span>
        </span>
      ))}
      <span className="flex-1" />
      <span className="hidden sm:inline text-mu/40">ZLAUNCHER v0.1.0</span>
    </footer>
  );
}
