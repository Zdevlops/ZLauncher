import { IconCheck, IconSpin } from "./Icons";

interface ToggleProps {
  on: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  busy?: boolean;
}

export default function Toggle({ on, onChange, label, disabled = false, busy = false }: ToggleProps) {
  const off = disabled || busy;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-busy={busy}
      disabled={off}
      onClick={() => onChange(!on)}
      className={`h-8 min-w-[92px] px-3 rounded-ctl border text-[11.5px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
        on
          ? "border-red/40 bg-red/10 text-red3 hover:bg-red/15"
          : "border-line2 bg-sf2 text-tx hover:border-dim hover:bg-sf3"
      } ${off ? "opacity-45 cursor-not-allowed" : ""}`}
    >
      {busy ? (
        <>
          <IconSpin size={11} className="spin" />
          Menyimpan
        </>
      ) : on ? (
        <>
          <IconCheck size={11} />
          Matikan
        </>
      ) : (
        "Aktifkan"
      )}
    </button>
  );
}