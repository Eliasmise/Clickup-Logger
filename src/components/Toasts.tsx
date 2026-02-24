import clsx from 'clsx';

export type Toast = {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
};

interface ToastsProps {
  toasts: Toast[];
  onDismiss: (id: number) => void;
}

const styleByType: Record<Toast['type'], string> = {
  success: 'border-olive/40 bg-olive text-offwhite',
  error: 'border-terracotta/40 bg-terracotta text-offwhite',
  info: 'border-moss/40 bg-charcoal text-offwhite',
};

export default function Toasts({ toasts, onDismiss }: ToastsProps) {
  return (
    <div className="pointer-events-none fixed right-5 top-5 z-50 flex w-80 flex-col gap-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={clsx(
            'pointer-events-auto rounded-xl border px-4 py-3 text-sm shadow-soft transition-all',
            styleByType[toast.type],
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md px-2 text-xs font-semibold hover:bg-black/10"
            >
              Close
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
