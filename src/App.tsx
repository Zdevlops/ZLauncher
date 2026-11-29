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
import { loadPrefs, savePrefs } from "./lib/prefs";
import type {
  ActionReport,
  AppInfo,
  DoctorReport,
  DetectedGame,
  EmulatorInfo,
  Prefs,
  SystemStats,
  TweakDef,
} from "./lib/types";

const OVERLAY_KEY = "zlauncher.overlay";

export default function App() {
  const [games, setGames] = useState<DetectedGame[]>([]);
  const [tweaks, setTweaks] = useState<Record<string, TweakDef[]>>({});
  const [emulators, setEmulators] = useState<EmulatorInfo[]>([]);
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [doctor, setDoctor] = useState<DoctorReport | null>(null);
  const [checking, setChecking] = useState(false);

  const [view, setView] = useState<View>("home");
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [elevationPrompt, setElevationPrompt] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [launching, setLaunching] = useState<{ game: DetectedGame; steps: string[] } | null>(null);
  const [activeGame, setActiveGame] = useState<string | null>(null);
  const [fps, setFps] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs());
  const [overlay, setOverlay] = useState(() => localStorage.getItem(OVERLAY_KEY) === "1");

  const say = useCallback((m: string) => setToast(m), []);

  const loadTweaks = useCallback(async (list: DetectedGame[]) => {
    const added = list.filter((g) => g.added);
    const entries = await Promise.all(
      added.map(async (g) => [g.id, await api.getTweaks(g.id)] as const),
    );
    setTweaks(Object.fromEntries(entries));
  }, []);

  const refresh = useCallback(async () => {
    const gs = await api.detectGames();
    setGames(gs);
    await loadTweaks(gs);
    return gs;
  }, [loadTweaks]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!api.hasBackend) throw new Error("preview");
        const [gs, em, ai] = await Promise.all([
          api.detectGames(),
          api.listEmulators(),
          api.appInfo(),
        ]);
        if (!alive) return;
        setGames(gs);
        setEmulators(em);
        setInfo(ai);
        await loadTweaks(gs);
        const first = gs.find((g) => g.added);
        if (first) setExpanded(first.id);
      } catch (e) {
        if (!alive) return;
        if (api.isAndroid || api.isTauri) {
          setGames([]);
          setEmulators([]);
          setTweaks({});
          say(`Gagal memuat data: ${(e as Error).message}`);
        } else {
          setGames(MOCK_GAMES);
          setInfo({ version: "0.2.0", admin: false, os: "windows" });
          setTweaks(
            Object.fromEntries(MOCK_GAMES.filter((g) => g.added).map((g) => [g.id, mockTweaks(g.id)])),
          );
          setExpanded("roblox");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [loadTweaks, say]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        if (!api.hasBackend) return;
        const s = await api.systemStats();
        if (alive) setStats(s);
      } catch {
        /* biarkan nilai lama */
      }
    };
    void tick();
    const id = setInterval(tick, 3000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  useEffect(() => {
    if (!api.isTauri) return;
    return api.onFps(setFps);
  }, []);

  useEffect(() => {
    savePrefs(prefs);
  }, [prefs]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === selected) ?? null,
    [games, selected],
  );

  const guardElevation = useCallback(
    (e: unknown) => {
      if (e instanceof api.ElevationError) {
        setElevationPrompt(e.message);
        return;
      }
      say((e as Error).message || "perintah gagal");
    },
    [say],
  );

  const onToggleTweak = useCallback(
    async (gameId: string, tweakId: string, next: boolean) => {
      setBusy(tweakId);
      setTweaks((prev) => ({
        ...prev,
        [gameId]: (prev[gameId] ?? []).map((t) => (t.id === tweakId ? { ...t, on: next } : t)),
      }));
      try {
        const updated = await api.setTweak(gameId, tweakId, next);
        setTweaks((prev) => ({ ...prev, [gameId]: updated }));
        const t = updated.find((x) => x.id === tweakId);
        if (next) say(`${t?.name ?? tweakId} aktif`);
      } catch (e) {
        setTweaks((prev) => ({
          ...prev,
          [gameId]: (prev[gameId] ?? []).map((t) =>
            t.id === tweakId ? { ...t, on: !next } : t,
          ),
        }));
        guardElevation(e);
      } finally {
        setBusy(null);
      }
    },
    [guardElevation, say],
  );

  const onAdd = useCallback(
    async (id: string) => {
      try {
        const gs = await api.addGame(id);
        setGames(gs);
        await loadTweaks(gs);
        setExpanded(id);
        const g = gs.find((x) => x.id === id);
        say(`${g?.name ?? id} ditambahkan`);
      } catch (e) {
        guardElevation(e);
      }
    },
    [guardElevation, loadTweaks, say],
  );

  const onRemove = useCallback(
    async (id: string) => {
      try {
        const gs = await api.removeGame(id);
        setGames(gs);
        await loadTweaks(gs);
        if (selected === id) {
          setSelected(null);
          setView("home");
        }
        say("Game dihapus dari library");
      } catch (e) {
        guardElevation(e);
      }
    },
    [guardElevation, loadTweaks, say, selected],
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
        const r = await api.launchGame(id);
        setLaunching({ game: g, steps: r.steps.length ? r.steps : fallback });
        if (!r.ok) say(r.message);
      } catch (e) {
        setLaunching({ game: g, steps: fallback });
        guardElevation(e);
      }
    },
    [games, guardElevation, say],
  );

  const onBoost = useCallback(
    async (id: string): Promise<ActionReport | null> => {
      try {
        const r = await api.boostGame(id);
        await refresh();
        say(
          r.ok
            ? `Boost aktif · ${r.applied} optimize`
            : r.messages[0] ?? "Belum ada optimize yang bisa diterapkan",
        );
        return r;
      } catch (e) {
        guardElevation(e);
        return null;
      }
    },
    [guardElevation, refresh, say],
  );

  const onAction = useCallback(
    async (gameId: string, tweakId: string) => {
      setBusy(tweakId);
      try {
        const updated = await api.setTweak(gameId, tweakId, true);
        setTweaks((prev) => ({ ...prev, [gameId]: updated }));
      } catch (e) {
        guardElevation(e);
      } finally {
        setBusy(null);
      }
    },
    [guardElevation],
  );

  const doRestore = useCallback(async () => {
    setConfirmRestore(false);
    try {
      const r = await api.restoreAll();
      await refresh();
      say(r.ok ? `Semua optimize dikembalikan (${r.applied})` : r.messages.join(" · ") || "Restore gagal");
    } catch (e) {
      guardElevation(e);
    }
    setActiveGame(null);
    setFps(0);
  }, [guardElevation, refresh, say]);

  const onElevate = useCallback(async () => {
    setElevationPrompt(null);
    try {
      const started = await api.requestElevation();
      say(
        started
          ? "Membuka izin Windows — setujui UAC lalu launcher dibuka ulang"
          : "Tidak bisa meminta izin di build ini",
      );
    } catch (e) {
      say((e as Error).message || "gagal meminta izin");
    }
  }, [say]);

  const onOverlay = useCallback(
    async (v: boolean) => {
      setOverlay(v);
      localStorage.setItem(OVERLAY_KEY, v ? "1" : "0");
      try {
        const on = await api.setFpsOverlay(v);
        setOverlay(on);
        localStorage.setItem(OVERLAY_KEY, on ? "1" : "0");
        say(on ? "FPS overlay aktif" : "FPS overlay mati");
      } catch (e) {
        setOverlay(false);
        localStorage.setItem(OVERLAY_KEY, "0");
        say((e as Error).message || "overlay gagal dibuka");
      }
    },
    [say],
  );

  const onDiagnostics = useCallback(async () => {
    setChecking(true);
    try {
      setDoctor(await api.diagnostics());
    } catch (e) {
      say((e as Error).message || "pemeriksaan gagal");
    } finally {
      setChecking(false);
    }
  }, [say]);

  const onSelectGame = useCallback((id: string) => {
    setSelected(id);
    setView("game");
  }, []);

  const onToggleExpand = useCallback((id: string) => {
    setExpanded((prev) => (prev === id ? null : id));
  }, []);

  const launchDone = useRef<number | null>(null);
  const handleLaunchDone = useCallback(() => {
    if (launching) {
      setActiveGame(launching.game.name);
      say(`${launching.game.name} berjalan`);
    }
    setLaunching(null);
    if (launchDone.current) window.clearTimeout(launchDone.current);
  }, [launching, say]);

  const crumb =
    view === "home"
      ? "dashboard"
      : view === "settings"
        ? "settings"
        : (selectedGame?.name.toLowerCase() ?? "game");

  return (
    <div className="flex h-full min-h-0">
      <Sidebar
        games={games}
        tweaks={tweaks}
        view={view}
        selected={selected}
        expanded={expanded}
        stats={stats}
        version={info?.version ?? "0.2.0"}
        onAddGame={() => setModal(true)}
        onSelectGame={onSelectGame}
        onToggleExpand={onToggleExpand}
        onLaunch={onLaunch}
        onOptimize={(id) => {
          onSelectGame(id);
          setDrawer(false);
        }}
        onNav={(v) => {
          setView(v);
          setSelected(null);
        }}
        open={drawer}
        onCloseDrawer={() => setDrawer(false)}
      />
      {drawer && (
        <div
          className="fixed inset-0 bg-black/70 z-50 lg:hidden"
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
          admin={!!info?.admin}
        />
        <div className="flex-1 min-h-0 overflow-y-auto">
          {loading ? (
            <div className="h-full grid place-items-center">
              <span className="text-[12px] text-mu">Memuat…</span>
            </div>
          ) : (
            <>
              {view === "home" && (
                <Dashboard
                  games={games}
                  tweaks={tweaks}
                  query={query}
                  version={info?.version ?? "0.2.0"}
                  admin={!!info?.admin}
                  onOpen={onSelectGame}
                  onOpenGithub={() => void api.openUrl("https://github.com/Zdevlops")}
                  onAddGame={() => setModal(true)}
                />
              )}
              {view === "game" && selectedGame && (
                <GamePage
                  game={selectedGame}
                  tweaks={tweaks[selectedGame.id] ?? []}
                  busy={busy}
                  onToggle={(tid, next) => onToggleTweak(selectedGame.id, tid, next)}
                  onAction={(tid) => onAction(selectedGame.id, tid)}
                  onLaunch={() => void onLaunch(selectedGame.id)}
                  onBoost={() => onBoost(selectedGame.id)}
                />
              )}
              {view === "game" && !selectedGame && (
                <div className="h-full grid place-items-center p-8 text-center">
                  <p className="text-[12px] text-mu">Pilih game dari sidebar.</p>
                </div>
              )}
              {view === "settings" && (
                <SettingsPage
                  prefs={prefs}
                  onPref={(k, v) => setPrefs((p) => ({ ...p, [k]: v }))}
                  emulators={emulators}
                  info={info}
                  overlay={overlay}
                  onOverlay={(v) => void onOverlay(v)}
                  onRestore={() => setConfirmRestore(true)}
                  onElevate={() => void onElevate()}
                  onDiagnostics={() => void onDiagnostics()}
                  doctor={doctor}
                  checking={checking}
                />
              )}
            </>
          )}
        </div>
        <Footer
          fps={fps}
          temp={stats?.cpu_temp ?? null}
          plan={prefs.auto_restore ? "BALANCED" : "HIGH PERF"}
          activeGame={activeGame}
        />
      </main>

      {modal && (
        <AddGameModal
          games={games}
          onAdd={onAdd}
          onRemove={onRemove}
          onClose={() => setModal(false)}
        />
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
          title="Restore semua optimize?"
          body={
            api.isAndroid
              ? "Mode fokus dimatikan dan semua pengaturan kembali ke kondisi awal."
              : info?.admin
                ? "Registry, power plan, dan file yang diubah akan dikembalikan ke nilai asli."
                : "Restore butuh izin administrator. Izin Windows akan muncul setelah kamu setujui."
          }
          confirmLabel="Ya, restore"
          onConfirm={doRestore}
          onCancel={() => setConfirmRestore(false)}
        />
      )}
      {elevationPrompt && (
        <ConfirmDialog
          title="Butuh izin administrator"
          body={`${elevationPrompt}. Windows akan menampilkan UAC — setujui untuk melanjutkan, atau jalankan launcher sebagai administrator.`}
          confirmLabel="Minta izin"
          onConfirm={onElevate}
          onCancel={() => setElevationPrompt(null)}
        />
      )}
      {toast && <Toast message={toast} onDone={() => setToast(null)} />}
    </div>
  );
}
