import { useEffect, useState } from "react";
import type { DetectedGame } from "../lib/types";
import Tile from "./Tile";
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
      timers.push(window.setTimeout(() => setDone(i + 1), 420 * (i + 1)));
    });
    timers.push(window.setTimeout(onDone, 420 * (steps.length + 1) + 500));
    return () => timers.forEach(clearTimeout);
  }, [steps, onDone]);

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-5">
      <div className="absolute inset-0 bg-black/85" />
      <div className="relative w-full max-w-sm text-center fade-up">
        <div className="relative mx-auto h-20 w-20 grid place-items-center">
          <svg
            className="spin absolute inset-0 m-auto"
            width={80}
            height={80}
            viewBox="0 0 80 80"
            fill="none"
            aria-hidden
          >
            <circle cx="40" cy="40" r="38" stroke="#23262C" strokeWidth={2} />
            <circle
              cx="40"
              cy="40"
              r="38"
              stroke="rgb(var(--acc-rgb))"
              strokeWidth={2}
              strokeDasharray="40 200"
              strokeLinecap="round"
            />
          </svg>
          <Tile letter={game.letter} color={game.color} size={48} radius={12} icon={game.icon} />
        </div>

        <h3 className="font-disp text-[22px] font-bold uppercase mt-5">
          Menjalankan {game.name}
        </h3>

        <div className="mt-4 space-y-2 text-left">
          {steps.map((s, i) => {
            const isDone = i < done;
            const isActive = i === done;
            return (
              <div
                key={s}
                className={`flex items-center gap-2.5 text-[12px] ${
                  isDone ? "text-tx" : isActive ? "text-mu" : "text-dim"
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full grid place-items-center flex-none text-[10px] font-mono border ${
                    isDone ? "border-red/50 text-red3" : "border-line text-dim"
                  }`}
                >
                  {isDone ? <IconCheck size={9} /> : isActive ? <IconSpin size={9} /> : i + 1}
                </span>
                <span className="truncate">{s}</span>
              </div>
            );
          })}
        </div>

        <button
          onClick={onCancel}
          className="mt-6 h-9 px-4 rounded-ctl border border-line2 text-[12px] text-mu hover:text-tx hover:border-dim transition-colors"
        >
          Batalkan
        </button>
      </div>
    </div>
  );
}