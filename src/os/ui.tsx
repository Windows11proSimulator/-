import type { CSSProperties, MouseEvent as RMouseEvent, ReactNode } from "react";
import { useOS } from "./store";
import type { MenuItem } from "./types";

export function Toggle({ on, onChange, disabled, label }: { on: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative w-10 h-5 rounded-full shrink-0 transition-colors ${on ? "bg-accent border border-accent" : "border border-fg2 bg-transparent hover:bg-hov"} ${disabled ? "opacity-40" : ""}`}>
      <span className={`absolute top-1/2 -translate-y-1/2 rounded-full transition-all ${on ? "left-[22px] w-3 h-3 bg-[var(--accent-fg)]" : "left-[4px] w-3 h-3 bg-fg2"}`} />
    </button>
  );
}

export function Slider({ value, onChange, min = 0, max = 100, step = 1, className = "" }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; className?: string }) {
  return <input type="range" className={`slider ${className}`} min={min} max={max} step={step} value={value} style={{ ["--v" as any]: `${((value - min) / (max - min)) * 100}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />;
}

export function showMenu(e: RMouseEvent | { clientX: number; clientY: number; preventDefault?: () => void; stopPropagation?: () => void }, items: MenuItem[]) {
  e.preventDefault?.(); e.stopPropagation?.();
  useOS.getState().openMenu(e.clientX, e.clientY, items);
}

export function Spinner({ size = 20 }: { size?: number }) { return <div className="spinner spinner-dark" style={{ width: size, height: size }} />; }

export function Empty({ icon, title, sub }: { icon?: ReactNode; title: string; sub?: string }) {
  return <div className="flex flex-col items-center justify-center gap-2 text-fg3 h-full py-10 text-center">{icon}<div className="text-sm text-fg2">{title}</div>{sub && <div className="text-xs">{sub}</div>}</div>;
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const pad = (n: number, l = 2) => String(n).padStart(l, "0");
export function timeAgo(t: number) {
  const s = Math.floor((Date.now() - t) / 1000);
  if (s < 60) return "Just now"; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; return `${Math.floor(s / 86400)} d ago`;
}
