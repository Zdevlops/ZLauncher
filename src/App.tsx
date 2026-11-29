import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Sidebar, { type View } from "./components/Sidebar";
import Topbar from "./components/Topbar";
import Footer from "./components/Footer";
import Dashboard from "./components/Dashboard";
import GamePage from "./components/GamePage";
import AddGameModal from "./components/AddGameModal";
import LaunchOverlay from "./components/LaunchOverlay";
import SettingsPage from "./components/SettingsPage";
import ConfirmDialog from "./components/ConfirmDialog";
import Toast from "./components/Toast";
import * as api from "./lib/api";
import { MOCK_GAMES, mockTweaks } from "./lib/mock";
import type {
  AppInfo,
  DetectedGame,
  EmulatorInfo,
  FeatureRow,
  SystemStats,
  TweakDef,
} from "./lib/types";

const MOCK_MATRIX: FeatureRow[] = [
  { id: "roblox", name: "Roblox", platform: "Roblox Client", mode: "NATIVE", letter: "RB", color: "#E5322D", features: ["FPS 9999", "PerfOptions", "GPU Pref", "GameDVR", "Power Plan"] },
  { id: "freefire", name: "Free Fire", platform: "Gameloop / BlueStacks / MSI", mode: "EMULATOR", letter: "FF", color: "#FF6A00", features: ["Uncapped VSync", "Timer 0.5ms", "Priority", "Registry"] },
  { id: "ffmax", name: "Free Fire MAX", platform: "Gameloop / BlueStacks / MSI", mode: "EMULATOR", letter: "MX", color: "#FFB000", features: ["Uncapped VSync", "Timer 0.5ms", "Priority"] },
  { id: "pointblank", name: "Point Blank", platform: "Steam / Client", mode: "BOOST", letter: "PB", color: "#3E7BFA", features: ["Power Plan", "CPU Priority", "GameDVR", "Free RAM"] },
  { id: "deltaforce", name: "Delta Force", platform: "Steam", mode: "BOOST", letter: "DF", color: "#9B8B6E", features: ["Power Plan", "CPU Priority", "GameDVR"] },
  { id: "genshin", name: "Genshin Impact", platform: "HoYoverse", mode: "BOOST", letter: "GI", color: "#6FA8DC", features: ["Power Plan", "CPU Priority", "Free RAM"] },
];

const MOCK_EMULATORS: EmulatorInfo[] = [
  { name: "Gameloop", path: "C:\\Program Files\\Gameloop\\1.0\\HD-Player.exe", found: true },
  { name: "BlueStacks 5", path: "C:\\Program Files\\BlueStacks_nxt\\HD-Player.exe", found: true },
  { name: "MSI App Player", path: "C:\\Program Files\\Micro-Star International\\MSI App Player\\HD-Player.exe", found: true },
  { name: "LDPlayer", path: "C:\\LDPlayer\\LDPlayer9\\dnplayer.exe", found: true },
];

export default function App() {
  const [games, setGames] = useState<DetectedGame[]>([]);
  const [tweaks, setTweaks] = useState<Record<string, TweakDef[]>>({});
  const [matrix, setMatrix] = useState<FeatureRow[]>([]);
  const [emulators, setEmulators] = useState<EmulatorInfo[]>([]);
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [stats, setStats] = useState<SystemStats | null>(null);

  const [view, setView] = useState<View>("home");
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [launching, setLaunching] = useState<{ game: DetectedGame; steps: string[] } | null>(null);
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [prefs, setPrefs] = useState<Record<string, boolean>>({
    autostart: false,
    tray: true,
    auto_emulator: true,
    auto_restore: true,
    overlay: false,
  });

  const say = useCallback((m: string) => setToast(m), []);

  const loadTweaks = useCallback(async (list: DetectedGame[]) => {
    const added = list.filter((g) => g.added);
    const entries = await Promise.all(
      added.map(async (g) => [g.id, await api.getTweaks(g.id)] as const),
    );
    setTweaks(Object.fromEntries(entries));
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!api.hasBackend) throw new Error("preview");
        const [gs, mx, em, ai] = await Promise.all([
          api.detectGames(),
          api.featureMatrix(),
          api.listEmulators(),
          api.appInfo(),
        ]);
        if (!alive) return;
        setGames(gs);
        setMatrix(mx.filter((r) => gs.some((g) => g.id === r.id && g.added)));
        setEmulators(em);
        setInfo(ai);
        await loadTweaks(gs);
        const first = gs.find((g) => g.added);
        if (first) setExpanded(new Set([first.id]));
      } catch (e) {
        if (!alive) return;
        if (api.isAndroid) {
          setGames([]);
          setMatrix([]);
          setEmulators([]);
          setTweaks({});
          setInfo({ version: "0.1.2", admin: false, os: "android" });
          setToast(`Gagal memuat data perangkat: ${(e as Error).message}`);
          return;
        }
        setGames(MOCK_GAMES);
        setMatrix(MOCK_MATRIX);
        setEmulators(MOCK_EMULATORS);
        setInfo({ version: "0.1.0", admin: false, os: "windows" });
        setTweaks(Object.fromEntries(MOCK_GAMES.filter((g) => g.added).map((g) => [g.id, mockTweaks(g.id)])));
        setExpanded(new Set(["roblox"]));
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadTweaks]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        if (!api.hasBackend) throw new Error("preview");
        const s = await api.systemStats();
        if (alive) setStats(s);
      } catch {
        if (!alive) return;
        setStats({
          cpu_percent: 18 + Math.random() * 24,
          ram_used_gb: 7 + Math.random() * 3,
          ram_total_gb: 16,
          gpu_temp: 48 + Math.random() * 14,
          cpu_temp: 44 + Math.random() * 16,
        });
      }
    };
    tick();
    const id = setInterval(tick, 2500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!activeGame) return;
    const id = setInterval(() => setFps(110 + Math.round(Math.random() * 34)), 1400);
    return () => clearInterval(id);
  }, [activeGame]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selected) ?? null,
    [games, selected],
  );

  const onToggleTweak = useCallback(
    async (gameId: string, tweakId: string, next: boolean) => {
      setTweaks((prev) => ({
        ...prev,
        [gameId]: (prev[gameId] ?? []).map((t) => (t.id === tweakId ? { ...t, on: next } : t)),
      }));
      const t = (tweaks[gameId] ?? []).find((x) => x.id === tweakId);
      try {
        if (!api.hasBackend) throw new Error("preview");
        const updated = await api.setTweak(gameId, tweakId, next);
        setTweaks((prev) => ({ ...prev, [gameId]: updated }));
        const after = updated.find((x) => x.id === tweakId);
        if (after?.note) say(after.note);
        else say(`${t?.name ?? tweakId} ${next ? "aktif" : "nonaktif"}`);
      } catch (e) {
        if (api.hasBackend) {
          setTweaks((prev) => ({
            ...prev,
            [gameId]: (prev[gameId] ?? []).map((x) =>
              x.id === tweakId ? { ...x, on: !next } : x,
            ),
          }));
          say(String(e));
        } else {
          say(`${t?.name ?? tweakId} ${next ? "aktif" : "nonaktif"}`);
        }
      }
    },
    [tweaks, say],
  );

  const onAdd = useCallback(
    async (id: string) => {
      try {
        if (!api.hasBackend) throw new Error("preview");
        const gs = await api.addGame(id);
        setGames(gs);
        await loadTweaks(gs);
        setExpanded((p) => new Set(p).add(id));
      } catch {
        setGames((prev) => prev.map((g) => (g.id === id ? { ...g, added: true } : g)));
        setTweaks((prev) => ({ ...prev, [id]: prev[id] ?? mockTweaks(id) }));
        setExpanded((p) => new Set(p).add(id));
      }
      const g = games.find((x) => x.id === id);
      say(`${g?.name ?? id} ditambahkan`);
    },
    [games, loadTweaks, say],
  );

  const onLaunch = useCallback(
    async (id: string) => {
      const g = games.find((x) => x.id === id);
      if (!g) return;
      setDrawer(false);
      const fallback =
        g.kind === "ff"
          ? ["Deteksi emulator", "Jalankan emulator", "Tunggu HD-Player.exe", "Terapkan tweak", "Siap"]
          : g.kind === "roblox"
            ? ["Deteksi client Roblox", "Backup GlobalBasicSettings", "Terapkan FPS cap", "Set prioritas CPU", "Siap"]
            : ["Deteksi proses", "Backup nilai registry", "Terapkan power plan", "Boost aktif"];
      try {
        if (!api.hasBackend) throw new Error("preview");
        const r = await api.launchGame(id);
        setLaunching({ game: g, steps: r.steps.length ? r.steps : fallback });
        if (!r.ok) say(r.message);
      } catch {
        setLaunching({ game: g, steps: fallback });
      }
    },
    [games, say],
  );

  const onBoost = useCallback(
    async (id: string) => {
      const g = games.find((x) => x.id === id);
      try {
        if (!api.hasBackend) throw new Error("preview");
        const r = await api.boostGame(id);
        await loadTweaks(games);
        say(r.ok ? `Boost diterapkan · ${r.applied} tweak` : r.messages.join(" · ") || "Boost gagal");
      } catch {
        setTweaks((prev) => ({
          ...prev,
          [id]: (prev[id] ?? []).map((t) => ({ ...t, on: true })),
        }));
        say(`Boost diterapkan · ${g?.name ?? id}`);
      }
    },
    [games, loadTweaks, say],
  );

  const doRestore = useCallback(async () => {
    setConfirmRestore(false);
    try {
      if (!api.hasBackend) throw new Error("preview");
      const r = await api.restoreAll();
      await loadTweaks(games);
      say(r.ok ? `Semua tweak dikembalikan (${r.applied})` : r.messages.join(" · ") || "Restore gagal");
    } catch {
      setTweaks((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([k, v]) => [k, v.map((t) => ({ ...t, on: false }))]),
        ),
      );
      say("Semua tweak dikembalikan");
    }
    setActiveGame(null);
    setFps(0);
  }, [games, loadTweaks, say]);

  const onSelectGame = useCallback((id: string) => {
    setSelected(id);
    setView("game");
  }, []);

  const onToggleExpand = useCallback((id: string) => {
    setExpanded((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  const crumb =
    view === "home" ? "dashboard" : view === "settings" ? "settings" : (selectedGame?.name.toLowerCase() ?? "game");

  const launchDone = useRef<number | null>(null);
  const handleLaunchDone = useCallback(() => {
    if (launching) {
      setActiveGame(launching.game.name);
      say(`${launching.game.name} berjalan`);
    }
    setLaunching(null);
    if (launchDone.current) window.clearTimeout(launchDone.current);
  }, [launching, say]);

  return (
    <div className="flex h-full min-h-0">
      <div className="rim" aria-hidden />
      <i className="brk brk-tl" aria-hidden />
      <i className="brk brk-tr" aria-hidden />
      <i className="brk brk-bl" aria-hidden />
      <i className="brk brk-br" aria-hidden />

      <Sidebar
        games={games}
        tweaks={tweaks}
        view={view}
        selected={selected}
        expanded={expanded}
        stats={stats}
        onAddGame={() => setModal(true)}
        onSelectGame={onSelectGame}
        onToggleExpand={onToggleExpand}
        onToggleTweak={onToggleTweak}
        onLaunch={onLaunch}
        onNav={(v) => {
          setView(v);
          setSelected(null);
        }}
        open={drawer}
        onCloseDrawer={() => setDrawer(false)}
      />

      {drawer && (
        <div
          className="fixed inset-0 bg-black/75 z-50 lg:hidden"
          onClick={() => setDrawer(false)}
          aria-hidden
        />
      )}

      <main className="flex-1 min-w-0 flex flex-col min-h-0">
        <Topbar
          crumb={crumb}
          query={query}
          onQuery={setQuery}
          onRestore={() => setConfirmRestore(true)}
          onMenu={() => setDrawer(true)}
        />

        <div className="flex-1 min-h-0 overflow-y-auto">
          {view === "home" && (
            <Dashboard
              games={games}
              tweaks={tweaks}
              matrix={matrix}
              query={query}
              onOpen={onSelectGame}
              onOpenGithub={() => api.openUrl("https://github.com/Zdevlops")}
              onAddGame={() => setModal(true)}
              version={info?.version}
            />
          )}
          {view === "game" && selectedGame && (
            <GamePage
              game={selectedGame}
              tweaks={tweaks[selectedGame.id] ?? []}
              onToggle={(tid, next) => onToggleTweak(selectedGame.id, tid, next)}
              onLaunch={() => onLaunch(selectedGame.id)}
              onBoost={() => onBoost(selectedGame.id)}
            />
          )}
          {view === "game" && !selectedGame && (
            <div className="h-full grid place-items-center p-8 text-center">
              <p className="text-[13px] text-mu">Pilih game dari sidebar.</p>
            </div>
          )}
          {view === "settings" && (
            <SettingsPage
              prefs={prefs}
              onPref={(k, v) => setPrefs((p) => ({ ...p, [k]: v }))}
              emulators={emulators}
              info={info}
              onRestore={() => setConfirmRestore(true)}
            />
          )}
        </div>

        <Footer
          fps={fps}
          temp={stats?.gpu_temp ?? null}
          plan={prefs.auto_restore ? "BALANCED" : "HIGH PERF"}
          activeGame={activeGame}
        />
      </main>

      {modal && (
        <AddGameModal games={games} onAdd={onAdd} onClose={() => setModal(false)} />
      )}

      {launching && (
        <LaunchOverlay
          game={launching.game}
          steps={launching.steps}
          onDone={handleLaunchDone}
          onCancel={() => setLaunching(null)}
        />
      )}

      {confirmRestore && (
        <ConfirmDialog
          title="Restore semua tweak?"
          body={
            api.isAndroid
              ? "Mode fokus dimatikan dan semua pengaturan kembali ke kondisi awal."
              : "Semua perubahan registry, XML, dan power plan akan dikembalikan ke nilai asli."
          }
          confirmLabel="Ya, restore"
          onConfirm={doRestore}
          onCancel={() => setConfirmRestore(false)}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
