interface TileProps {
  letter: string;
  color: string;
  size: number;
  radius?: number;
  icon?: string | null;
}

export default function Tile({ letter, color, size, radius, icon }: TileProps) {
  const r = radius ?? Math.round(size * 0.24);
  const fs = Math.round(size * 0.33);
  return (
    <div
      className="grid place-items-center relative overflow-hidden flex-none bg-sf3"
      style={{
        width: size,
        height: size,
        borderRadius: r,
        border: "1px solid #262A31",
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
          className="font-disp font-bold leading-none"
          style={{ fontSize: fs, letterSpacing: "0.01em", color }}
        >
          {letter}
        </span>
      )}
    </div>
  );
}
