import { useEffect, useState } from "react";
import type { DetectedGame } from "../lib/types";
import { IconCheck, IconSpin } from "./Icons";

interface LaunchOverlayProps {
  game: DetectedGame;
  steps: string[];
  onDone: () => void;
  onCancel: () => void;
}

export default function LaunchOverlay({ game, steps, onDone, onCancel }: LaunchOverlayProps) {
  const [done, setDone] = useState(0);

  useEffect(() => {
    setDone(0);
    const timers: number[] = [];
    steps.forEach((_, i) => {
      timers.push(
        window.setTimeout(() => setDone(i + 1), 420 * (i + 1)),
      );
    });
    timers.push(window.setTimeout(onDone, 420 * (steps.length + 1) + 500));
    return () => timers.forEach(clearTimeout);
  }, [steps, onDone]);

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-5">
      <div className="absolute inset-0 bg-black/[0.92] backdrop-blur-md" />
      <div className="relative w-full max-w-sm text-center">
        <div className="relative mx-auto h-24 w-24 grid place-items-center">
          <span className="absolute inset-0 rounded-full border border-red/25 pulse-red" />
          <span className="absolute inset-2 rounded-full border border-red/40" />
          <svg
            className="spin absolute inset-0 m-auto"
            width={96}
            height={96}
            viewBox="0 0 96 96"
            fill="none"
            aria-hidden
          >
            <circle
              cx="48"
              cy="48"
              r="46"
              stroke="url(#lg)"
              strokeWidth={2}
              strokeDasharray="60 230"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="lg" x1="0" y1="0" x2="96" y2="96">
                <stop stopColor="rgb(var(--acc-rgb))" />
                <stop offset="1" stopColor="rgb(var(--acc-rgb))" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
          <div
            className="h-12 w-12 rounded-xl grid place-items-center font-disp font-bold text-lg"
            style={{
              color: game.color,
              background: "linear-gradient(150deg,#17171E,#0C0C10)",
              border: `1px solid ${game.color}44`,
              textShadow: `0 0 18px ${game.color}aa`,
            }}
          >
            {game.letter}
          </div>
        </div>

        <h3 className="font-disp text-2xl font-bold uppercase tracking-wide mt-5">
          Menjalankan {game.name}
        </h3>

        <div className="mt-4 space-y-1.5 text-left">
          {steps.map((s, i) => {
            const isDone = i < done;
            const isActive = i === done;
            return (
              <div
                key={s}
                className={`flex items-center gap-2.5 text-[12px] transition ${
                  isDone ? "text-tx" : isActive ? "text-mu" : "text-mu/45"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full grid place-items-center flex-none text-[9px] font-mono border ${
                    isDone
                      ? "bg-red/15 border-red/60 text-red3"
                      : "border-line text-mu/60"
                  }`}
                >
                  {isDone ? <IconCheck size={9} /> : isActive ? <IconSpin size={9} /> : i + 1}
                </span>
                <span>{s}</span>
              </div>
            );
          })}
        </div>

        <button
          onClick={onCancel}
          className="mt-6 h-9 px-4 rounded-lg border border-line2 text-[12px] text-mu hover:text-tx transition"
        >
          Batalkan
        </button>
      </div>
    </div>
  );
}
