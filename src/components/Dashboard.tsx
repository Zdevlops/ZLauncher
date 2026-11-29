import { isAndroid } from "../lib/api";
import type { DetectedGame, TweakDef } from "../lib/types";
import Tile from "./Tile";
import { IconGithub, IconPlus, IconShield } from "./Icons";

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
  const addedAll = games.filter((g) => g.added);
  const added = addedAll.filter((g) => !q || g.name.toLowerCase().includes(q));
  const activeTweaks = addedAll.reduce(
    (n, g) => n + (tweaks[g.id] ?? []).filter((t) => t.on).length,
    0,
  );

  return (
    <div className="max-w-4xl mx-auto px-5 lg:px-8 py-6 lg:py-8 fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-disp text-[30px] lg:text-[36px] font-bold uppercase leading-none">
            Siap main
          </h1>
          <p className="text-[12px] text-mu mt-2">
            {addedAll.length} game · {activeTweaks} optimize aktif
            {isAndroid ? " · Android" : ` · v${version}`}
          </p>
        </div>
        <button
          onClick={onOpenGithub}
          className="h-8 px-3 rounded-ctl border border-line2 bg-sf2 text-[11.5px] text-tx/85 flex items-center gap-1.5 hover:border-dim hover:text-tx transition-colors"
        >
          <IconGithub size={12} />
          Zdevlops
        </button>
      </div>

      {addedAll.length === 0 ? (
        <section className="mt-5 rounded-panel border border-dashed border-line2 bg-sf/40 px-6 py-12 text-center">
          <div className="mx-auto h-10 w-10 rounded-ctl bg-sf3 border border-line2 text-mu grid place-items-center">
            <IconPlus size={17} />
          </div>
          <h2 className="font-disp text-[20px] font-bold uppercase mt-4">Library masih kosong</h2>
          <p className="text-[12px] text-mu mt-2 max-w-sm mx-auto leading-relaxed">
            Tambahkan game yang sudah terinstall. Setelah itu game muncul di sidebar dan di sini.
          </p>
          <button
            onClick={onAddGame}
            className="mt-4 h-9 px-4 rounded-ctl bg-red text-white text-[12px] font-semibold inline-flex items-center gap-2 hover:brightness-110 transition"
          >
            <IconPlus size={13} />
            Add game
          </button>
        </section>
      ) : added.length === 0 ? (
        <p className="mt-6 text-[12px] text-mu">Tidak ada game yang cocok dengan pencarian.</p>
      ) : (
        <div className="mt-5 grid sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {added.map((g) => {
            const list = tweaks[g.id] ?? [];
            const onN = list.filter((t) => t.on).length;
            return (
              <button
                key={g.id}
                onClick={() => onOpen(g.id)}
                className="text-left rounded-panel border border-line bg-sf p-4 hover:border-line2 hover:bg-sf2/60 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Tile letter={g.letter} color={g.color} size={40} radius={10} icon={g.icon} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold truncate">{g.name}</div>
                    <div className="text-[11px] text-dim truncate mt-0.5">{g.platform}</div>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-line flex items-center justify-between text-[11px]">
                  <span className={onN > 0 ? "text-ok" : "text-dim"}>
                    {onN > 0 ? `${onN} optimize aktif` : "Belum dioptimize"}
                  </span>
                  <span className="font-mono text-dim">{list.length} total</span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2.5 text-[11.5px] text-dim leading-relaxed">
        <IconShield size={13} className="mt-0.5 flex-none text-mu" />
        <p>
          Setiap perubahan dicatat dan bisa dikembalikan lewat Restore. Launcher tidak mengubah file
          game dan tidak mengirim data ke mana pun.
          {!isAndroid && admin ? " Berjalan sebagai administrator." : ""}
        </p>
      </div>
    </div>
  );
}
