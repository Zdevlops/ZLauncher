export type GameKind = "roblox" | "ff" | "generic";

export interface DetectedGame {
  id: string;
  name: string;
  platform: string;
  kind: GameKind;
  letter: string;
  color: string;
  icon?: string | null;
  path: string | null;
  installed: boolean;
  added: boolean;
  emulator: string | null;
}

export interface TweakDef {
  id: string;
  name: string;
  desc: string;
  value: string;
  on: boolean;
  requires_admin: boolean;
  available: boolean;
  note: string | null;
  action?: boolean;
}

export interface SystemStats {
  cpu_percent: number;
  ram_used_gb: number;
  ram_total_gb: number;
  gpu_temp: number | null;
  cpu_temp: number | null;
}

export interface EmulatorInfo {
  name: string;
  path: string | null;
  found: boolean;
}

export interface LaunchResult {
  ok: boolean;
  steps: string[];
  message: string;
}

export interface ActionReport {
  ok: boolean;
  applied: number;
  skipped: number;
  messages: string[];
}

export interface AppInfo {
  version: string;
  admin: boolean;
  os: string;
}

export interface DoctorReport {
  ok: boolean;
  checks: { name: string; ok: boolean; detail: string }[];
}

export type Prefs = {
  autostart: boolean;
  tray: boolean;
  auto_emulator: boolean;
  auto_restore: boolean;
};
