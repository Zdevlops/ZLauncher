import { IconMenu, IconRestore, IconSearch, IconShield } from "./Icons";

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
    <header className="h-14 flex-none border-b border-line flex items-center gap-3 px-4 lg:px-6 bg-bg/90">
      <button
        onClick={onMenu}
        className="lg:hidden h-9 w-9 grid place-items-center rounded-lg border border-line text-mu hover:text-tx"
        aria-label="Buka menu"
      >
        <IconMenu size={16} />
      </button>
      <div className="text-[11px] font-mono text-mu flex items-center gap-2 min-w-0">
        <span className="hidden sm:inline text-mu/60">zlauncher</span>
        <span className="hidden sm:inline text-line2">/</span>
        <span className="text-tx truncate">{crumb}</span>
      </div>
      <div className="flex-1" />
      <div className="relative hidden md:block">
        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mu">
          <IconSearch size={13} />
        </span>
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          className="h-8 w-48 rounded-lg bg-sf2 border border-line pl-8 pr-3 text-[12px] placeholder:text-mu/70 focus:border-red/60 outline-none transition-colors"
          placeholder="Cari game…"
          aria-label="Cari game"
        />
      </div>
      <span
        className={`hidden sm:flex h-8 px-2.5 rounded-lg border items-center gap-1.5 text-[10px] font-mono ${
          admin ? "border-ok/30 bg-ok/10 text-ok" : "border-line text-mu"
        }`}
        title={admin ? "Berjalan sebagai administrator" : "Berjalan sebagai user biasa"}
      >
        <IconShield size={11} />
        {admin ? "ADMIN" : "USER"}
      </span>
      <button
        onClick={onRestore}
        className="h-8 px-3 rounded-lg border border-line text-mu text-[11.5px] font-medium hover:text-tx hover:border-line2 transition-colors flex items-center gap-1.5"
      >
        <IconRestore size={12} />
        Restore
      </button>
    </header>
  );
}
