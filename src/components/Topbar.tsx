import { IconMenu, IconRestore, IconSearch } from "./Icons";

interface TopbarProps {
  crumb: string;
  query: string;
  onQuery: (v: string) => void;
  onRestore: () => void;
  onMenu: () => void;
}

export default function Topbar({ crumb, query, onQuery, onRestore, onMenu }: TopbarProps) {
  return (
    <header className="h-14 flex-none border-b border-line flex items-center gap-3 px-4 lg:px-7 bg-bg/85 backdrop-blur-md">
      <button
        onClick={onMenu}
        className="lg:hidden h-9 w-9 grid place-items-center rounded-lg border border-line text-mu hover:text-tx"
        aria-label="Buka menu"
      >
        <IconMenu size={17} />
      </button>
      <div className="text-[11.5px] font-mono text-mu flex items-center gap-2 min-w-0">
        <span className="hidden sm:inline text-mu/60">zlauncher</span>
        <span className="hidden sm:inline text-line2">/</span>
        <span className="text-tx truncate">{crumb}</span>
      </div>
      <div className="flex-1" />
      <div className="relative hidden md:block">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-mu">
          <IconSearch size={14} />
        </span>
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          className="h-9 w-52 rounded-lg bg-sf2 border border-line pl-9 pr-3 text-[12.5px] placeholder:text-mu/70 focus:border-red/60 outline-none transition"
          placeholder="Cari game…"
          aria-label="Cari game"
        />
      </div>
      <button
        onClick={onRestore}
        className="h-9 px-3 rounded-lg border border-line text-mu text-[12px] font-medium hover:text-tx hover:border-line2 transition hidden sm:flex items-center gap-1.5"
      >
        <IconRestore size={13} />
        Restore
      </button>
      <div className="h-9 w-9 rounded-lg bg-sf2 border border-line grid place-items-center text-[11px] font-semibold text-mu font-mono">
        ZL
      </div>
    </header>
  );
}
