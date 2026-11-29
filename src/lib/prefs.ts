import type { Prefs } from "./types";

const KEY = "zlauncher.prefs";

const DEFAULTS: Prefs = {
  autostart: false,
  tray: true,
  auto_emulator: true,
  auto_restore: true,
};

export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return { ...DEFAULTS, ...parsed };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePrefs(p: Prefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage penuh atau diblokir */
  }
}
