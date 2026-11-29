import { useState } from "react";
import { isAndroid } from "../lib/api";
import type { ActionReport, DetectedGame, TweakDef } from "../lib/types";
import Tile from "./Tile";
import Toggle from "./Toggle";
import { IconBolt, IconCheck, IconPlay, IconShield, IconSpin } from "./Icons";

interface GamePageProps {
  game: DetectedGame;
  tweaks: TweakDef[];
  busy: string | null;
  onToggle: (tweakId: string, next: boolean) => Promise<void>;
  onAction: (tweakId: string) => Promise<void>;
  onLaunch: () => void;
  onBoost: () => Promise<ActionReport | null>;
}

type BoostState = { running: boolean; text: string | null; failed: boolean };

export default function GamePage({
  game,
  tweaks,
  busy,
  onToggle,
  onAction,
  onLaunch,
  onBoost,
}: GamePageProps) {
  const [boost, setBoost] = useState<BoostState>({ running: false, text: null, failed: false });
  const onN = tweaks.filter((t) => t.on).length;
  const mode = game.kind === "generic" ? "Boost" : game.kind === "ff" ? "Emulator" : "Native";

  const runBoost = async () => {
    setBoost({ running: true, text: null, failed: false });
    const r = await onBoost();
    if (!r) return setBoost({ running: false, text: null, failed: true });
    const ok = r.ok && r.applied > 0;
    setBoost({
      running: false,
      failed: !ok,
      text: ok
        ? `${r.applied} optimize diterapkan`
        : r.messages[0] ?? "Belum ada optimize yang bisa diterapkan",
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-5 lg:px-8 py-6 lg:py-8 fade-up">
      <section className="rounded-panel border border-line bg-sf overflow-hidden">
        <div className="p-5">
          <div className="flex items-start gap-4">
            <Tile letter={game.letter} color={game.color} size={64} radius={14} icon={game.icon} />
            <div className="min-w-0 flex-1">
              <div className="text-[11.5px] text-mu flex items-center gap-1.5">
                <span className="truncate">{game.platform}</span>
                <span className="text-line2">/</span>
                <span className="flex-none">{mode}</span>
              </div>
              <h1 className="font-disp text-[30px] lg:text-[34px] font-bold uppercase leading-none mt-1 truncate">
                {game.name}
              </h1>
              <p className="text-[11px] font-mono text-dim truncate mt-1.5">
                {game.path ?? game.platform}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              onClick={onLaunch}
              className="h-10 rounded-ctl bg-red text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 hover:brightness-110 active:brightness-95 transition"
            >
              <IconPlay size={13} />
              Jalankan
            </button>
            <button
              onClick={() => void runBoost()}
              disabled={boost.running}
              className="h-10 rounded-ctl border border-line2 bg-sf2 text-[13px] font-semibold text-tx inline-flex items-center justify-center gap-2 hover:border-dim hover:bg-sf3 transition disabled:opacity-55 disabled:cursor-wait"
            >
              {boost.running ? (
                <>
                  <IconSpin size={13} className="spin" />
                  Menerapkan
                </>
              ) : (
                <>
                  <IconBolt size={13} />
                  Boost
                </>
              )}
            </button>
          </div>

          {boost.text && (
            <p
              className={`mt-2.5 text-[11.5px] flex items-start gap-1.5 ${
                boost.failed ? "text-mu" : "text-ok"
              }`}
              role="status"
            >
              {!boost.failed && <IconCheck size={12} className="mt-px flex-none" />}
              <span className="min-w-0">{boost.text}</span>
            </p>
          )}
        </div>

        <dl className="grid grid-cols-3 border-t border-line divide-x divide-line">
          {[
            ["Mode", mode],
            ["Optimize aktif", `${onN} dari ${tweaks.length}`],
            ["Sumber", game.emulator ?? (isAndroid ? "PackageManager" : "Registry")],
          ].map(([k, v]) => (
            <div key={k} className="px-4 py-3 min-w-0">
              <dt className="text-[11px] text-dim">{k}</dt>
              <dd className="text-[12.5px] font-medium mt-1 truncate">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-3 rounded-panel border border-line bg-sf overflow-hidden">
        <div className="h-11 px-4 border-b border-line flex items-center justify-between">
          <h2 className="text-[12.5px] font-medium">Optimize</h2>
          <span className="text-[11px] font-mono text-dim">
            {onN}/{tweaks.length} aktif
          </span>
        </div>

        <div className="divide-y divide-line">
          {tweaks.length === 0 && (
            <p className="px-4 py-7 text-[12px] text-mu">Belum ada optimize untuk game ini.</p>
          )}

          {tweaks.map((t) => {
            const pending = busy === t.id;
            const action = t.action === true;
            return (
              <div key={t.id} className="px-4 py-3.5 flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[13px] font-medium">{t.name}</span>
                    {t.requires_admin && (
                      <span
                        className="text-[10px] text-dim inline-flex items-center gap-1"
                        title="Butuh izin administrator"
                      >
                        <IconShield size={10} />
                        admin
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-mu mt-1 leading-relaxed">
                    {t.note ?? t.desc}
                  </p>
                </div>

                <div className="flex-none flex flex-col items-end gap-1.5">
                  <span className="text-[10.5px] font-mono text-dim whitespace-nowrap">
                    {t.value}
                  </span>
                  {action ? (
                    <button
                      type="button"
                      onClick={() => void onAction(t.id)}
                      disabled={!t.available || pending}
                      className="h-8 min-w-[92px] px-3 rounded-ctl border border-line2 bg-sf2 text-[11.5px] font-medium text-tx inline-flex items-center justify-center gap-1.5 hover:border-dim hover:bg-sf3 transition disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {pending ? (
                        <>
                          <IconSpin size={11} className="spin" />
                          Proses
                        </>
                      ) : (
                        "Jalankan"
                      )}
                    </button>
                  ) : (
                    <Toggle
                      on={t.on}
                      busy={pending}
                      label={`${t.name} untuk ${game.name}`}
                      disabled={!t.available}
                      onChange={(next) => void onToggle(t.id, next)}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <p className="mt-3 text-[11.5px] text-dim leading-relaxed">
        {isAndroid
          ? "Optimize di Android memakai API sistem: boost RAM, mode fokus, force stop. Tanpa root."
          : "Optimize yang butuh administrator memunculkan izin Windows saat pertama diaktifkan. Semua perubahan bisa dikembalikan lewat Restore."}
      </p>
    </div>
  );
}