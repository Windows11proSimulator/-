import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, X, Pencil } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useOS } from "../os/store";
import { APPS } from "../os/registry";
import { AppIcon } from "../os/icons";
import { useWallpaperCss } from "../os/hooks";
import { showMenu } from "../os/ui";
import { WinPreview } from "./WinPreview";

function DeskCard({ id, name, idx }: { id: string; name: string; idx: number }) {
  const cur = useOS((s) => s.currentDesktop === id); const count = useOS((s) => s.desktops.length); const wins = useOS(useShallow((s) => Object.values(s.windows).filter((w) => w.desktop === id).map((w) => w.id)));
  const wp = useWallpaperCss("desktop"); const st = useOS.getState; const [editing, setEditing] = useState(false); const [v, setV] = useState(name);
  const commit = () => { st().renameDesktop(id, v); setEditing(false); };
  return (
    <div className="group relative" style={{ width: 168 }}>
      <button onClick={() => st().switchDesktop(id)} className={`block w-full rounded-lg overflow-hidden transition-all ${cur ? "ring-2 ring-accent" : "ring-1 ring-white/20 hover:ring-white/50"}`} style={{ height: 94, background: wp }} aria-label={`Switch to ${name}`}>
        <div className="relative w-full h-full bg-black/10">
          {wins.slice(0, 6).map((wid, i) => <div key={wid} className="absolute rounded-[2px] bg-white/80 border border-black/20" style={{ left: 10 + i * 12, top: 10 + i * 8, width: 70, height: 46 }} />)}
        </div></button>
      <div className="flex items-center justify-center gap-1 mt-1.5 text-white text-[13px]">
        {editing ? <input autoFocus value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditing(false); }} className="bg-black/50 border border-white/40 rounded px-1.5 h-6 w-28 text-center outline-none" /> :
          <><span className="truncate max-w-[110px]" onDoubleClick={() => { setV(name); setEditing(true); }}>{name}</span><button aria-label="Rename desktop" className="opacity-0 group-hover:opacity-80 hover:!opacity-100" onClick={() => { setV(name); setEditing(true); }}><Pencil size={12} /></button></>}</div>
      {count > 1 && <button aria-label={`Remove ${name}`} onClick={() => st().removeDesktop(id)} className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-black/70 text-white items-center justify-center hidden group-hover:flex hover:bg-[#c42b1c]"><X size={12} /></button>}
      <span className="sr-only">{idx}</span>
    </div>
  );
}

export function TaskView() {
  const st = useOS.getState; const desktops = useOS((s) => s.desktops); const cur = useOS((s) => s.currentDesktop);
  const ids = useOS(useShallow((s) => Object.values(s.windows).filter((w) => w.desktop === s.currentDesktop).sort((a, b) => b.z - a.z).map((w) => w.id)));
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") st().setPanel(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []); // eslint-disable-line
  const n = ids.length; const cw = n <= 2 ? 380 : n <= 4 ? 320 : n <= 6 ? 270 : 220; const ch = Math.round(cw * 0.64);
  return (
    <motion.div className="fixed inset-x-0 top-0 bottom-12 flex flex-col" style={{ zIndex: 9500, background: "rgba(0,0,0,.45)", backdropFilter: "blur(30px) saturate(1.3)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
      data-panel onClick={() => st().setPanel(null)}>
      <div className="flex-1 min-h-0 overflow-y-auto scroll p-8 flex flex-wrap content-center justify-center gap-6">
        {n === 0 && <div className="text-white/80 text-lg">No open windows on this desktop</div>}
        {ids.map((id) => <TVCard key={id} id={id} cw={cw} ch={ch} />)}
      </div>
      <div className="shrink-0 pb-6 pt-3 flex items-start justify-center gap-4 flex-wrap px-4" onClick={(e) => e.stopPropagation()} style={{ background: "linear-gradient(transparent, rgba(0,0,0,.35))" }}>
        {desktops.map((d, i) => <DeskCard key={d.id + d.name} id={d.id} name={d.name} idx={i} />)}
        <button onClick={() => st().addDesktop()} className="rounded-lg border border-dashed border-white/50 text-white/90 flex flex-col items-center justify-center gap-1 hover:bg-white/15" style={{ width: 168, height: 94 }}><Plus size={22} /><span className="text-xs">New desktop</span></button>
      </div>
      <span className="sr-only">{cur}</span>
    </motion.div>
  );
}

function TVCard({ id, cw, ch }: { id: string; cw: number; ch: number }) {
  const win = useOS((s) => s.windows[id]); const st = useOS.getState; const desktops = useOS((s) => s.desktops);
  if (!win) return null;
  return (
    <div className="group rounded-lg p-2 hover:bg-white/15 transition-colors cursor-default" onClick={(e) => { e.stopPropagation(); st().focusWin(id); st().setPanel(null); }}
      onContextMenu={(e) => showMenu(e, [{ label: "Close", icon: <X size={14} />, onClick: () => st().closeWin(id) }, { sep: true }, ...desktops.filter((d) => d.id !== win.desktop).map((d) => ({ label: `Move to ${d.name}`, onClick: () => st().moveToDesktop(id, d.id) }))])}>
      <div className="flex items-center gap-2 text-white text-[13px] mb-2" style={{ width: cw }}><AppIcon id={win.appId} size={18} /><span className="truncate flex-1">{win.title}</span>
        <button aria-label="Close window" className="w-6 h-6 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-[#c42b1c]" onClick={(e) => { e.stopPropagation(); st().closeWin(id); }}><X size={14} /></button></div>
      <div className="rounded-md overflow-hidden shadow-2xl border border-white/20" style={{ width: cw, height: ch, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,.25)" }}><WinPreview id={id} width={cw} height={ch} /></div>
      <span className="sr-only">{APPS[win.appId]?.name}</span>
    </div>
  );
}
