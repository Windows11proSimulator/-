import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { useOS, useIsMobile, useViewport } from "../os/store";
import { useSettings, useData, ymd } from "../os/settings";
import { useClock } from "../os/clockStore";
import { beep } from "../os/sound";
import { AppIcon } from "../os/icons";
import { WinPreview } from "./WinPreview";
import { StartMenu } from "./StartMenu";
import { SearchPanel } from "./SearchPanel";
import { QuickSettings } from "./QuickSettings";
import { NotificationCenter } from "./NotificationCenter";
import { Widgets } from "./Widgets";
import { TaskView } from "./TaskView";
import { RunDialog } from "./RunDialog";

export function PanelHost() {
  const panel = useOS((s) => s.panel); const run = useOS((s) => s.runOpen); const align = useSettings((s) => s.taskbarAlign); const mobile = useIsMobile(); const { w: vw, h: vh } = useViewport();
  useEffect(() => {
    if (!panel) return;
    const down = (e: PointerEvent) => { const t = e.target as HTMLElement; if (!t.closest("[data-panel],[data-taskbar],.menu")) useOS.getState().setPanel(null); };
    window.addEventListener("pointerdown", down, true); return () => window.removeEventListener("pointerdown", down, true);
  }, [panel]);
  const sw = Math.min(640, vw - 16); const left = align === "center" && !mobile ? Math.max(8, Math.round((vw - sw) / 2)) : 12;
  const box = (key: string, style: React.CSSProperties, child: React.ReactNode, rounded = "rounded-xl") => (
    <motion.div key={key} data-panel className={`acrylic pop overflow-hidden fixed ${rounded}`} style={{ zIndex: 10001, bottom: 60, ...style }}
      initial={{ opacity: 0, y: 36 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 36 }} transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}>{child}</motion.div>
  );
  return (
    <>
      <AnimatePresence>
        {panel === "start" && box("start", { left, width: sw, height: Math.min(720, vh - 72) }, <StartMenu />)}
        {panel === "search" && box("search", { left, width: sw, height: Math.min(600, vh - 72) }, <SearchPanel />)}
        {panel === "quick" && box("quick", { right: 12 }, <QuickSettings />)}
        {panel === "notif" && box("notif", { right: 12 }, <NotificationCenter />)}
        {panel === "widgets" && box("widgets", { left: 12, width: Math.min(660, vw - 24), height: Math.min(vh - 72, 740) }, <Widgets />)}
        {panel === "taskview" && <TaskView key="tv" />}
      </AnimatePresence>
      <AnimatePresence>{run && <RunDialog key="run" />}</AnimatePresence>
    </>
  );
}

export function AltTab() {
  const a = useOS((s) => s.altTab); const ids = useOS(useShallow((s) => Object.values(s.windows).filter((w) => w.desktop === s.currentDesktop && w.appId !== "props").sort((x, y) => y.z - x.z).map((w) => w.id)));
  const wins = useOS((s) => s.windows); const st = useOS.getState;
  if (!a.open || !ids.length) return null;
  return (
    <div className="fixed inset-0 z-[40000] flex items-center justify-center" style={{ background: "rgba(0,0,0,.25)" }} onClick={() => st().setAlt({ open: false, idx: 0 })}>
      <div className="acrylic pop rounded-xl p-3 flex gap-2 max-w-[96vw] overflow-x-auto" onClick={(e) => e.stopPropagation()}>
        {ids.map((id, i) => (
          <div key={id} className={`rounded-lg p-2 cursor-default ${i === a.idx % ids.length ? "bg-hov ring-2 ring-accent" : "hover:bg-hov"}`} style={{ width: 190 }} onClick={() => { st().focusWin(id); st().setAlt({ open: false, idx: 0 }); }}>
            <div className="flex items-center gap-2 text-xs mb-1.5 text-fg"><AppIcon id={wins[id].appId} size={16} /><span className="truncate">{wins[id].title}</span></div>
            <div className="flex justify-center"><WinPreview id={id} width={170} height={100} /></div>
          </div>))}
      </div>
    </div>
  );
}

const isMac = /Mac|iPhone|iPad/i.test(navigator.platform || "");
export function useShortcuts() {
  useEffect(() => {
    const st = useOS.getState;
    const down = (e: KeyboardEvent) => {
      const s = st(); if (s.phase !== "desktop") return;
      const inField = ["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName) || (e.target as HTMLElement).isContentEditable;
      const winKey = e.metaKey && !isMac && !e.ctrlKey && !e.altKey; const altShift = e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey;
      const is = (letter: string) => (winKey && e.key.toLowerCase() === letter) || (altShift && e.code === `Key${letter.toUpperCase()}`);
      const go = (f: () => void) => { e.preventDefault(); e.stopPropagation(); f(); };
      // window switcher
      const isTab = (e.altKey && !e.shiftKey && e.key === "Tab") || (e.altKey && e.shiftKey && e.key === "Tab") || (altShift && e.code === "KeyW");
      if (isTab) {
        go(() => { const ids = Object.values(s.windows).filter((w) => w.desktop === s.currentDesktop && w.appId !== "props"); if (!ids.length) return; const rev = e.shiftKey && e.key === "Tab";
          if (!s.altTab.open) s.setAlt({ open: true, idx: ids.length > 1 ? (rev ? ids.length - 1 : 1) : 0 }); else s.setAlt({ open: true, idx: (s.altTab.idx + (rev ? -1 : 1) + ids.length) % ids.length }); });
        return;
      }
      if (s.altTab.open && e.key === "Escape") { go(() => s.setAlt({ open: false, idx: 0 })); return; }
      if (is("d")) return go(() => s.showDesktop()); if (is("e")) return go(() => { s.launch("explorer"); });
      if ((winKey && e.key.toLowerCase() === "i") || (altShift && e.code === "KeyS")) return go(() => s.openSettings());
      if (is("l")) return go(() => s.lock()); if (is("r")) return go(() => s.setRun(!s.runOpen));
      if (is("x") && altShift) return go(() => s.launch("taskmgr"));
      if ((winKey && e.key === "Tab") || (altShift && e.code === "KeyV")) return go(() => s.togglePanel("taskview"));
      if (winKey && e.key.toLowerCase() === "s") return go(() => s.togglePanel("search")); if (winKey && e.key.toLowerCase() === "a") return go(() => s.togglePanel("quick"));
      if ((e.ctrlKey && e.shiftKey && e.key === "Escape")) return go(() => s.launch("taskmgr"));
      if ((e.altKey && e.key === "F4") || (altShift && e.code === "KeyQ")) { if (s.activeId) go(() => s.closeWin(s.activeId!)); return; }
      if (altShift && (e.key === "ArrowRight" || e.key === "ArrowLeft")) return go(() => { const i = s.desktops.findIndex((d) => d.id === s.currentDesktop); const n = s.desktops[(i + (e.key === "ArrowRight" ? 1 : -1) + s.desktops.length) % s.desktops.length]; s.switchDesktop(n.id); });
      if (altShift && e.code === "KeyN") return go(() => s.addDesktop());
      if (winKey && e.key === "ArrowUp" && s.activeId) return go(() => { const w = s.windows[s.activeId!]; if (!w.max) s.toggleMax(w.id); });
      if (winKey && e.key === "ArrowDown" && s.activeId) return go(() => { const w = s.windows[s.activeId!]; if (w.max || w.snap) s.toggleMax(w.id); else s.minimizeWin(w.id); });
      if (e.key === "Escape" && !inField) { if (s.menu) s.closeMenu(); else if (s.runOpen) s.setRun(false); else if (s.panel) s.setPanel(null); }
    };
    const up = (e: KeyboardEvent) => { const s = st(); if (e.key === "Alt" && s.altTab.open) { const ids = Object.values(s.windows).filter((w) => w.desktop === s.currentDesktop && w.appId !== "props").sort((a, b) => b.z - a.z); const t = ids[s.altTab.idx % ids.length]; s.setAlt({ open: false, idx: 0 }); if (t) s.focusWin(t.id); e.preventDefault(); } };
    const blur = () => { const s = st(); if (s.altTab.open) s.setAlt({ open: false, idx: 0 }); };
    window.addEventListener("keydown", down, true); window.addEventListener("keyup", up, true); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up, true); window.removeEventListener("blur", blur); };
  }, []);
}

/** Background simulated services: alarms, timers, calendar reminders, startup tips. */
export function useBackground() {
  const phase = useOS((s) => s.phase);
  useEffect(() => {
    if (phase !== "desktop" && phase !== "lock" && phase !== "signin") return;
    const fired = new Set<string>();
    const t = setInterval(() => {
      const now = new Date(); const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`; const os = useOS.getState();
      if (now.getSeconds() < 2) {
        useData.getState().alarms.forEach((a) => { const k = `a${a.id}${ymd(now)}${hm}`; if (a.on && a.time === hm && (a.days.length === 0 || a.days.includes(now.getDay())) && !fired.has(k)) { fired.add(k); beep("alarm"); os.notify({ appId: "clock", title: `⏰ ${a.label || "Alarm"}`, body: `It's ${hm}.` }); } });
        useData.getState().events.forEach((e) => { const k = `e${e.id}${hm}`; if (e.date === ymd(now) && e.start === hm && !fired.has(k)) { fired.add(k); os.notify({ appId: "calendar", title: e.title, body: `Starting now (${e.start}–${e.end})${e.notes ? " · " + e.notes : ""}` }); } });
      }
      const tm = useClock.getState().timer;
      if (tm.running && tm.end && Date.now() >= tm.end) { useClock.setState({ timer: { ...tm, running: false, end: null, left: 0 } }); beep("alarm"); os.notify({ appId: "clock", title: "⏱ Timer finished", body: `${tm.label} (${Math.round(tm.total / 60 * 10) / 10} min) is done.` }); }
    }, 1000);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => {
    if (phase !== "desktop") return; const s = useSettings.getState(); if (s.tipShown) return;
    const t = setTimeout(() => { useOS.getState().notify({ appId: "system", title: "Welcome to Windows 11 (simulated)", body: "Tip: browsers reserve Win/Alt+Tab keys. Use Alt+Shift+E/S/D/L/R/V/W/Q instead — see Settings › Accessibility › Keyboard shortcuts." }); useSettings.getState().update_({ tipShown: true }); }, 2500);
    return () => clearTimeout(t);
  }, [phase]);
}
