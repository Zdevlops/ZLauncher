import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  ActionReport,
  AppInfo,
  DetectedGame,
  DoctorReport,
  EmulatorInfo,
  LaunchResult,
  SystemStats,
  TweakDef,
} from "./types";

interface AndroidBridge {
  call: (method: string, args?: string) => string;
}

function getBridge(): AndroidBridge | null {
  if (typeof window === "undefined") return null;
  const b = (window as unknown as { ZLAndroid?: AndroidBridge }).ZLAndroid;
  return b && typeof b.call === "function" ? b : null;
}

export const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
export const isAndroid = getBridge() !== null;
export const isDesktop = isTauri;
export const hasBackend = isTauri || isAndroid;

export const ELEVATION_REQUIRED = "ELEVATION_REQUIRED";

export class ElevationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ElevationError";
  }
}

type Envelope<T> = { ok: boolean; data?: T; error?: string };

function native<T>(method: string, args: Record<string, unknown> = {}): Promise<T> {
  const b = getBridge();
  if (!b) return Promise.reject(new Error("bridge android tidak tersedia"));
  try {
    const res = JSON.parse(b.call(method, JSON.stringify(args))) as Envelope<T>;
    if (!res.ok) throw new Error(res.error ?? "perintah gagal");
    return Promise.resolve(res.data as T);
  } catch (e) {
    return Promise.reject(e);
  }
}

async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args);
  } catch (e) {
    const raw = typeof e === "string" ? e : e instanceof Error ? e.message : String(e);
    if (raw.startsWith(ELEVATION_REQUIRED)) {
      throw new ElevationError(raw.slice(ELEVATION_REQUIRED.length + 1) || "butuh izin administrator");
    }
    throw new Error(raw);
  }
}

export async function detectGames(): Promise<DetectedGame[]> {
  if (isAndroid) return native<DetectedGame[]>("listGames");
  return call<DetectedGame[]>("detect_games");
}

export async function addGame(id: string): Promise<DetectedGame[]> {
  if (isAndroid) return native<DetectedGame[]>("addGame", { id });
  return call<DetectedGame[]>("add_game", { id });
}

export async function removeGame(id: string): Promise<DetectedGame[]> {
  if (isAndroid) return native<DetectedGame[]>("removeGame", { id });
  return call<DetectedGame[]>("remove_game", { id });
}

export async function getTweaks(gameId: string): Promise<TweakDef[]> {
  if (isAndroid) return native<TweakDef[]>("getTweaks", { gameId });
  return call<TweakDef[]>("get_tweaks", { gameId });
}

export async function setTweak(
  gameId: string,
  tweakId: string,
  enabled: boolean,
): Promise<TweakDef[]> {
  if (isAndroid) return native<TweakDef[]>("setTweak", { gameId, tweakId, enabled });
  return call<TweakDef[]>("set_tweak", { gameId, tweakId, enabled });
}

export async function launchGame(gameId: string): Promise<LaunchResult> {
  if (isAndroid) return native<LaunchResult>("launchGame", { gameId });
  return call<LaunchResult>("launch_game", { gameId });
}

export async function boostGame(gameId: string): Promise<ActionReport> {
  if (isAndroid) return native<ActionReport>("boostGame", { gameId });
  return call<ActionReport>("boost_game", { gameId });
}

export async function restoreAll(): Promise<ActionReport> {
  if (isAndroid) return native<ActionReport>("restoreAll");
  return call<ActionReport>("restore_all");
}

export async function systemStats(): Promise<SystemStats> {
  if (isAndroid) return native<SystemStats>("systemStats");
  return call<SystemStats>("system_stats");
}

export async function listEmulators(): Promise<EmulatorInfo[]> {
  if (isAndroid) return native<EmulatorInfo[]>("listEmulators");
  return call<EmulatorInfo[]>("list_emulators");
}

export async function appInfo(): Promise<AppInfo> {
  if (isAndroid) return native<AppInfo>("appInfo");
  return call<AppInfo>("app_info");
}

export async function openUrl(url: string): Promise<void> {
  if (isAndroid) {
    await native<void>("openUrl", { url });
    return;
  }
  if (!isTauri) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  await call<void>("open_url", { url });
}

export async function requestElevation(): Promise<boolean> {
  if (!isTauri) return false;
  return call<boolean>("request_elevation");
}

export async function setFpsOverlay(enabled: boolean): Promise<boolean> {
  if (!isTauri) return false;
  return call<boolean>("set_fps_overlay", { enabled });
}

export async function diagnostics(): Promise<DoctorReport> {
  if (isTauri) return call<DoctorReport>("diagnostics");
  return {
    ok: true,
    checks: [
      { name: "Perangkat", ok: true, detail: "Android · PackageManager" },
      { name: "Bridge", ok: isAndroid, detail: isAndroid ? "aktif" : "tidak aktif" },
    ],
  };
}

export function onFps(cb: (fps: number) => void): () => void {
  if (!isTauri) return () => {};
  let unlisten: UnlistenFn | null = null;
  let dead = false;
  listen<number>("fps://tick", (e) => cb(e.payload)).then((u) => {
    if (dead) u();
    else unlisten = u;
  });
  return () => {
    dead = true;
    unlisten?.();
  };
}
