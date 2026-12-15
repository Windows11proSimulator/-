import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { useOS } from "./os/store";
import { useFS } from "./os/fs";
import { useSettings } from "./os/settings";
import { Boot, PowerScreen } from "./shell/Boot";
import { IconDefs } from "./os/icons";
import { LockScreen } from "./shell/LockScreen";
import { Desktop } from "./shell/Desktop";
import { WindowManager } from "./shell/WindowManager";
import { Taskbar } from "./shell/Taskbar";
import { ContextMenu } from "./shell/ContextMenu";
import { MsgBoxHost, Toasts } from "./shell/Overlays";
import { PanelHost, AltTab, useShortcuts, useBackground } from "./shell/System";

function lum(hex: string) { const n = parseInt(hex.slice(1), 16); const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); }

function useTheme() {
  const s = useSettings();
  useEffect(() => {
    const r = document.documentElement; r.dataset.theme = s.theme; r.dataset.transp = s.transparency ? "on" : "off"; r.dataset.hc = String(s.highContrast); r.dataset.reduce = String(s.reduceMotion);
    r.style.setProperty("--accent", s.accent); r.style.setProperty("--accent-fg", lum(s.accent) > 0.5 ? "#000" : "#fff"); r.style.fontSize = `${(16 * s.textScale) / 100}px`;
    document.body.style.fontSize = `${(14 * s.textScale) / 100}px`; document.body.dataset.bigcursor = String(s.cursorBig);
    if (s.highContrast) r.style.setProperty("--accent", "#1aebff");
  }, [s.theme, s.accent, s.transparency, s.highContrast, s.reduceMotion, s.textScale, s.cursorBig]);
}

function Overlays() {
  const { brightness, batterySaver, nightLight, magnifier, magZoom } = useSettings(); const eff = Math.max(10, brightness * (batterySaver ? 0.75 : 1));
  return (
    <>
      <div className="fixed inset-0 pointer-events-none bg-black" style={{ zIndex: 50000, opacity: ((100 - eff) / 100) * 0.8 }} />
      {nightLight && <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 50001, background: "rgba(255,140,30,.16)", mixBlendMode: "multiply" }} />}
      {magnifier && <div className="fixed top-2 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 text-white text-xs pointer-events-none" style={{ zIndex: 50002 }}>Magnifier {Math.round(magZoom * 100)}% · move the mouse to pan</div>}
    </>
  );
}

function Shell() {
  useShortcuts(); useBackground();
  return (
    <>
      <Desktop /><WindowManager /><div data-taskbar><Taskbar /></div>
      <PanelHost /><AltTab /><Toasts /><ContextMenu /><MsgBoxHost />
    </>
  );
}

export default function App() {
  const phase = useOS((s) => s.phase); const ready = useFS((s) => s.ready); const { magnifier, magZoom } = useSettings();
  const [mp, setMp] = useState({ x: 0, y: 0 }); const raf = useRef(0);
  useTheme();
  useEffect(() => { void useFS.getState().init(); }, []);
  useEffect(() => {
    if (!magnifier) return; const mv = (e: PointerEvent) => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => setMp({ x: e.clientX, y: e.clientY })); };
    window.addEventListener("pointermove", mv); return () => window.removeEventListener("pointermove", mv);
  }, [magnifier]);
  useEffect(() => { const prevent = (e: Event) => { const t = e.target as HTMLElement; if (!t.closest("input,textarea,.selectable")) e.preventDefault(); }; document.addEventListener("contextmenu", prevent); return () => document.removeEventListener("contextmenu", prevent); }, []);
  const showShell = ready && (phase === "lock" || phase === "signin" || phase === "desktop");
  return (
    <div className="fixed inset-0 overflow-hidden bg-black text-fg" style={magnifier ? { transform: `scale(${magZoom})`, transformOrigin: `${(mp.x / window.innerWidth) * 100}% ${(mp.y / window.innerHeight) * 100}%` } : undefined}>
      <IconDefs />
      {showShell && <Shell />}
      <AnimatePresence>{showShell && (phase === "lock" || phase === "signin") && <LockScreen key="lock" />}</AnimatePresence>
      {(phase === "boot" || !ready) && phase === "boot" && <Boot />}
      {(phase === "off" || phase === "sleep" || phase === "restarting") && <PowerScreen />}
      <Overlays />
    </div>
  );
}
