import type { AppInfo, EmulatorInfo } from "../lib/types";
import { isAndroid } from "../lib/api";
import Switch from "./Switch";

interface SettingsPageProps {
  prefs: Record<string, boolean>;
  onPref: (key: string, value: boolean) => void;
  emulators: EmulatorInfo[];
  info: AppInfo | null;
  onRestore: () => void;
}

const PREF_DEFS: [string, string, string][] = isAndroid
  ? [
      ["autostart", "Mulai saat boot", "Buka launcher saat perangkat menyala"],
      ["tray", "Notifikasi ringkas", "Sembunyikan notifikasi rutin"],
      ["auto_emulator", "Scan otomatis", "Deteksi game baru yang terinstall"],
      ["auto_restore", "Auto-restore saat exit", "Kembalikan mode fokus ketika game ditutup"],
      ["overlay", "Telemetry overlay", "Tampilkan FPS & suhu di atas game"],
    ]
  : [
      ["autostart", "Mulai dengan Windows", "Buka launcher saat login"],
      ["tray", "Minimize ke tray", "Jalan di background"],
      ["auto_emulator", "Auto-detect emulator", "Scan Gameloop, BlueStacks, MSI, LDPlayer"],
      ["auto_restore", "Auto-restore saat exit", "Kembalikan tweak ketika game ditutup"],
      ["overlay", "Telemetry overlay", "Tampilkan FPS & suhu di atas game"],
    ];

export default function SettingsPage({
  prefs,
  onPref,
  emulators,
  info,
  onRestore,
}: SettingsPageProps) {
  return (
    <div className="max-w-3xl mx-auto px-4 lg:px-8 py-7 lg:py-9 fade-up">
      <div className="text-[10px] font-mono tracking-[0.3em] text-red3">PREFERENCES</div>
      <h1 className="font-disp text-[32px] lg:text-[40px] font-bold uppercase leading-none tracking-wide mt-1">
        Settings
      </h1>

      <div className="mt-6 rounded-2xl border border-line bg-sf overflow-hidden">
        <div className="px-4 py-3 border-b border-line text-[10px] font-mono tracking-[0.22em] text-mu">
          GENERAL
        </div>
        <div className="divide-y divide-line">
          {PREF_DEFS.map(([key, name, desc]) => (
            <div key={key} className="flex items-center gap-4 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium">{name}</div>
                <div className="text-[11px] text-mu mt-0.5">{desc}</div>
              </div>
              <Switch
                on={!!prefs[key]}
                label={name}
                onChange={(v) => onPref(key, v)}
              />
            </div>
          ))}
        </div>
      </div>

      <div className={isAndroid ? "hidden" : "mt-3 rounded-2xl border border-line bg-sf overflow-hidden"}>
        <div className="px-4 py-3 border-b border-line text-[10px] font-mono tracking-[0.22em] text-mu">
          EMULATOR PATH
        </div>
        <div className="p-4 space-y-2.5">
          {emulators.length === 0 && (
            <p className="text-[12px] text-mu">Belum ada emulator terdeteksi.</p>
          )}
          {emulators.map((e) => (
            <div key={e.name} className="flex items-center gap-3">
              <span
                className={`h-1.5 w-1.5 rounded-full ${e.found ? "bg-ok" : "bg-line2"}`}
              />
              <span className="text-[12.5px] flex-1">{e.name}</span>
              <span className="text-[10px] font-mono text-mu truncate max-w-[45%]">
                {e.path ?? "—"}
              </span>
              <span
                className={`text-[9.5px] font-mono ${e.found ? "text-ok" : "text-mu/60"}`}
              >
                {e.found ? "FOUND" : "MISSING"}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 rounded-2xl border border-red/25 bg-red/[0.04] overflow-hidden">
        <div className="px-4 py-3 border-b border-red/20 text-[10px] font-mono tracking-[0.22em] text-red3">
          DANGER ZONE
        </div>
        <div className="p-4 flex items-center justify-between gap-4">
          <div>
            <div className="text-[13px] font-medium">Restore semua tweak</div>
            <div className="text-[11px] text-mu mt-0.5">
              {isAndroid
                ? "Matikan mode fokus dan kembalikan pengaturan ke kondisi awal."
                : "Kembalikan registry, XML, dan power plan ke nilai asli."}
            </div>
          </div>
          <button
            onClick={onRestore}
            className="h-9 px-3.5 rounded-lg border border-red/[0.45] text-red3 text-[12px] font-semibold hover:bg-red hover:text-white transition flex-none"
          >
            Restore
          </button>
        </div>
      </div>

      <div className="mt-4 text-[10.5px] font-mono text-mu/60 space-y-1">
        <p>ZLauncher v{info?.version ?? "0.1.0"} · Develop by @Zdevlops · MIT</p>
        <p>
          {info?.os ?? "windows"} ·{" "}
          {info?.admin ? (
            <span className="text-ok">administrator</span>
          ) : (
            <span className="text-mu">mode user (tweak admin butuh elevasi)</span>
          )}
        </p>
      </div>
    </div>
  );
}
