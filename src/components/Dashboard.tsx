import { isAndroid } from "../lib/api";
import type { DetectedGame, TweakDef } from "../lib/types";
import Tile from "./Tile";
import { IconGithub, IconPlay, IconPlus, IconShield } from "./Icons";

interface DashboardProps {
  games: DetectedGame[];
  tweaks: Record<string, TweakDef[]>;
  query: string;
  version: string;
  admin: boolean;
  onOpen: (id: string) => void;
  onOpenGithub: () => void;
  onAddGame: () => void;
}

export default function Dashboard({
  games,
  tweaks,
  query,
  version,
  admin,
  onOpen,
  onOpenGithub,
  onAddGame,
}: DashboardProps) {
  const q = query.trim().toLowerCase();
  const added = games.filter((g) => g.added && (!q || g.name.toLowerCase().includes(q)));
  const activeTweaks = games
    .filter((g) => g.added)
    .reduce((n, g) => n + (tweaks[g.id] ?? []).filter((t) => t.on).length, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-7 lg:py-9 fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[9.5px] font-mono tracking-[0.28em] text-red3">LIBRARY</div>
          <h1 className="font-disp text-[32px] lg:text-[40px] font-bold uppercase leading-none tracking-wide mt-1.5">
            Siap Main
          </h1>
          <p className="text-[12.5px] text-mu mt-2">
            {games.filter((g) => g.added).length} game · {activeTweaks} optimize aktif
          </p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-lg border border-line bg-sf px-3.5 py-2.5 min-w-[84px]">
            <div className="font-disp text-[22px] font-bold text-red leading-none">
              {games.filter((g) => g.added).length}
            </div>
            <div className="text-[8.5px] tracking-[0.18em] text-mu mt-1.5">GAMES</div>
          </div>
          <div className="rounded-lg border border-line bg-sf px-3.5 py-2.5 min-w-[84px]">
            <div className="font-disp text-[22px] font-bold text-tx leading-none">
              {activeTweaks}
            </div>
            <div className="text-[8.5px] tracking-[0.18em] text-mu mt-1.5">OPTIMIZE</div>
          </div>
        </div>
      </div>

      <section className="mt-5 rounded-xl border border-line bg-sf p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[9px] font-mono tracking-[0.24em] text-mu">README</div>
            <div className="flex items-baseline gap-2 mt-1.5">
              <h2 className="font-disp text-[26px] font-bold leading-none tracking-wide">
                ZLauncher
              </h2>
              <span className="text-[9.5px] font-mono text-mu">v{version}</span>
            </div>
          </div>
          <button
            onClick={onOpenGithub}
            className="h-8 px-3 rounded-md border border-line bg-sf2 text-[11px] font-mono text-tx/80 flex items-center gap-1.5 hover:border-red/40 hover:text-tx transition flex-none"
          >
            <IconGithub size={12} />
            Zdevlops
          </button>
        </div>
        <p className="text-[12.5px] text-tx/85 mt-3 leading-relaxed">
          Launcher game dengan optimize per game, launch cepat, dan boost yang bisa dikembalikan.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] font-mono text-mu">
          <span className="flex items-center gap-1.5 text-red3 font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-red" />
            @Zdevlops
          </span>
          <span>MIT License</span>
          <span>{isAndroid ? "Android · WebView" : "Tauri + React"}</span>
          {!isAndroid && (
            <span className="flex items-center gap-1.5">
              <IconShield size={10} className={admin ? "text-ok" : "text-mu"} />
              {admin ? "Administrator" : "User biasa"}
            </span>
          )}
        </div>
      </section>

      {games.filter((g) => g.added).length === 0 ? (
        <section className="mt-3 rounded-xl border border-dashed border-line2 bg-sf/50 px-6 py-10 text-center">
          <div className="mx-auto h-11 w-11 rounded-lg bg-red/10 border border-red/30 text-red grid place-items-center">
            <IconPlus size={18} />
          </div>
          <h3 className="font-disp text-[20px] font-bold uppercase tracking-wide mt-4">
            Library masih kosong
          </h3>
          <p className="text-[12px] text-mu mt-2 max-w-sm mx-auto leading-relaxed">
            Tekan Add Game untuk memilih game yang sudah terinstall. Game baru muncul di sini
            setelah kamu menambahkannya.
          </p>
          <button
            onClick={onAddGame}
            className="mt-4 h-9 px-4 rounded-lg bg-red text-white text-[12px] font-semibold inline-flex items-center gap-2 hover:brightness-110 transition"
          >
            <IconPlus size={13} />
            Add Game
          </button>
        </section>
      ) : (
        <div className="mt-3 grid sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {added.map((g) => {
            const list = tweaks[g.id] ?? [];
            const onN = list.filter((t) => t.on).length;
            return (
              <button
                key={g.id}
                onClick={() => onOpen(g.id)}
                className="group text-left rounded-xl border border-line bg-sf p-3.5 hover:border-red/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Tile letter={g.letter} color={g.color} size={40} radius={10} icon={g.icon} />
                  <div className="min-w-0 flex-1">
                    <div className="font-disp text-[16px] font-semibold uppercase tracking-wide truncate leading-tight">
                      {g.name}
                    </div>
                    <div className="text-[9.5px] font-mono text-mu truncate mt-0.5">
                      {g.platform}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[9.5px] font-mono text-mu">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${onN > 0 ? "bg-ok" : "bg-line2"}`}
                    />
                    {onN}/{list.length} optimize
                  </span>
                  <span className="h-7 w-7 rounded-md border border-red/30 text-red3 grid place-items-center group-hover:bg-red group-hover:text-white transition-colors">
                    <IconPlay size={12} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 rounded-xl border border-line bg-sf p-4 flex items-start gap-3">
        <span className="mt-0.5 h-5 w-5 rounded-md bg-red/10 text-red3 grid place-items-center flex-none">
          <IconShield size={11} />
        </span>
        <p className="text-[11.5px] text-mu leading-relaxed">
          Setiap perubahan dicatat dan bisa dikembalikan lewat{" "}
          <span className="text-tx">Restore</span>. Launcher tidak menyentuh file game dan tidak
          mengirim data ke mana pun.
        </p>
      </div>
    </div>
  );
}
