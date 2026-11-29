import { useState } from "react";
import { isAndroid } from "../lib/api";
import type { DetectedGame, TweakDef } from "../lib/types";
import Tile from "./Tile";
import Switch from "./Switch";
import { IconBolt, IconPlay, IconShield, IconSliders } from "./Icons";

type Tab = "overview" | "optimize";

interface GamePageProps {
  game: DetectedGame;
  tweaks: TweakDef[];
  busy: string | null;
  onToggle: (tweakId: string, next: boolean) => Promise<void>;
  onLaunch: () => void;
  onBoost: () => void;
}

export default function GamePage({ game, tweaks, busy, onToggle, onLaunch, onBoost }: GamePageProps) {
  const [tab, setTab] = useState<Tab>("overview");
  const onN = tweaks.filter((t) => t.on).length;
  const mode = game.kind === "generic" ? "BOOST" : game.kind === "ff" ? "EMULATOR" : "NATIVE";
  const label = isAndroid ? "Optimize" : "Optimize";

  const tabs: [Tab, string][] = [
    ["overview", "Overview"],
    ["optimize", label],
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 lg:px-8 py-6 lg:py-8 fade-up">
      <section className="rounded-xl border border-line bg-sf p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <button onClick={onLaunch} className="relative group flex-none" aria-label={`Run ${game.name}`}>
            <Tile letter={game.letter} color={game.color} size={80} radius={14} icon={game.icon} />
            <span className="absolute inset-0 rounded-[14px] grid place-items-center bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="h-9 w-9 rounded-full bg-red text-white grid place-items-center">
                <IconPlay size={14} />
              </span>
            </span>
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
              <span className="text-[9px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-sf3 border border-line text-mu uppercase">
                {game.platform}
              </span>
              <span className="text-[9px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-ok/10 border border-ok/30 text-ok">
                INSTALLED
              </span>
              <span className="text-[9px] font-mono tracking-wider px-1.5 py-0.5 rounded bg-red/10 border border-red/30 text-red3">
                {mode}
              </span>
            </div>
            <h1 className="font-disp text-[28px] lg:text-[34px] font-bold uppercase tracking-wide leading-none truncate">
              {game.name}
            </h1>
            <p className="text-[11px] font-mono text-mu truncate mt-1.5">
              {game.path ?? game.platform}
            </p>
          </div>

          <div className="flex gap-2 flex-none">
            <button
              onClick={onBoost}
              className="h-9 px-3.5 rounded-lg border border-line bg-sf2 text-[12px] font-semibold flex items-center gap-1.5 hover:border-red/40 transition"
            >
              <IconBolt size={13} />
              Boost
            </button>
            <button
              onClick={onLaunch}
              className="h-9 px-4 rounded-lg bg-red text-white text-[12px] font-semibold flex items-center gap-1.5 hover:brightness-110 transition"
            >
              <IconPlay size={13} />
              Run
            </button>
          </div>
        </div>
      </section>

      <div className="mt-3 flex gap-1 border-b border-line" role="tablist">
        {tabs.map(([key, name]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`h-9 px-3 text-[12px] font-medium border-b-2 -mb-px transition-colors ${
              tab === key
                ? "border-red text-tx"
                : "border-transparent text-mu hover:text-tx"
            }`}
          >
            {name}
            {key === "optimize" && onN > 0 && (
              <span className="ml-1.5 text-[9.5px] font-mono text-red3">{onN}</span>
            )}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-line bg-sf p-4">
            <div className="text-[9px] font-mono tracking-[0.2em] text-mu">STATUS</div>
            <dl className="mt-2.5 space-y-2 text-[12px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-mu">Mode</dt>
                <dd className="font-mono text-[11px]">{mode}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-mu">Optimize aktif</dt>
                <dd className="font-mono text-[11px]">
                  {onN}/{tweaks.length}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-mu">Sumber</dt>
                <dd className="font-mono text-[11px] truncate">
                  {game.emulator ?? (isAndroid ? "PackageManager" : "Registry")}
                </dd>
              </div>
            </dl>
          </div>
          <div className="rounded-xl border border-line bg-sf p-4">
            <div className="text-[9px] font-mono tracking-[0.2em] text-mu">CATATAN</div>
            <p className="text-[11.5px] text-mu leading-relaxed mt-2.5">
              {isAndroid
                ? "Optimize di Android memakai API sistem: boost RAM, mode fokus, force stop. Tanpa root."
                : "Optimize yang butuh administrator akan memunculkan izin Windows saat diaktifkan."}
            </p>
          </div>
        </div>
      )}

      {tab === "optimize" && (
        <div className="mt-3 rounded-xl border border-line bg-sf overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line flex items-center justify-between bg-sf2/60">
            <span className="text-[9.5px] font-mono tracking-[0.2em] text-mu">
              {label.toUpperCase()}
            </span>
            <span className="text-[9.5px] font-mono text-mu">
              {onN}/{tweaks.length}
            </span>
          </div>
          <div className="divide-y divide-line">
            {tweaks.length === 0 && (
              <p className="px-4 py-6 text-[12px] text-mu">Belum ada optimize untuk game ini.</p>
            )}
            {tweaks.map((t) => {
              const pending = busy === t.id;
              return (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-medium">{t.name}</span>
                      {t.requires_admin && (
                        <span
                          className="text-[8.5px] font-mono px-1.5 py-0.5 rounded border border-line text-mu flex items-center gap-1"
                          title="Butuh izin administrator"
                        >
                          <IconShield size={8} />
                          ADMIN
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-mu mt-0.5">
                      {t.note ?? t.desc}
                    </div>
                  </div>
                  <span className="text-[9.5px] font-mono text-mu whitespace-nowrap hidden sm:block">
                    {t.value}
                  </span>
                  <span className={pending ? "opacity-50" : ""}>
                    <Switch
                      on={t.on}
                      label={`${t.name} untuk ${game.name}`}
                      disabled={!t.available || pending}
                      onChange={(next) => void onToggle(t.id, next)}
                    />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "optimize" && isAndroid && (
        <p className="mt-2 text-[10.5px] text-mu flex items-center gap-1.5">
          <IconSliders size={11} />
          Optimize registry, DLL, dan FPS 9999 hanya ada di versi Windows.
        </p>
      )}
    </div>
  );
}
