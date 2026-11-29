import { useEffect, useState } from "react";
import { isAndroid } from "../lib/api";
import type { DetectedGame } from "../lib/types";
import Tile from "./Tile";
import { IconCheck, IconClose, IconPlus, IconSpin } from "./Icons";

interface AddGameModalProps {
  games: DetectedGame[];
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

export default function AddGameModal({ games, onAdd, onRemove, onClose }: AddGameModalProps) {
  const [scanning, setScanning] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setScanning(false), 600);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const found = games
    .filter((g) => g.installed)
    .filter((g) => !q || g.name.toLowerCase().includes(q) || (g.path ?? "").toLowerCase().includes(q));

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-lg rounded-xl bg-sf border border-line2 shadow-2xl overflow-hidden fade-up">
        <div className="px-5 pt-4 pb-3 border-b border-line flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-disp text-[20px] font-bold uppercase tracking-wide leading-none">
              Tambah Game
            </h2>
            <p className="text-[11.5px] text-mu mt-1.5">
              Hanya game yang <span className="text-tx">terdeteksi terinstall</span> di{" "}
              {isAndroid ? "perangkat ini" : "PC ini"}.
            </p>
          </div>
          <button
            onClick={onClose}
            className="h-8 w-8 grid place-items-center rounded-md text-mu hover:text-tx hover:bg-sf2 flex-none"
            aria-label="Tutup"
          >
            <IconClose size={14} />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-line flex items-center gap-3 bg-sf2/50">
          <span className="h-6 w-6 rounded-md bg-red/10 border border-red/30 grid place-items-center text-red flex-none">
            {scanning ? <IconSpin size={12} className="spin" /> : <IconCheck size={11} />}
          </span>
          <span className="text-[11px] flex-1 min-w-0 truncate">
            {scanning
              ? isAndroid
                ? "Scanning aplikasi terinstall"
                : "Scanning Steam · Epic · Emulator · Registry"
              : `${found.length} game ditemukan`}
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari…"
            aria-label="Cari game"
            className="h-7 w-28 rounded-md bg-bg border border-line px-2 text-[11px] placeholder:text-mu/70 focus:border-red/50 outline-none"
          />
        </div>

        <div className="p-2 max-h-[46vh] overflow-y-auto">
          {found.length === 0 && !scanning && (
            <p className="px-3 py-8 text-center text-[11.5px] text-mu leading-relaxed">
              Tidak ada game yang terdeteksi. Pastikan game sudah terinstall, lalu buka ulang
              dialog ini.
            </p>
          )}
          {found.map((g) => (
            <div key={g.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-sf2/70">
              <Tile letter={g.letter} color={g.color} size={32} radius={8} icon={g.icon} />
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-medium truncate">{g.name}</div>
                <div className="text-[9.5px] text-mu font-mono truncate">
                  {g.path ?? g.platform}
                </div>
              </div>
              {g.added ? (
                <button
                  onClick={() => onRemove(g.id)}
                  className="h-7 px-2.5 rounded-md border border-line text-[10.5px] text-mu hover:text-tx hover:border-line2 transition flex items-center gap-1 flex-none"
                  title="Hapus dari library"
                >
                  <IconCheck size={10} />
                  Ada
                </button>
              ) : (
                <button
                  onClick={() => onAdd(g.id)}
                  className="h-7 px-2.5 rounded-md bg-red text-white text-[10.5px] font-semibold flex items-center gap-1 hover:brightness-110 flex-none"
                >
                  <IconPlus size={11} />
                  Tambah
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-line flex items-center justify-between bg-sf2/50">
          <span className="text-[9.5px] font-mono text-mu">
            read-only · tidak mengubah file game
          </span>
          <button
            onClick={onClose}
            className="h-8 px-3.5 rounded-md bg-sf3 border border-line2 text-[11.5px] font-semibold hover:border-red/40 transition"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
