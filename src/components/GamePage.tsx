import { useState } from "react";
import { isAndroid } from "../lib/api";
import type { DetectedGame, TweakDef } from "../lib/types";
import Tile from "./Tile";
import Switch from "./Switch";
import { IconBolt, IconCheck, IconFolder, IconPlay } from "./Icons";

type Tab = "overview" | "tweaks" | "perf";

interface GamePageProps {
  game: DetectedGame;
  tweaks: TweakDef[];
  onToggle: (tweakId: string, next: boolean) => void;
  onLaunch: () => void;
  onBoost: () => void;
}

export default function GamePage({ game, tweaks, onToggle, onLaunch, onBoost }: GamePageProps) {
  const [tab, setTab] = useState<Tab>("overview");
  const onN = tweaks.filter((t) => t.on).length;
  const mode = isAndroid
    ? game.kind === "generic"
      ? "BOOST"
      : "NATIVE"
    : game.kind === "generic"
      ? "BOOST"
      : game.kind === "ff"
        ? "EMULATOR"
        : "NATIVE";

  const tabs: [Tab, string][] = isAndroid
    ? [
        ["overview", "Overview"],
        ["tweaks", "Tweaks"],
      ]
    : [
        ["overview", "Overview"],
        ["tweaks", "Tweaks"],
        ["perf", "Performance"],
      ];

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6 lg:py-9 fade-up">
      <div className="relative rounded-2xl border border-line bg-sf overflow-hidden">
        <span
          className="absolute -left-16 -top-16 h-56 w-56 rounded-full"
          style={{ background: `radial-gradient(circle,${game.color}22,transparent 70%)` }}
        />
        <span
          className="absolute inset-x-0 top-0 h-px"
          style={{ background: `linear-gradient(90deg,transparent,${game.color}88,transparent)` }}
        />
        <div className="relative p-5 lg:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <button
            onClick={onLaunch}
            className="relative group flex-none"
            aria-label={`Run ${game.name}`}
          >
            <Tile letter={game.letter} color={game.color} size={92} radius={16} glow icon={game.icon} />
            <span className="absolute inset-0 rounded-2xl grid place-items-center bg-black/55 opacity-0 group-hover:opacity-100 transition">
              <span className="h-10 w-10 rounded-full bg-red text-white grid place-items-center shadow-[0_0_24px_rgba(var(--acc-rgb),.8)]">
                <IconPlay size={16} />
              </span>
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="text-[9.5px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-sf3 border border-line text-mu uppercase">
                {game.platform}
              </span>
              <span className="text-[9.5px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-ok/10 border border-ok/30 text-ok">
                INSTALLED
              </span>
              <span className="text-[9.5px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-red/10 border border-red/30 text-red3 uppercase">
                {mode}
              </span>
            </div>
            <h1 className="font-disp text-[30px] lg:text-[38px] font-bold uppercase tracking-wide leading-none">
              {game.name}
            </h1>
            <p className="text-[12.5px] text-mu mt-2 max-w-xl leading-relaxed">
              {isAndroid
                ? "Buka game langsung dari perangkat, plus boost RAM dan mode fokus sebelum main."
                : game.kind === "roblox"
                  ? "Unlock FPS cap lewat client resmi + optimasi CPU/GPU. Tidak menyentuh binary game."
                  : game.kind === "ff"
                    ? "Auto-launch emulator lalu main. Uncapped VSync, timer 0.5ms, prioritas proses."
                    : "Tweak sistem generik untuk menstabilkan frame dan menurunkan stutter."}
            </p>
            {game.path && (
              <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-mono text-mu/70 min-w-0">
                <IconFolder size={12} />
                <span className="truncate">{game.path}</span>
              </div>
            )}
          </div>

          <div className="flex sm:flex-col gap-2 sm:w-[150px] flex-none">
            <button
              onClick={onLaunch}
              className="flex-1 h-11 rounded-xl bg-red text-white font-semibold text-[13.5px] flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition shadow-[0_12px_34px_-14px_rgba(var(--acc-rgb),1)]"
            >
              <IconPlay size={14} />
              Run
            </button>
            <button
              onClick={onBoost}
              className="flex-1 h-11 rounded-xl bg-sf3 border border-line2 text-tx text-[13.5px] font-medium flex items-center justify-center gap-2 hover:border-red/50 hover:text-red3 transition"
            >
              <IconBolt size={14} />
              Boost
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-0.5 border-b border-line overflow-x-auto">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`relative px-3.5 py-2.5 text-[12.5px] font-medium whitespace-nowrap transition ${
              tab === id ? "text-tx" : "text-mu hover:text-tx"
            }`}
          >
            {label}
            {id === "tweaks" && <span className="ml-1.5 text-[10px] font-mono text-red3">{onN}</span>}
            {tab === id && (
              <span className="absolute left-2 right-2 -bottom-px h-[2px] bg-red rounded-full shadow-[0_0_8px_rgba(var(--acc-rgb),.9)]" />
            )}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === "overview" && <Overview game={game} tweaks={tweaks} />}
        {tab === "tweaks" && <TweaksList game={game} tweaks={tweaks} onToggle={onToggle} />}
        {tab === "perf" && <Perf game={game} />}
      </div>
    </div>
  );
}

function Overview({ game, tweaks }: { game: DetectedGame; tweaks: TweakDef[] }) {
  const onN = tweaks.filter((t) => t.on).length;
  const mode = isAndroid
    ? "Native"
    : game.kind === "generic"
      ? "Boost"
      : game.kind === "ff"
        ? "Emulator"
        : "Native";
  const stats: [string, string, string][] = [
    ["TWEAKS AKTIF", `${onN}/${tweaks.length}`, "text-red"],
    ["MODE", mode, "text-tx"],
    ["STATUS", "Siap", "text-ok"],
  ];
  return (
    <>
      <div className="grid sm:grid-cols-3 gap-2.5">
        {stats.map(([label, value, c]) => (
          <div key={label} className="rounded-xl border border-line bg-sf px-4 py-3">
            <div className="text-[9px] font-mono tracking-[0.22em] text-mu">{label}</div>
            <div className={`font-disp text-[24px] font-bold mt-1 leading-none ${c}`}>{value}</div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 rounded-2xl border border-line bg-sf overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between">
          <h3 className="font-disp text-[15px] font-semibold uppercase tracking-wide">Fitur</h3>
          <span className="text-[9.5px] font-mono text-mu tracking-widest">REVERSIBLE</span>
        </div>
        <div className="divide-y divide-line">
          {tweaks.map((t) => (
            <div key={t.id} className="flex items-start gap-3 px-4 py-3">
              <span className="mt-0.5 h-[18px] w-[18px] rounded bg-red/[0.12] text-red3 grid place-items-center flex-none">
                <IconCheck size={11} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium">
                  {t.name} <span className="ml-1 text-[10px] font-mono text-mu">{t.value}</span>
                </div>
                <div className="text-[11px] text-mu mt-0.5">{t.desc}</div>
                {t.note && <div className="text-[10.5px] text-red3/80 mt-1 font-mono">{t.note}</div>}
              </div>
              <span
                className={`text-[9.5px] font-mono mt-0.5 ${t.on ? "text-ok" : "text-mu/60"}`}
              >
                {t.on ? "ON" : "OFF"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function TweaksList({
  game,
  tweaks,
  onToggle,
}: {
  game: DetectedGame;
  tweaks: TweakDef[];
  onToggle: (id: string, next: boolean) => void;
}) {
  return (
    <>
      <div className="rounded-2xl border border-line bg-sf overflow-hidden divide-y divide-line">
        {tweaks.map((t) => (
          <div key={t.id} className="flex items-center gap-4 px-4 lg:px-5 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium flex items-center gap-2">
                {t.name}
                {t.requires_admin && (
                  <span className="text-[8.5px] font-mono px-1.5 py-0.5 rounded bg-sf3 border border-line text-mu">
                    ADMIN
                  </span>
                )}
              </div>
              <div className="text-[11px] text-mu mt-0.5">{t.desc}</div>
              {t.note && <div className="text-[10.5px] text-red3/80 mt-1 font-mono">{t.note}</div>}
            </div>
            <span className="text-[10px] font-mono text-tx/60 px-2 py-1 rounded bg-sf3 border border-line whitespace-nowrap">
              {t.value}
            </span>
            <Switch
              on={t.on}
              label={`${t.name} untuk ${game.name}`}
              disabled={!t.available}
              onChange={(next) => onToggle(t.id, next)}
            />
          </div>
        ))}
      </div>
      <p className="mt-2.5 text-[10.5px] text-mu font-mono flex items-center gap-1.5">
        <span className="h-1 w-1 rounded-full bg-red" />
        Semua tweak dicatat untuk restore otomatis.
      </p>
    </>
  );
}

function Perf({ game }: { game: DetectedGame }) {
  const fps = game.kind === "ff" ? "144" : game.kind === "roblox" ? "9999" : "—";
  const bars = Array.from({ length: 46 }, (_, i) => 18 + Math.round(Math.abs(Math.sin(i * 0.62)) * 80));
  return (
    <>
      <div className="grid sm:grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-line bg-sf p-5">
          <div className="text-[9.5px] font-mono tracking-[0.24em] text-mu">TARGET FPS</div>
          <div className="font-disp text-[46px] font-bold leading-none mt-2">
            {fps}
            <span className="text-[13px] text-mu font-mono ml-1.5">fps</span>
          </div>
          <div className="mt-4 h-1.5 rounded-full bg-line overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red2 to-red shadow-[0_0_12px_rgba(var(--acc-rgb),.8)]"
              style={{ width: "82%" }}
            />
          </div>
        </div>
        <div className="rounded-2xl border border-line bg-sf p-5">
          <div className="text-[9.5px] font-mono tracking-[0.24em] text-mu">PROCESS PRIORITY</div>
          <div className="font-disp text-[26px] font-bold mt-2.5 uppercase">Above Normal</div>
          <div className="text-[11px] text-mu mt-1">di-set dari dalam proses target</div>
        </div>
      </div>
      <div className="mt-2.5 rounded-2xl border border-line bg-sf p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[9.5px] font-mono tracking-[0.24em] text-mu">FRAME TIME · 60s</div>
          <div className="text-[10px] font-mono text-red3">AVG 6.9ms</div>
        </div>
        <div className="flex items-end gap-[3px] h-24">
          {bars.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-t bg-gradient-to-t from-red2/60 to-red/70"
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    </>
  );
}
