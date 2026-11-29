import { isAndroid } from "../lib/api";
import type { DetectedGame, FeatureRow, TweakDef } from "../lib/types";
import Tile from "./Tile";
import { IconCheck, IconGithub, IconPlay, IconPlus } from "./Icons";

interface DashboardProps {
  games: DetectedGame[];
  tweaks: Record<string, TweakDef[]>;
  matrix: FeatureRow[];
  query: string;
  onOpen: (id: string) => void;
  onOpenGithub: () => void;
  onAddGame: () => void;
  version?: string;
}

export default function Dashboard({
  games,
  tweaks,
  matrix,
  query,
  onOpen,
  onOpenGithub,
  onAddGame,
  version,
}: DashboardProps) {
  const added = games.filter((g) => g.added);
  const activeTweaks = added.reduce(
    (n, g) => n + (tweaks[g.id] ?? []).filter((t) => t.on).length,
    0,
  );
  const q = query.trim().toLowerCase();
  const addedIds = new Set(added.map((g) => g.id));
  const rows = matrix.filter(
    (r) => addedIds.has(r.id) && (!q || r.name.toLowerCase().includes(q)),
  );

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-7 lg:py-9 fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono tracking-[0.3em] text-red3">LIBRARY</div>
          <h1 className="font-disp text-[34px] lg:text-[42px] font-bold uppercase leading-[0.95] tracking-wide mt-1">
            Siap Main
          </h1>
          <p className="text-[12.5px] text-mu mt-2">
            {added.length} game terpasang · {activeTweaks} tweak aktif
          </p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-xl border border-line bg-sf px-4 py-3 min-w-[92px]">
            <div className="font-disp text-2xl font-bold text-red leading-none">{added.length}</div>
            <div className="text-[9px] tracking-[0.2em] text-mu mt-1.5">GAMES</div>
          </div>
          <div className="rounded-xl border border-line bg-sf px-4 py-3 min-w-[92px]">
            <div className="font-disp text-2xl font-bold text-tx leading-none">{activeTweaks}</div>
            <div className="text-[9px] tracking-[0.2em] text-mu mt-1.5">TWEAKS</div>
          </div>
        </div>
      </div>

      {/* README */}
      <section className="mt-6 relative rounded-2xl border border-line bg-sf p-5 lg:p-6 overflow-hidden">
        <span className="absolute left-0 top-5 bottom-5 w-[3px] rounded-full bg-red shadow-[0_0_14px_rgba(var(--acc-rgb),.8)]" />
        <div className="pl-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[9.5px] font-mono tracking-[0.26em] text-mu">README</div>
              <div className="flex items-baseline gap-2.5 mt-1.5">
                <h2 className="font-disp text-[30px] font-bold leading-none tracking-wide">
                  ZLauncher
                </h2>
                <span className="text-[10px] font-mono text-mu">v{version ?? "0.1.2"}</span>
              </div>
            </div>
            <button
              onClick={onOpenGithub}
              className="h-8 px-3 rounded-lg bg-red/[0.10] border border-red/40 text-red3 text-[11px] font-mono font-semibold flex items-center gap-2 hover:bg-red/[0.18] transition flex-none"
            >
              <IconGithub size={13} />
              Zdevlops
            </button>
          </div>
          <p className="text-[12.5px] text-tx/85 mt-3 leading-relaxed">
            Launcher game yang menyediakan tweaks dan fitur khusus di berbagai game.
          </p>
          <p className="text-[12px] text-mu mt-1 leading-relaxed">
            Ringan, reversibel, tanpa iklan. Open source di GitHub.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] font-mono">
            <span className="flex items-center gap-1.5 text-red3 font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-red" />
              Develop by @Zdevlops
            </span>
            {(isAndroid
              ? ["Open Source", "MIT License", "Android · WebView"]
              : ["Open Source", "MIT License", "Tauri + React"]
            ).map((m) => (
              <span key={m} className="flex items-center gap-1.5 text-mu">
                <span className="h-1 w-1 rounded-full bg-line2" />
                {m}
              </span>
            ))}
          </div>
        </div>
      </section>

      {added.length === 0 ? (
        <section className="mt-4 rounded-2xl border border-dashed border-line2 bg-sf/60 p-8 lg:p-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-xl bg-red/10 border border-red/30 text-red grid place-items-center">
            <IconPlus size={20} />
          </div>
          <h3 className="font-disp text-[22px] font-bold uppercase tracking-wide mt-4">
            Library masih kosong
          </h3>
          <p className="text-[12.5px] text-mu mt-2 max-w-md mx-auto leading-relaxed">
            Tekan <b className="text-tx">Add Game</b> untuk memilih game yang sudah terinstall di
            perangkat. Game hanya muncul di sini setelah kamu menambahkannya.
          </p>
          <button
            onClick={onAddGame}
            className="mt-5 h-10 px-5 rounded-lg bg-red text-white text-[12.5px] font-semibold inline-flex items-center gap-2 hover:brightness-110 transition"
          >
            <IconPlus size={14} />
            Add Game
          </button>
        </section>
      ) : (
        <>
      {/* game cards */}
      <div className="mt-4 grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {added.map((g) => {
          const list = tweaks[g.id] ?? [];
          const onN = list.filter((t) => t.on).length;
          return (
            <button
              key={g.id}
              onClick={() => onOpen(g.id)}
              className="group relative text-left rounded-2xl border border-line bg-sf p-4 hover:border-red/40 hover:bg-sf2/60 transition overflow-hidden"
            >
              <span
                className="absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-0 group-hover:opacity-100 transition"
                style={{ background: `radial-gradient(circle,${g.color}33,transparent 70%)` }}
              />
              <div className="flex items-center gap-3">
                <Tile letter={g.letter} color={g.color} size={44} icon={g.icon} />
                <div className="min-w-0 flex-1">
                  <div className="font-disp text-[17px] font-semibold uppercase tracking-wide truncate leading-tight">
                    {g.name}
                  </div>
                  <div className="text-[10px] font-mono text-mu truncate">{g.platform}</div>
                </div>
              </div>
              <div className="mt-3.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] font-mono text-mu">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" />
                  {onN}/{list.length} tweaks
                </div>
                <span className="h-8 w-8 rounded-lg bg-red/[0.12] border border-red/30 text-red3 grid place-items-center group-hover:bg-red group-hover:text-white transition">
                  <IconPlay size={14} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* feature matrix */}
      <section className="mt-4 rounded-2xl border border-line bg-sf overflow-hidden">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between bg-sf2/50">
          <h3 className="font-disp text-[15px] font-semibold uppercase tracking-wide">
            Fitur Khusus per Game
          </h3>
          <span className="text-[9px] font-mono tracking-[0.2em] text-mu">SUPPORT MATRIX</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="text-[9px] font-mono tracking-[0.2em] text-mu">
                <th className="px-4 py-2.5 font-semibold">GAME</th>
                <th className="px-3 py-2.5 font-semibold">PLATFORM</th>
                <th className="px-3 py-2.5 font-semibold">MODE</th>
                <th className="px-3 py-2.5 font-semibold">FITUR KHUSUS</th>
                <th className="px-4 py-2.5 font-semibold text-right">STATUS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => {
                const g = games.find((x) => x.id === f.id);
                return (
                  <tr key={f.id} className="border-t border-line hover:bg-sf2/40 transition">
                    <td className="px-4 py-2.5">
                      <button
                        onClick={() => onOpen(f.id)}
                        className="flex items-center gap-2.5 group"
                        disabled={!g}
                      >
                        <Tile letter={f.letter} color={f.color} size={26} radius={8} icon={g?.icon} />
                        <span className="text-[12.5px] font-medium whitespace-nowrap group-hover:text-red3 transition">
                          {f.name}
                        </span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-[10.5px] font-mono text-mu whitespace-nowrap">
                      {f.platform}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`text-[8.2px] font-mono tracking-[0.06em] px-2 py-1 rounded border whitespace-nowrap ${
                          f.mode === "BOOST"
                            ? "bg-sf3 border-line text-mu"
                            : "bg-red/[0.10] border-red/30 text-red3"
                        }`}
                      >
                        {f.mode}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="flex flex-wrap gap-1.5">
                        {f.features.map((x) => (
                          <span
                            key={x}
                            className="text-[8.8px] font-mono text-tx/75 px-2 py-1 rounded bg-sf3 border border-line whitespace-nowrap"
                          >
                            {x}
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1.5 text-[8.6px] font-mono tracking-[0.06em] whitespace-nowrap text-ok">
                        <span className="h-1.5 w-1.5 rounded-full bg-ok" />
                        {g?.installed ? "INSTALLED" : "SUPPORTED"}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[12px] text-mu">
                    Tidak ada game yang cocok dengan “{query}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}

      <div className="mt-4 rounded-2xl border border-line bg-sf p-4 flex items-start gap-3">
        <span className="mt-0.5 h-5 w-5 rounded-md bg-red/[0.12] text-red3 grid place-items-center flex-none">
          <IconCheck size={11} />
        </span>
        <p className="text-[11.5px] text-mu leading-relaxed">
          Semua tweak dicatat dan bisa dikembalikan lewat <b className="text-tx">Restore</b>. Launcher
          tidak menyentuh binary game dan tidak mengirim data ke mana pun.
        </p>
      </div>
    </div>
  );
}
