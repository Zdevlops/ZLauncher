import { invoke } from "@tauri-apps/api/core";
import type {
  ActionReport,
  AppInfo,
  DetectedGame,
  EmulatorInfo,
  FeatureRow,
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
export const hasBackend = isTauri || isAndroid;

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

export async function detectGames(): Promise<DetectedGame[]> {
  if (isAndroid) return native<DetectedGame[]>("listGames");
  return invoke<DetectedGame[]>("detect_games");
}

export async function addGame(id: string): Promise<DetectedGame[]> {
  if (isAndroid) return native<DetectedGame[]>("addGame", { id });
  return invoke<DetectedGame[]>("add_game", { id });
}

export async function removeGame(id: string): Promise<DetectedGame[]> {
  if (isAndroid) return native<DetectedGame[]>("removeGame", { id });
  return invoke<DetectedGame[]>("remove_game", { id });
}

export async function getTweaks(gameId: string): Promise<TweakDef[]> {
  if (isAndroid) return native<TweakDef[]>("getTweaks", { gameId });
  return invoke<TweakDef[]>("get_tweaks", { gameId });
}

export async function setTweak(
  gameId: string,
  tweakId: string,
  enabled: boolean,
): Promise<TweakDef[]> {
  if (isAndroid) return native<TweakDef[]>("setTweak", { gameId, tweakId, enabled });
  return invoke<TweakDef[]>("set_tweak", { gameId, tweakId, enabled });
}

export async function launchGame(gameId: string): Promise<LaunchResult> {
  if (isAndroid) return native<LaunchResult>("launchGame", { gameId });
  return invoke<LaunchResult>("launch_game", { gameId });
}

export async function boostGame(gameId: string): Promise<ActionReport> {
  if (isAndroid) return native<ActionReport>("boostGame", { gameId });
  return invoke<ActionReport>("boost_game", { gameId });
}

export async function restoreAll(): Promise<ActionReport> {
  if (isAndroid) return native<ActionReport>("restoreAll");
  return invoke<ActionReport>("restore_all");
}

export async function systemStats(): Promise<SystemStats> {
  if (isAndroid) return native<SystemStats>("systemStats");
  return invoke<SystemStats>("system_stats");
}

export async function listEmulators(): Promise<EmulatorInfo[]> {
  if (isAndroid) return native<EmulatorInfo[]>("listEmulators");
  return invoke<EmulatorInfo[]>("list_emulators");
}

export async function featureMatrix(): Promise<FeatureRow[]> {
  if (isAndroid) return native<FeatureRow[]>("featureMatrix");
  return invoke<FeatureRow[]>("feature_matrix");
}

export async function appInfo(): Promise<AppInfo> {
  if (isAndroid) return native<AppInfo>("appInfo");
  return invoke<AppInfo>("app_info");
}

export async function openUrl(url: string): Promise<void> {
  if (isAndroid) {
    await native<void>("openUrl", { url });
    return;
  }
  if (!isTauri) {
    window.open(url, "_blank");
    return;
  }
  await invoke("open_url", { url });
}
