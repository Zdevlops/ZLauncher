interface ConfirmDialogProps {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/85" onClick={onCancel} />
      <div className="relative w-full max-w-sm rounded-2xl bg-sf border border-line2 p-5 fade-up">
        <h3 className="font-disp text-[19px] font-bold uppercase tracking-wide">{title}</h3>
        <p className="text-[12.5px] text-mu mt-2 leading-relaxed">{body}</p>
        <div className="mt-5 flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 h-10 rounded-lg border border-line2 text-[13px] font-medium text-mu hover:text-tx"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 h-10 rounded-lg bg-red text-white text-[13px] font-semibold hover:brightness-110"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
