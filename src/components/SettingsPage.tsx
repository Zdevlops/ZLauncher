import type { AppInfo, DoctorReport, EmulatorInfo, Prefs } from "../lib/types";
import { isAndroid, isDesktop } from "../lib/api";
import Toggle from "./Toggle";
import { IconPulse, IconRestore, IconShield, IconSpin } from "./Icons";

interface SettingsPageProps {
  prefs: Prefs;
  onPref: (key: keyof Prefs, value: boolean) => void;
  emulators: EmulatorInfo[];
  info: AppInfo | null;
  overlay: boolean;
  onOverlay: (v: boolean) => void;
  onRestore: () => void;
  onElevate: () => void;
  onDiagnostics: () => void;
  doctor: DoctorReport | null;
  checking: boolean;
}

const PREFS: { key: keyof Prefs; name: string; desc: string }[] = [
  {
    key: "autostart",
    name: isAndroid ? "Mulai saat boot" : "Mulai dengan Windows",
    desc: isAndroid ? "Buka launcher saat perangkat menyala" : "Buka launcher saat login",
  },
  {
    key: "tray",
    name: isAndroid ? "Notifikasi ringkas" : "Minimize ke tray",
    desc: isAndroid ? "Sembunyikan notifikasi rutin" : "Tetap jalan di background",
  },
  {
    key: "auto_emulator",
    name: "Scan otomatis",
    desc: isAndroid ? "Deteksi game baru yang terinstall" : "Deteksi emulator dan game baru",
  },
  {
    key: "auto_restore",
    name: "Auto-restore",
    desc: isAndroid
      ? "Kembalikan mode fokus saat game ditutup"
      : "Kembalikan optimize saat game ditutup",
  },
];

export default function SettingsPage({
  prefs,
  onPref,
  emulators,
  info,
  overlay,
  onOverlay,
  onRestore,
  onElevate,
  onDiagnostics,
  doctor,
  checking,
}: SettingsPageProps) {
  return (
    <div className="max-w-2xl mx-auto px-5 lg:px-8 py-6 lg:py-8 fade-up">
      <h1 className="font-disp text-[30px] lg:text-[36px] font-bold uppercase leading-none">
        Settings
      </h1>

      <section className="mt-5 rounded-panel border border-line bg-sf overflow-hidden">
        <h2 className="h-11 px-4 border-b border-line flex items-center text-[12.5px] font-medium">
          Umum
        </h2>
        <div className="divide-y divide-line">
          {PREFS.map(({ key, name, desc }) => (
            <div key={key} className="flex items-center gap-4 px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium">{name}</div>
                <div className="text-[11.5px] text-mu mt-0.5">{desc}</div>
              </div>
              <Toggle on={!!prefs[key]} label={name} onChange={(v) => onPref(key, v)} />
            </div>
          ))}
        </div>
      </section>

      {isDesktop && (
        <section className="mt-3 rounded-panel border border-line bg-sf overflow-hidden">
          <h2 className="h-11 px-4 border-b border-line flex items-center text-[12.5px] font-medium">
            Performa
          </h2>
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line">
            <IconPulse size={14} className="text-mu flex-none" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium">FPS overlay</div>
              <div className="text-[11.5px] text-mu mt-0.5">
                Chip FPS di atas game, dihitung dari hook DirectX.
              </div>
            </div>
            <Toggle on={overlay} label="FPS overlay" onChange={onOverlay} />
          </div>
          <div className="flex items-center gap-3 px-4 py-3.5">
            <IconShield size={14} className="text-mu flex-none" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium flex items-center gap-2">
                Izin administrator
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                    info?.admin ? "border-ok/30 text-ok" : "border-line2 text-dim"
                  }`}
                >
                  {info?.admin ? "aktif" : "belum"}
                </span>
              </div>
              <div className="text-[11.5px] text-mu mt-0.5">
                Dibutuhkan untuk optimize registry, power plan, dan restore.
              </div>
            </div>
            {!info?.admin && (
              <button
                onClick={onElevate}
                className="h-8 px-3 rounded-ctl bg-red text-white text-[11.5px] font-semibold hover:brightness-110 transition flex-none"
              >
                Minta izin
              </button>
            )}
          </div>
        </section>
      )}

      <section
        className={isAndroid ? "hidden" : "mt-3 rounded-panel border border-line bg-sf overflow-hidden"}
      >
        <h2 className="h-11 px-4 border-b border-line flex items-center text-[12.5px] font-medium">
          Emulator
        </h2>
        <div className="px-4 py-3 space-y-2">
          {emulators.length === 0 && (
            <p className="text-[11.5px] text-mu">Belum ada emulator terdeteksi.</p>
          )}
          {emulators.map((e) => (
            <div key={e.name} className="flex items-center gap-2.5">
              <span className={`h-1.5 w-1.5 rounded-full ${e.found ? "bg-ok" : "bg-line2"}`} />
              <span className="text-[12px] flex-1 truncate">{e.name}</span>
              <span className="text-[10.5px] font-mono text-dim truncate max-w-[45%]">
                {e.path ?? "—"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-3 rounded-panel border border-line bg-sf overflow-hidden">
        <div className="h-11 px-4 border-b border-line flex items-center justify-between">
          <h2 className="text-[12.5px] font-medium">Diagnosa</h2>
          <button
            onClick={onDiagnostics}
            className="text-[11px] text-mu hover:text-tx flex items-center gap-1.5 transition-colors"
          >
            {checking && <IconSpin size={10} className="spin" />}
            {checking ? "memeriksa" : "periksa"}
          </button>
        </div>
        <div className="px-4 py-3 space-y-1.5">
          {(doctor?.checks ?? []).map((c) => (
            <div key={c.name} className="flex items-center gap-2.5 text-[12px]">
              <span className={`h-1.5 w-1.5 rounded-full ${c.ok ? "bg-ok" : "bg-red"}`} />
              <span className="flex-1">{c.name}</span>
              <span className="text-[10.5px] font-mono text-dim">{c.detail}</span>
            </div>
          ))}
          {!doctor && (
            <p className="text-[11.5px] text-mu">
              Jalankan pemeriksaan untuk melihat status komponen.
            </p>
          )}
        </div>
      </section>

      <section className="mt-3 rounded-panel border border-line bg-sf p-4 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-medium">Restore semua optimize</div>
          <div className="text-[11.5px] text-mu mt-0.5">
            {isAndroid
              ? "Matikan mode fokus dan kembalikan pengaturan awal."
              : "Kembalikan registry, power plan, dan file yang diubah."}
          </div>
        </div>
        <button
          onClick={onRestore}
          className="h-9 px-3.5 rounded-ctl border border-line2 bg-sf2 text-[11.5px] font-semibold text-tx inline-flex items-center gap-1.5 hover:border-dim transition flex-none"
        >
          <IconRestore size={12} />
          Restore
        </button>
      </section>

      <p className="mt-4 text-[10.5px] font-mono text-dim text-center">
        ZLauncher {info?.version ?? "—"} · {info?.os ?? "—"} · MIT © Zdevlops
      </p>
    </div>
  );
}