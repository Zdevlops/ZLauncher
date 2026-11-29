import type { DetectedGame, SystemStats, TweakDef } from "../lib/types";
import Tile from "./Tile";
import Telemetry from "./Telemetry";
import {
  IconBolt,
  IconChevron,
  IconGear,
  IconGrid,
  IconPlay,
  IconPlus,
  IconSliders,
} from "./Icons";

export type View = "home" | "game" | "settings";

interface SidebarProps {
  games: DetectedGame[];
  tweaks: Record<string, TweakDef[]>;
  view: View;
  selected: string | null;
  expanded: string | null;
  stats: SystemStats | null;
  version: string;
  onAddGame: () => void;
  onSelectGame: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onLaunch: (id: string) => void;
  onOptimize: (id: string) => void;
  onNav: (v: "home" | "settings") => void;
  open: boolean;
  onCloseDrawer: () => void;
}

export default function Sidebar({
  games,
  tweaks,
  view,
  selected,
  expanded,
  stats,
  version,
  onAddGame,
  onSelectGame,
  onToggleExpand,
  onLaunch,
  onOptimize,
  onNav,
  open,
  onCloseDrawer,
}: SidebarProps) {
  const added = games.filter((g) => g.added);

  return (
    <aside
      className={`w-[268px] flex-none bg-sf border-r border-line flex flex-col min-h-0 transition-transform duration-300 ${
        open ? "translate-x-0 shadow-2xl" : "-translate-x-[101%]"
      } lg:translate-x-0 fixed lg:relative inset-y-0 left-0 z-[55] lg:z-auto`}
      aria-label="Sidebar"
    >
      <div className="h-16 flex-none px-4 flex items-center gap-2.5 border-b border-line">
        <span className="h-8 w-8 grid place-items-center rounded-lg bg-red/10 border border-red/30 text-red flex-none">
          <IconBolt size={15} />
        </span>
        <span className="min-w-0 flex-1 leading-none">
          <span className="block font-disp font-bold text-[17px] uppercase tracking-[0.03em]">
            ZLauncher
          </span>
          <span className="block text-[9px] text-mu font-mono tracking-[0.18em] mt-1">
            v{version}
          </span>
        </span>
        <button
          onClick={onCloseDrawer}
          className="lg:hidden h-8 w-8 grid place-items-center rounded-md text-mu hover:text-tx"
          aria-label="Tutup menu"
        >
          <IconChevron size={14} className="rotate-90" />
        </button>
      </div>

      <div className="p-3">
        <button
          onClick={onAddGame}
          className="w-full h-10 rounded-lg bg-red text-white text-[13px] font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
        >
          <IconPlus size={14} />
          Add Game
        </button>
      </div>

      <div className="px-4 pb-2 flex items-center justify-between">
        <span className="text-[9.5px] font-semibold tracking-[0.2em] text-mu">LIBRARY</span>
        <span className="text-[9.5px] font-mono text-mu">
          {added.length}/{games.length}
        </span>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-2 pb-2" aria-label="Game tersimpan">
        {added.length === 0 && (
          <p className="px-2 py-5 text-[11.5px] text-mu leading-relaxed">
            Belum ada game. Tekan <span className="text-tx font-medium">Add Game</span> untuk
            memilih game yang sudah terinstall.
          </p>
        )}

        {added.map((g) => {
          const isOpen = expanded === g.id;
          const active = view === "game" && selected === g.id;
          const list = tweaks[g.id] ?? [];
          const onN = list.filter((t) => t.on).length;
          return (
            <div key={g.id} className="mb-0.5">
              <button
                onClick={() => {
                  onSelectGame(g.id);
                  onToggleExpand(g.id);
                  onCloseDrawer();
                }}
                aria-expanded={isOpen}
                aria-current={active ? "page" : undefined}
                className={`w-full flex items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors ${
                  active ? "bg-sf2" : "hover:bg-sf2/70"
                }`}
              >
                <span className="relative flex-none">
                  <Tile letter={g.letter} color={g.color} size={28} radius={7} icon={g.icon} />
                  {active && (
                    <span className="absolute -left-[9px] top-1/2 -translate-y-1/2 h-4 w-[2px] rounded-full bg-red" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-medium truncate">{g.name}</span>
                  <span className="block text-[9.5px] text-mu font-mono truncate mt-0.5">
                    {onN > 0 ? `${onN} optimize aktif` : g.platform}
                  </span>
                </span>
                <IconChevron
                  size={12}
                  className={`flex-none text-mu transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className="grid transition-[grid-template-rows] duration-200 ease-out"
                style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <div className="flex gap-1.5 pl-[42px] pr-2 pb-2 pt-1">
                    <button
                      onClick={() => onOptimize(g.id)}
                      className="flex-1 h-7 rounded-md border border-line bg-sf2 text-[10.5px] font-semibold text-tx/80 flex items-center justify-center gap-1.5 hover:border-red/40 hover:text-tx transition"
                    >
                      <IconSliders size={11} />
                      Optimize
                    </button>
                    <button
                      onClick={() => onLaunch(g.id)}
                      className="flex-1 h-7 rounded-md bg-red/12 border border-red/35 text-red3 text-[10.5px] font-semibold flex items-center justify-center gap-1.5 hover:bg-red/20 hover:text-white transition"
                    >
                      <IconPlay size={11} />
                      Run
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line p-2 space-y-0.5">
        {(
          [
            ["home", "Dashboard", IconGrid],
            ["settings", "Settings", IconGear],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => {
              onNav(key);
              onCloseDrawer();
            }}
            aria-current={view === key ? "page" : undefined}
            className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[12.5px] font-medium transition-colors ${
              view === key ? "bg-sf2 text-tx" : "text-mu hover:text-tx hover:bg-sf2/70"
            }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      <Telemetry stats={stats} />
    </aside>
  );
}
