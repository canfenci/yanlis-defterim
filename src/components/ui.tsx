import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { IconX, IconCheck, IconSparkle } from "./icons";

/* ---------------- Toast ---------------- */

export interface ToastItem {
  id: number;
  msg: string;
  tone: "ink" | "leaf" | "pen";
  action?: { label: string; onClick: () => void };
}

type PushToast = (
  msg: string,
  opts?: { tone?: ToastItem["tone"]; action?: ToastItem["action"] }
) => void;

const ToastCtx = createContext<PushToast>(() => {});
export const useToast = () => useContext(ToastCtx);

let toastId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
    const t = timers.current.get(id);
    if (t) clearTimeout(t);
    timers.current.delete(id);
  }, []);

  const push = useCallback<PushToast>(
    (msg, opts) => {
      const id = ++toastId;
      setItems((prev) => [...prev.slice(-2), { id, msg, tone: opts?.tone ?? "ink", action: opts?.action }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), 4200)
      );
    },
    [dismiss]
  );

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[90] flex flex-col items-center gap-2 w-[min(92vw,420px)] pointer-events-none">
        {items.map((t) => (
          <div
            key={t.id}
            className={`anim-pop pointer-events-auto w-full flex items-center gap-3 rounded-xl px-4 py-3 shadow-xl border text-sm font-medium ${
              t.tone === "leaf"
                ? "bg-leaf text-white border-leaf-deep/40"
                : t.tone === "pen"
                  ? "bg-pen text-white border-pen-deep/40"
                  : "bg-ink text-paper border-ink/40"
            }`}
            role="status"
          >
            <span className="shrink-0">
              {t.tone === "leaf" ? (
                <IconCheck className="w-4.5 h-4.5" />
              ) : t.tone === "pen" ? (
                <IconX className="w-4.5 h-4.5" />
              ) : (
                <IconSparkle className="w-4.5 h-4.5" />
              )}
            </span>
            <span className="flex-1">{t.msg}</span>
            {t.action && (
              <button
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="shrink-0 font-mono text-[12px] uppercase tracking-wider px-2.5 py-1 rounded-lg bg-hl text-ink btn-press font-semibold"
              >
                {t.action.label}
              </button>
            )}
            <button
              onClick={() => dismiss(t.id)}
              className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Bildirimi kapat"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute inset-0 bg-ink/45 anim-fade" onClick={onClose} />
      <div
        className={`anim-sheet relative w-full ${wide ? "max-w-2xl" : "max-w-lg"} max-h-[92vh] overflow-y-auto bg-card border border-ink/10 rounded-t-2xl sm:rounded-2xl shadow-2xl`}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------------- Lightbox ---------------- */

export function Lightbox({
  src,
  caption,
  onClose,
}: {
  src: string | null;
  caption?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [src, onClose]);

  if (!src) return null;
  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 anim-fade" onClick={onClose}>
      <div className="absolute inset-0 bg-ink/85" />
      <figure className="relative anim-pop max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
        <img
          src={src}
          alt={caption ?? "Soru fotoğrafı"}
          className="w-full max-h-[80vh] object-contain rounded-xl border-4 border-card shadow-2xl bg-card"
        />
        <figcaption className="mt-3 text-center text-paper/80 text-sm font-mono">
          {caption || "Soru fotoğrafı"} — kapatmak için dışarı tıkla
        </figcaption>
        <button
          onClick={onClose}
          className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-pen text-white flex items-center justify-center shadow-lg btn-press"
          aria-label="Kapat"
        >
          <IconX className="w-4.5 h-4.5" />
        </button>
      </figure>
    </div>
  );
}

/* ---------------- Progress ring ---------------- */

export function Ring({
  value,
  size = 148,
  stroke = 13,
  color = "var(--color-leaf)",
  track = "rgba(27,42,56,0.1)",
  children,
}: {
  value: number; // 0..1
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: React.ReactNode;
}) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setDisplay(Math.max(0, Math.min(1, value))), 80);
    return () => clearTimeout(t);
  }, [value]);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - display)}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/* ---------------- Count up ---------------- */

export function useCountUp(target: number, duration = 800): number {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);
  useEffect(() => {
    const from = fromRef.current;
    const start = performance.now();
    let raf: number;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(from + (target - from) * eased);
      setValue(v);
      if (p < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ---------------- Scroll reveal ---------------- */

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: shown ? 1 : 0,
        transform: shown ? "none" : "translateY(18px)",
        transition: `opacity .6s cubic-bezier(.22,1,.36,1) ${delay}ms, transform .6s cubic-bezier(.22,1,.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}
