import { useEffect } from "react";

interface ToastProps {
  message: string;
  onDone: () => void;
}

export default function Toast({ message, onDone }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [message, onDone]);

  return (
    <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-[95] fade-up">
      <div className="px-4 py-2.5 rounded-lg bg-sf3 border border-line2 text-[12.5px] shadow-2xl flex items-center gap-2 max-w-[90vw]">
        <span className="h-1.5 w-1.5 rounded-full bg-red flex-none" />
        <span className="truncate">{message}</span>
      </div>
    </div>
  );
}
