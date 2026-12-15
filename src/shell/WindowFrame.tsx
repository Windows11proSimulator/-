import { Component, memo, Suspense, useRef, useState, useEffect } from "react";
import type { ReactNode, PointerEvent as RPE } from "react";
import { motion } from "framer-motion";
import { Minus, Square, X, Copy } from "lucide-react";
import { useOS, useIsMobile, useViewport } from "../os/store";
import { APPS } from "../os/registry";
import { AppIcon } from "../os/icons";
import { LAYOUTS, TASKBAR_H, edgeSnap, workArea, zoneRect } from "../os/snap";
import { useSettings } from "../os/settings";

class Boundary extends Component<{ children: ReactNode; onClose: () => void }, { err: any }> {
  state = { err: null as any };
  static getDerivedStateFromError(err: any) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="text-lg font-semibold">This app has stopped working</div>
        <div className="text-sm text-fg2 max-w-sm break-words">{String(this.state.err?.message || this.state.err)}</div>
        <button className="btn btn-accent" onClick={this.props.onClose}>Close the app</button>
      </div>
    );
  }
}

function SnapFlyout({ id, close }: { id: string; close: () => void }) {
  const snapTo = useOS((s) => s.snapTo); const [hover, setHover] = useState("");
  return (
    <div className="absolute top-8 right-0 z-50 acrylic pop rounded-lg p-2 grid grid-cols-3 gap-2" style={{ width: 224 }} onPointerDown={(e) => e.stopPropagation()}>
      {LAYOUTS.map((l) => (
        <div key={l.id} className="relative rounded-[4px] bg-[color-mix(in_srgb,var(--text)_8%,transparent)]" style={{ height: 44 }}>
          {l.zones.map((z, i) => (
            <button key={i} aria-label={`Snap ${l.id} ${i + 1}`} onMouseEnter={() => setHover(l.id + i)} onMouseLeave={() => setHover("")}
              onClick={(e) => { e.stopPropagation(); snapTo(id, zoneRect(z), `${l.id}:${i}`); close(); }}
              className="absolute rounded-[3px] border transition-colors"
              style={{ left: `calc(${z[0] * 100}% + 2px)`, top: `calc(${z[1] * 100}% + 2px)`, width: `calc(${z[2] * 100}% - 4px)`, height: `calc(${z[3] * 100}% - 4px)`, background: hover === l.id + i ? "var(--accent)" : "var(--solid)", borderColor: "var(--stroke2)" }} />
          ))}
        </div>
      ))}
    </div>
  );
}

const HANDLES: [string, string, React.CSSProperties][] = [
  ["n", "ns-resize", { top: -3, left: 8, right: 8, height: 6 }], ["s", "ns-resize", { bottom: -3, left: 8, right: 8, height: 6 }],
  ["w", "ew-resize", { left: -3, top: 8, bottom: 8, width: 6 }], ["e", "ew-resize", { right: -3, top: 8, bottom: 8, width: 6 }],
  ["nw", "nwse-resize", { top: -4, left: -4, width: 12, height: 12 }], ["ne", "nesw-resize", { top: -4, right: -4, width: 12, height: 12 }],
  ["sw", "nesw-resize", { bottom: -4, left: -4, width: 12, height: 12 }], ["se", "nwse-resize", { bottom: -4, right: -4, width: 12, height: 12 }],
];

export const WindowFrame = memo(function WindowFrame({ id }: { id: string }) {
  const w = useOS((s) => s.windows[id]); const last = useRef(w); if (w) last.current = w; const win = w ?? last.current;
  const active = useOS((s) => s.activeId === id); const cur = useOS((s) => s.currentDesktop);
  const mobile = useIsMobile(); const vp = useViewport(); const snapLayouts = useSettings((s) => s.snapLayouts);
  const def = APPS[win.appId]; const ref = useRef<HTMLDivElement>(null); const snapRef = useRef<ReturnType<typeof edgeSnap>>(null);
  const [flyout, setFlyout] = useState(false); const timer = useRef<any>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const st = useOS.getState;
  const full = win.max || mobile; const r = full ? 0 : 8;
  const rect = full ? { x: 0, y: 0, w: vp.w, h: vp.h - TASKBAR_H } : win;
  const App = def.component;

  const startDrag = (e: RPE) => {
    if (e.button !== 0 || mobile || (e.target as HTMLElement).closest("[data-nodrag]")) return;
    const el = ref.current!; const sx = e.clientX, sy = e.clientY; let started = false; let cr = { x: win.x, y: win.y, w: win.w, h: win.h }; let ox = 0, oy = 0; let lastKey = "";
    const move = (ev: PointerEvent) => {
      if (!started) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; started = true; el.classList.add("no-anim");
        const w0 = st().windows[id];
        if (w0.max || w0.snap) { cr = st().unsnap(id, ev.clientX); el.style.left = cr.x + "px"; el.style.top = cr.y + "px"; el.style.width = cr.w + "px"; el.style.height = cr.h + "px"; }
        else cr = { x: w0.x, y: w0.y, w: w0.w, h: w0.h };
        ox = ev.clientX - cr.x; oy = ev.clientY - cr.y;
      }
      const wa = workArea(); const nx = ev.clientX - ox; const ny = Math.max(0, Math.min(ev.clientY - oy, wa.h - 32));
      cr = { ...cr, x: nx, y: ny }; el.style.left = nx + "px"; el.style.top = ny + "px";
      const sn = def.noMax ? null : edgeSnap(ev.clientX, ev.clientY); snapRef.current = sn;
      const key = sn?.key || ""; if (key !== lastKey) { lastKey = key; st().setSnapPreview(sn?.rect ?? null); }
    };
    const up = () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      el.classList.remove("no-anim"); if (!started) return; st().setSnapPreview(null);
      const sn = snapRef.current; snapRef.current = null;
      const apply = (r: { x: number; y: number; w: number; h: number }) => { el.style.left = r.x + "px"; el.style.top = r.y + "px"; el.style.width = r.w + "px"; el.style.height = r.h + "px"; };
      if (sn) { if (sn.max) { st().setRect(id, cr); st().toggleMax(id); const wa = workArea(); apply({ x: 0, y: 0, w: wa.w, h: wa.h }); } else { st().snapTo(id, sn.rect, sn.key); apply(sn.rect); } } else { st().setRect(id, cr); apply(cr); }
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
  };

  const startResize = (dir: string) => (e: RPE) => {
    if (e.button !== 0) return; e.stopPropagation(); e.preventDefault();
    const el = ref.current!; const sx = e.clientX, sy = e.clientY; const o = full ? rect : { x: win.x, y: win.y, w: win.w, h: win.h }; let cr = { ...o };
    const minW = def.minW ?? 260, minH = def.minH ?? 160; el.classList.add("no-anim");
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy; let { x, y, w: ww, h: hh } = o;
      if (dir.includes("e")) ww = Math.max(minW, o.w + dx);
      if (dir.includes("s")) hh = Math.max(minH, o.h + dy);
      if (dir.includes("w")) { ww = Math.max(minW, o.w - dx); x = o.x + (o.w - ww); }
      if (dir.includes("n")) { hh = Math.max(minH, o.h - dy); y = o.y + (o.h - hh); if (y < 0) { hh += y; y = 0; } }
      cr = { x, y, w: ww, h: hh }; el.style.left = x + "px"; el.style.top = y + "px"; el.style.width = ww + "px"; el.style.height = hh + "px";
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); el.classList.remove("no-anim"); st().setRect(id, cr); el.style.left = cr.x + "px"; el.style.top = cr.y + "px"; el.style.width = cr.w + "px"; el.style.height = cr.h + "px"; };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
  };

  const openFlyout = () => { if (!snapLayouts || mobile || def.noMax) return; clearTimeout(timer.current); timer.current = setTimeout(() => setFlyout(true), 450); };
  const closeFlyout = () => { clearTimeout(timer.current); timer.current = setTimeout(() => setFlyout(false), 180); };
  const Cap = ({ children, onClick, danger, label }: { children: ReactNode; onClick: () => void; danger?: boolean; label: string }) => (
    <button data-nodrag aria-label={label} onClick={(e) => { e.stopPropagation(); onClick(); }} onDoubleClick={(e) => e.stopPropagation()}
      className={`w-[46px] h-8 flex items-center justify-center transition-colors ${danger ? "hover:bg-[#c42b1c] hover:text-white" : "hover:bg-hov"}`} style={danger && !full ? { borderTopRightRadius: r } : undefined}>{children}</button>
  );

  return (
    <motion.div ref={ref} data-winid={id} className="win-anim"
      initial={{ opacity: 0, scale: 0.93 }} animate={win.min ? { opacity: 0, scale: 0.7, y: 260 } : { opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
      transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
      style={{ position: "absolute", left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: win.z, display: win.desktop === cur ? "block" : "none", pointerEvents: win.min ? "none" : "auto", transformOrigin: "50% 100%", visibility: win.min ? "hidden" : "visible" }}
      onPointerDownCapture={() => { if (st().activeId !== id) st().focusWin(id); }}>
      <style>{`.win-anim{transition:left .2s cubic-bezier(.2,.8,.2,1),top .2s cubic-bezier(.2,.8,.2,1),width .2s cubic-bezier(.2,.8,.2,1),height .2s cubic-bezier(.2,.8,.2,1)}.win-anim.no-anim{transition:none!important}`}</style>
      <div data-wininner className="relative w-full h-full flex flex-col bg-mica text-fg" style={{ borderRadius: r, boxShadow: full ? "none" : active ? "var(--shadow-win)" : "var(--shadow-win-inactive)" }}>
        <div className="h-8 shrink-0 flex items-center relative z-20 select-none" style={{ borderRadius: `${r}px ${r}px 0 0`, touchAction: "none", opacity: active ? 1 : 0.7 }}
          onPointerDown={startDrag} onDoubleClick={() => !mobile && !def.noMax && st().toggleMax(id)}>
          <div className="pl-2.5 pr-2 flex items-center shrink-0 pointer-events-none"><AppIcon id={win.appId} size={16} /></div>
          {def.ownTitle ? <div id={`tb-${id}`} className="flex-1 min-w-0 h-full flex items-end overflow-hidden" /> : <div className="flex-1 min-w-0 text-xs truncate pointer-events-none">{win.title}</div>}
          <div className="flex shrink-0 h-full">
            <Cap label="Minimize" onClick={() => st().minimizeWin(id)}><Minus size={15} strokeWidth={1.5} /></Cap>
            {!def.noMax && !mobile && (
              <div className="relative h-full" onMouseEnter={openFlyout} onMouseLeave={closeFlyout}>
                <Cap label={win.max ? "Restore" : "Maximize"} onClick={() => { setFlyout(false); st().toggleMax(id); }}>{win.max ? <Copy size={12} strokeWidth={1.5} className="scale-x-[-1]" /> : <Square size={12} strokeWidth={1.5} />}</Cap>
                {flyout && <div onMouseEnter={() => clearTimeout(timer.current)}><SnapFlyout id={id} close={() => setFlyout(false)} /></div>}
              </div>)}
            <Cap label="Close" danger onClick={() => st().closeWin(id)}><X size={16} strokeWidth={1.5} /></Cap>
          </div>
        </div>
        <div className="flex-1 min-h-0 relative overflow-hidden" style={{ borderRadius: `0 0 ${r}px ${r}px` }}>
          <Boundary onClose={() => st().forceClose(id)}>
            <Suspense fallback={<div className="h-full flex items-center justify-center"><div className="spinner spinner-dark" style={{ width: 28, height: 28 }} /></div>}>
              <App winId={id} props={win.props} />
            </Suspense>
          </Boundary>
        </div>
      </div>
      {!full && !def.noResize && !mobile && HANDLES.map(([d, c, s]) => <div key={d} onPointerDown={startResize(d)} style={{ position: "absolute", cursor: c, zIndex: 30, touchAction: "none", ...s }} />)}
    </motion.div>
  );
});
