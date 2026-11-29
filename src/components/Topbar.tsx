import { isAndroid } from "../lib/api";
import { IconMenu, IconRestore, IconSearch } from "./Icons";

interface TopbarProps {
  crumb: string;
  query: string;
  onQuery: (v: string) => void;
  onRestore: () => void;
  onMenu: () => void;
  admin: boolean;
}

export default function Topbar({ crumb, query, onQuery, onRestore, onMenu, admin }: TopbarProps) {
  return (
    <header className="h-14 flex-none border-b border-line flex items-center gap-3 px-4 lg:px-6">
      <button
        onClick={onMenu}
        className="lg:hidden h-9 w-9 grid place-items-center rounded-ctl border border-line text-mu hover:text-tx"
        aria-label="Buka menu"
      >
        <IconMenu size={16} />
      </button>

      <div className="text-[12px] text-mu truncate min-w-0 capitalize">{crumb}</div>
      <div className="flex-1" />

      <div className="relative hidden md:block">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dim">
          <IconSearch size={13} />
        </span>
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          className="h-8 w-44 rounded-ctl bg-sf2 border border-line pl-8 pr-3 text-[12px] placeholder:text-dim focus:border-line2 outline-none transition-colors"
          placeholder="Cari game"
          aria-label="Cari game"
        />
      </div>

      {!isAndroid && (
        <span
          className={`hidden sm:flex h-8 px-2.5 rounded-ctl border items-center gap-1.5 text-[11px] ${
            admin ? "border-ok/30 text-ok" : "border-line text-dim"
          }`}
          title={admin ? "Berjalan sebagai administrator" : "Berjalan sebagai user biasa"}
        >
          {admin ? "Admin" : "User"}
        </span>
      )}

      <button
        onClick={onRestore}
        className="h-8 px-3 rounded-ctl border border-line2 bg-sf2 text-tx/85 text-[11.5px] font-medium hover:border-dim hover:text-tx transition-colors flex items-center gap-1.5"
      >
        <IconRestore size={12} />
        Restore
      </button>
    </header>
  );
}
