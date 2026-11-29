import type { DetectedGame, SystemStats, TweakDef } from "../lib/types";
import Tile from "./Tile";
import Switch from "./Switch";
import Telemetry from "./Telemetry";
import {
  IconBolt,
  IconChevron,
  IconGear,
  IconGrid,
  IconPlay,
  IconPlus,
} from "./Icons";

export type View = "home" | "game" | "settings";

interface SidebarProps {
  games: DetectedGame[];
  tweaks: Record<string, TweakDef[]>;
  view: View;
  selected: string | null;
  expanded: Set<string>;
  stats: SystemStats | null;
  onAddGame: () => void;
  onSelectGame: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onToggleTweak: (gameId: string, tweakId: string, next: boolean) => void;
  onLaunch: (id: string) => void;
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
  onAddGame,
  onSelectGame,
  onToggleExpand,
  onToggleTweak,
  onLaunch,
  onNav,
  open,
  onCloseDrawer,
}: SidebarProps) {
  const added = games.filter((g) => g.added);

  return (
    <aside
      className={`w-[296px] flex-none bg-sf border-r border-line flex flex-col min-h-0 transition-transform duration-300 ${
        open ? "translate-x-0" : "-translate-x-[101%]"
      } lg:translate-x-0 fixed lg:relative inset-y-0 left-0 z-[55] lg:z-auto`}
      style={
        open
          ? { boxShadow: "24px 0 70px rgba(0,0,0,.85), 1px 0 0 rgba(var(--acc-rgb),.18)" }
          : undefined
      }
      aria-label="Sidebar"
    >
      <div className="px-5 pt-5 pb-4 flex items-center gap-3">
        <div className="relative h-9 w-9 grid place-items-center rounded-[10px] bg-red/10 border border-red/[0.35]">
          <IconBolt size={17} className="text-red" />
          <span className="absolute inset-0 rounded-[10px] shadow-[0_0_18px_-4px_rgba(var(--acc-rgb),.9)]" />
        </div>
        <div className="leading-none min-w-0">
          <div className="font-disp font-bold text-[19px] tracking-[0.02em] uppercase">ZLauncher</div>
          <div className="text-[10px] text-mu font-mono tracking-[0.22em] mt-1">LAUNCHER 0.1</div>
        </div>
      </div>

      <div className="px-4 pb-4">
        <button
          onClick={onAddGame}
          className="w-full h-11 rounded-[10px] bg-red text-white font-semibold text-[13.5px] flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.985] transition shadow-[0_10px_30px_-12px_rgba(var(--acc-rgb),.95)]"
        >
          <IconPlus size={15} />
          Add Game
        </button>
      </div>

      <div className="px-4 pb-2 flex items-center justify-between">
        <span className="text-[10px] font-semibold tracking-[0.24em] text-mu">LIBRARY</span>
        <span className="text-[10px] font-mono text-mu">
          {added.length}/{games.length}
        </span>
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-2 pb-3 space-y-0.5">
        {added.length === 0 && (
          <p className="px-3 py-6 text-[11.5px] text-mu leading-relaxed">
            Belum ada game. Tekan <b className="text-tx">Add Game</b> untuk menambahkan game yang sudah
            terinstall.
          </p>
        )}
        {added.map((g) => {
          const isOpen = expanded.has(g.id);
          const active = view === "game" && selected === g.id;
          const list = tweaks[g.id] ?? [];
          const onN = list.filter((t) => t.on).length;
          return (
            <div key={g.id}>
              <button
                className="grow-row"
                data-active={active}
                aria-expanded={isOpen}
                onClick={() => {
                  onSelectGame(g.id);
                  onToggleExpand(g.id);
                  onCloseDrawer();
                }}
              >
                <Tile letter={g.letter} color={g.color} size={32} icon={g.icon} />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-[13px] font-medium truncate ${
                      active ? "text-tx" : "text-tx/85"
                    }`}
                  >
                    {g.name}
                  </span>
                  <span className="block text-[10px] text-mu font-mono truncate">
                    {g.platform} · {onN}/{list.length}
                  </span>
                </span>
                <span
                  className={`text-mu transition-transform duration-200 ${
                    isOpen ? "rotate-180" : ""
                  }`}
                >
                  <IconChevron size={13} />
                </span>
              </button>

              <div
                className="grid transition-[grid-template-rows] duration-[260ms] ease-out"
                style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
              >
                <div className="overflow-hidden">
                  <div className="ml-[18px] pl-3 border-l border-line py-1.5 space-y-0.5">
                    {list.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center gap-2 px-2 py-[5px] rounded-md hover:bg-sf2/70"
                      >
                        <span className="flex-1 min-w-0 text-[11.5px] text-tx/80 truncate">
                          {t.name}
                        </span>
                        <Switch
                          on={t.on}
                          label={`${t.name} untuk ${g.name}`}
                          disabled={!t.available}
                          onChange={(next) => onToggleTweak(g.id, t.id, next)}
                        />
                      </div>
                    ))}
                    <button
                      onClick={() => onLaunch(g.id)}
                      className="mt-1.5 w-full h-8 rounded-md bg-red/[0.12] border border-red/[0.35] text-red3 text-[11.5px] font-semibold flex items-center justify-center gap-1.5 hover:bg-red/20 hover:text-white transition"
                    >
                      <IconPlay size={14} />
                      Run
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line px-2 py-2 space-y-0.5">
        <button
          className="grow-row !py-2 text-mu hover:text-tx"
          data-active={view === "home"}
          onClick={() => {
            onNav("home");
            onCloseDrawer();
          }}
        >
          <IconGrid size={15} />
          <span className={`text-[13px] font-medium flex-1 ${view === "home" ? "text-tx" : ""}`}>
            Dashboard
          </span>
        </button>
        <button
          className="grow-row !py-2 text-mu hover:text-tx"
          data-active={view === "settings"}
          onClick={() => {
            onNav("settings");
            onCloseDrawer();
          }}
        >
          <IconGear size={15} />
          <span className={`text-[13px] font-medium flex-1 ${view === "settings" ? "text-tx" : ""}`}>
            Settings
          </span>
        </button>
      </div>

      <Telemetry stats={stats} />
    </aside>
  );
}
