import { useEffect, useState } from "react";
import { isAndroid } from "../lib/api";
import type { DetectedGame } from "../lib/types";
import Tile from "./Tile";
import { IconCheck, IconClose, IconPlus, IconSpin } from "./Icons";

interface AddGameModalProps {
  games: DetectedGame[];
  onAdd: (id: string) => void;
  onClose: () => void;
}

export default function AddGameModal({ games, onAdd, onClose }: AddGameModalProps) {
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setScanning(false), 700);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const found = games.filter((g) => g.installed);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-2xl bg-sf border border-line2 shadow-[0_40px_120px_-20px_rgba(var(--acc-rgb),.35)] overflow-hidden fade-up">
        <div className="px-5 pt-5 pb-4 border-b border-line flex items-start justify-between">
          <div>
            <h2 className="font-disp text-[22px] font-bold uppercase tracking-wide leading-none">
              Tambah Game
            </h2>
            <p className="text-[12px] text-mu mt-1.5">
              Hanya game yang <b className="text-tx">terdeteksi terinstall</b> di PC ini.
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 grid place-items-center rounded-lg text-mu hover:text-tx hover:bg-sf2"
            aria-label="Tutup"
          >
            <IconClose size={15} />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-line flex items-center gap-3 bg-sf2/40">
          <div className="h-7 w-7 rounded-md bg-red/10 border border-red/30 grid place-items-center flex-none text-red">
            {scanning ? (
              <span className="spin">
                <IconSpin size={13} />
              </span>
            ) : (
              <IconCheck size={12} />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-medium">
              {scanning
                ? isAndroid
                  ? "Scanning aplikasi terinstal di perangkat"
                  : "Scanning Steam · Epic · Emulator · Registry"
                : `Scan selesai · ${found.length} game ditemukan`}
            </div>
            <div className="h-1 rounded-full bg-line mt-1.5 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red2 to-red rounded-full transition-all duration-700"
                style={{ width: scanning ? "35%" : "100%" }}
              />
            </div>
          </div>
          <span className="text-[10px] font-mono text-mu flex-none">
            {isAndroid ? "PackageManager" : "4 sources"}
          </span>
        </div>

        <div className="p-3 max-h-[46vh] overflow-y-auto space-y-1">
          {found.length === 0 && !scanning && (
            <p className="px-3 py-8 text-center text-[12px] text-mu leading-relaxed">
              Tidak ada game yang terdeteksi. Pastikan game sudah terinstall, lalu tekan
              <b className="text-tx"> Scan ulang</b>.
            </p>
          )}
          {found.map((g) => (
            <div
              key={g.id}
              className="flex items-center gap-3 p-2 rounded-xl hover:bg-sf2/70"
            >
              <Tile letter={g.letter} color={g.color} size={34} icon={g.icon} />
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-medium truncate">{g.name}</div>
                <div className="text-[10px] text-mu font-mono truncate">
                  {g.path ?? g.platform}
                </div>
              </div>
              {g.added ? (
                <span className="text-[10.5px] font-medium text-ok flex items-center gap-1 flex-none">
                  <IconCheck size={11} />
                  Ada
                </span>
              ) : (
                <button
                  onClick={() => onAdd(g.id)}
                  className="h-8 px-3 rounded-md bg-red text-white text-[11.5px] font-semibold flex items-center gap-1 hover:brightness-110 flex-none"
                >
                  <IconPlus size={12} />
                  Tambah
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-line flex items-center justify-between bg-sf2/40">
          <span className="text-[10.5px] font-mono text-mu">
            read-only · tidak mengubah file game
          </span>
          <button
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-sf3 border border-line2 text-[12.5px] font-semibold hover:border-red/50 transition"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
