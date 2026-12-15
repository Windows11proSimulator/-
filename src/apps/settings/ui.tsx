import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { Toggle } from "../../os/ui";

export const NavCtx = createContext<(p: string) => void>(() => {});
export const useNav = () => useContext(NavCtx);

export const Group = ({ title, children, note }: { title?: string; children: ReactNode; note?: ReactNode }) => (
  <div className="mb-5">{title && <div className="text-sm font-semibold mb-2 mt-1">{title}</div>}<div className="flex flex-col gap-[3px]">{children}</div>{note && <div className="text-xs text-fg2 mt-2 px-1">{note}</div>}</div>
);
export function Row({ icon, title, desc, children, onClick, chev, stack }: { icon?: ReactNode; title: ReactNode; desc?: ReactNode; children?: ReactNode; onClick?: () => void; chev?: boolean; stack?: boolean }) {
  return (
    <div onClick={onClick} className={`flex ${stack ? "flex-col items-stretch" : "items-center"} gap-4 min-h-[56px] px-4 py-3 rounded-[5px] border border-stroke bg-card ${onClick ? "hover:bg-hov cursor-default active:bg-prs" : ""}`}>
      <div className="flex items-center gap-4 flex-1 min-w-0">{icon && <span className="w-5 flex items-center justify-center shrink-0 text-fg">{icon}</span>}
        <div className="min-w-0 flex-1"><div className="text-[14px]">{title}</div>{desc && <div className="text-xs text-fg2 mt-0.5">{desc}</div>}</div></div>
      {children && <div className={`flex items-center gap-2 shrink-0 ${stack ? "!w-full" : ""}`}>{children}</div>}{chev && <ChevronRight size={16} className="text-fg2 shrink-0" />}
    </div>
  );
}
export const Sel = ({ value, onChange, options, w }: { value: string; onChange: (v: string) => void; options: (string | [string, string])[]; w?: number }) => (
  <select className="input !w-auto" style={{ minWidth: w || 170 }} value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}</select>
);
export const Tog = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) => <div className="flex items-center gap-3"><span className="text-xs text-fg2 w-6 text-right">{on ? "On" : "Off"}</span><Toggle on={on} onChange={onChange} label={label} /></div>;
export const Bar = ({ pct, color }: { pct: number; color?: string }) => <div className="h-2 rounded-full bg-[color-mix(in_srgb,var(--text)_14%,transparent)] overflow-hidden w-full"><div className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, background: color || "var(--accent)" }} /></div>;
export const Note = ({ children }: { children: ReactNode }) => <div className="text-xs text-fg2 border-l-2 border-accent pl-3 py-1 mb-4">{children}</div>;
