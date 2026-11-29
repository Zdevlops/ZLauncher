interface SwitchProps {
  on: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}

export default function Switch({ on, onChange, label, disabled = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      data-on={on}
      onClick={() => onChange(!on)}
      className={`sw ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}
    />
  );
}
