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

export const isTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export async function detectGames(): Promise<DetectedGame[]> {
  return invoke<DetectedGame[]>("detect_games");
}

export async function addGame(id: string): Promise<DetectedGame[]> {
  return invoke<DetectedGame[]>("add_game", { id });
}

export async function removeGame(id: string): Promise<DetectedGame[]> {
  return invoke<DetectedGame[]>("remove_game", { id });
}

export async function getTweaks(gameId: string): Promise<TweakDef[]> {
  return invoke<TweakDef[]>("get_tweaks", { gameId });
}

export async function setTweak(
  gameId: string,
  tweakId: string,
  enabled: boolean,
): Promise<TweakDef[]> {
  return invoke<TweakDef[]>("set_tweak", { gameId, tweakId, enabled });
}

export async function launchGame(gameId: string): Promise<LaunchResult> {
  return invoke<LaunchResult>("launch_game", { gameId });
}

export async function boostGame(gameId: string): Promise<ActionReport> {
  return invoke<ActionReport>("boost_game", { gameId });
}

export async function restoreAll(): Promise<ActionReport> {
  return invoke<ActionReport>("restore_all");
}

export async function systemStats(): Promise<SystemStats> {
  return invoke<SystemStats>("system_stats");
}

export async function listEmulators(): Promise<EmulatorInfo[]> {
  return invoke<EmulatorInfo[]>("list_emulators");
}

export async function featureMatrix(): Promise<FeatureRow[]> {
  return invoke<FeatureRow[]>("feature_matrix");
}

export async function appInfo(): Promise<AppInfo> {
  return invoke<AppInfo>("app_info");
}

export async function openUrl(url: string): Promise<void> {
  if (!isTauri) {
    window.open(url, "_blank");
    return;
  }
  await invoke("open_url", { url });
}
