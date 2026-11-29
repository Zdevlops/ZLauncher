interface TileProps {
  letter: string;
  color: string;
  size: number;
  radius?: number;
  glow?: boolean;
  icon?: string | null;
}

export default function Tile({ letter, color, size, radius, glow = false, icon }: TileProps) {
  const r = radius ?? Math.round(size * 0.28);
  const fs = Math.round(size * 0.34);
  return (
    <div
      className="grid place-items-center relative overflow-hidden flex-none"
      style={{
        width: size,
        height: size,
        borderRadius: r,
        background: "linear-gradient(150deg,#17171E,#0C0C10 72%)",
        border: `1px solid ${color}33`,
      }}
      aria-hidden
    >
      {icon ? (
        <img
          src={icon}
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-cover"
          draggable={false}
        />
      ) : (
        <span
          className="font-disp font-bold"
          style={{
            fontSize: fs,
            letterSpacing: "0.02em",
            color,
            textShadow: `0 0 ${glow ? 22 : 10}px ${color}88`,
          }}
        >
          {letter}
        </span>
      )}
      <span
        className="absolute inset-x-0 bottom-0 h-[2px]"
        style={{ background: `linear-gradient(90deg,transparent,${color}aa,transparent)` }}
      />
    </div>
  );
}
