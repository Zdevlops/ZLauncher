import type { AppInfo, DoctorReport, EmulatorInfo, Prefs } from "../lib/types";
import { isAndroid, isDesktop } from "../lib/api";
import Switch from "./Switch";
import { IconPulse, IconShield, IconSpin } from "./Icons";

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
  { key: "autostart", name: isAndroid ? "Mulai saat boot" : "Mulai dengan Windows", desc: isAndroid ? "Buka launcher saat perangkat menyala" : "Buka launcher saat login" },
  { key: "tray", name: isAndroid ? "Notifikasi ringkas" : "Minimize ke tray", desc: isAndroid ? "Sembunyikan notifikasi rutin" : "Jalan di background" },
  { key: "auto_emulator", name: "Scan otomatis", desc: isAndroid ? "Deteksi game baru yang terinstall" : "Deteksi emulator & game baru" },
  { key: "auto_restore", name: "Auto-restore", desc: isAndroid ? "Kembalikan mode fokus saat game ditutup" : "Kembalikan optimize saat game ditutup" },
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
    <div className="max-w-2xl mx-auto px-4 lg:px-8 py-7 lg:py-9 fade-up">
      <div className="text-[9.5px] font-mono tracking-[0.28em] text-red3">PREFERENCES</div>
      <h1 className="font-disp text-[30px] lg:text-[36px] font-bold uppercase leading-none tracking-wide mt-1.5">
        Settings
      </h1>

      <section className="mt-5 rounded-xl border border-line bg-sf overflow-hidden">
        <div className="px-4 py-2.5 border-b border-line text-[9.5px] font-mono tracking-[0.2em] text-mu bg-sf2/60">
          GENERAL
        </div>
        <div className="divide-y divide-line">
          {PREFS.map(({ key, name, desc }) => (
            <div key={key} className="flex items-center gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium">{name}</div>
                <div className="text-[10.5px] text-mu mt-0.5">{desc}</div>
              </div>
              <Switch on={!!prefs[key]} label={name} onChange={(v) => onPref(key, v)} />
            </div>
          ))}
        </div>
      </section>

      {isDesktop && (
        <section className="mt-3 rounded-xl border border-line bg-sf overflow-hidden">
          <div className="px-4 py-2.5 border-b border-line text-[9.5px] font-mono tracking-[0.2em] text-mu bg-sf2/60">
            PERFORMA
          </div>
          <div className="flex items-center gap-4 px-4 py-3 border-b border-line">
            <span className="h-7 w-7 rounded-md bg-red/10 border border-red/30 text-red grid place-items-center flex-none">
              <IconPulse size={13} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-medium">FPS overlay</div>
              <div className="text-[10.5px] text-mu mt-0.5">
                Chip FPS di atas game, dihitung dari hook DirectX.
              </div>
            </div>
            <Switch on={overlay} label="FPS overlay" onChange={onOverlay} />
          </div>
          <div className="flex items-center gap-4 px-4 py-3">
            <span className="h-7 w-7 rounded-md bg-red/10 border border-red/30 text-red grid place-items-center flex-none">
              <IconShield size={13} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-medium">
                Izin administrator
                <span
                  className={`ml-2 text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                    info?.admin
                      ? "border-ok/30 bg-ok/10 text-ok"
                      : "border-line bg-sf3 text-mu"
                  }`}
                >
                  {info?.admin ? "AKTIF" : "BELUM"}
                </span>
              </div>
              <div className="text-[10.5px] text-mu mt-0.5">
                Dibutuhkan untuk optimize registry, power plan, dan restore.
              </div>
            </div>
            {!info?.admin && (
              <button
                onClick={onElevate}
                className="h-8 px-3 rounded-md bg-red text-white text-[11.5px] font-semibold hover:brightness-110 transition flex-none"
              >
                Minta izin
              </button>
            )}
          </div>
        </section>
      )}

      <section className={isAndroid ? "hidden" : "mt-3 rounded-xl border border-line bg-sf overflow-hidden"}>
        <div className="px-4 py-2.5 border-b border-line text-[9.5px] font-mono tracking-[0.2em] text-mu bg-sf2/60">
          EMULATOR
        </div>
        <div className="p-4 space-y-2">
          {emulators.length === 0 && (
            <p className="text-[11.5px] text-mu">Belum ada emulator terdeteksi.</p>
          )}
          {emulators.map((e) => (
            <div key={e.name} className="flex items-center gap-2.5">
              <span className={`h-1.5 w-1.5 rounded-full ${e.found ? "bg-ok" : "bg-line2"}`} />
              <span className="text-[12px] flex-1">{e.name}</span>
              <span className="text-[9.5px] font-mono text-mu truncate max-w-[45%]">
                {e.path ?? "—"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-3 rounded-xl border border-line bg-sf overflow-hidden">
        <div className="px-4 py-2.5 border-b border-line flex items-center justify-between bg-sf2/60">
          <span className="text-[9.5px] font-mono tracking-[0.2em] text-mu">SISTEM</span>
          <button
            onClick={onDiagnostics}
            className="text-[10px] font-mono text-tx/80 hover:text-tx flex items-center gap-1.5"
          >
            {checking && <IconSpin size={10} className="spin" />}
            {checking ? "memeriksa…" : "periksa"}
          </button>
        </div>
        <div className="p-4 space-y-1.5">
          {(doctor?.checks ?? []).map((c) => (
            <div key={c.name} className="flex items-center gap-2.5 text-[11.5px]">
              <span className={`h-1.5 w-1.5 rounded-full ${c.ok ? "bg-ok" : "bg-red"}`} />
              <span className="flex-1">{c.name}</span>
              <span className="text-[9.5px] font-mono text-mu">{c.detail}</span>
            </div>
          ))}
          {!doctor && (
            <p className="text-[11.5px] text-mu">
              Jalankan pemeriksaan untuk melihat status komponen.
            </p>
          )}
        </div>
      </section>

      <section className="mt-3 rounded-xl border border-line bg-sf p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[12px] font-medium">Restore semua optimize</div>
            <div className="text-[10.5px] text-mu mt-0.5">
              {isAndroid
                ? "Matikan mode fokus dan kembalikan pengaturan awal."
                : "Kembalikan registry, power plan, dan file yang diubah."}
            </div>
          </div>
          <button
            onClick={onRestore}
            className="h-8 px-3 rounded-md border border-line bg-sf2 text-[11.5px] font-semibold hover:border-red/40 transition flex-none"
          >
            Restore
          </button>
        </div>
      </section>

      <p className="mt-4 text-[10px] font-mono text-mu text-center">
        ZLauncher {info?.version ?? "—"} · {info?.os ?? "—"} · MIT © Zdevlops
      </p>
    </div>
  );
}
