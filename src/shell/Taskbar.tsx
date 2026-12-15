import { useEffect, useRef, useState } from "react";
import { Bell, ChevronUp, Search, Pin, PinOff, X, Settings as Cog, Terminal as Term, Power, Moon, RotateCw, Monitor, ListChecks, LayoutGrid, FolderOpen, Play, Bluetooth, ShieldCheck } from "lucide-react";
import { useOS, useIsMobile, useViewport } from "../os/store";
import { useSettings, fmtTime, fmtDate } from "../os/settings";
import { APPS } from "../os/registry";
import { AppIcon, WinLogo } from "../os/icons";
import { useNow, NetIcon, VolIcon, BatteryIcon } from "../os/hooks";
import { showMenu } from "../os/ui";
import { WinPreview } from "./WinPreview";
import { useWeather, wmo, toUnit } from "../os/weather";
import { useData } from "../os/settings";
import { useShallow } from "zustand/react/shallow";

const TaskViewIcon = () => (<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="4" width="11" height="9" rx="2" fill="currentColor" opacity=".25" stroke="currentColor" /><rect x="6.5" y="7" width="11" height="9" rx="2" fill="var(--taskbar)" stroke="currentColor" /></svg>);

function Btn({ children, onClick, active, label, onContextMenu, className = "", ...rest }: any) {
  return (
    <button aria-label={label} title={label} onClick={onClick} onContextMenu={onContextMenu} {...rest}
      className={`relative h-10 min-w-10 px-2 rounded-md flex items-center justify-center transition-all hover:bg-hov active:scale-90 active:bg-prs ${active ? "bg-hov" : ""} ${className}`}>{children}</button>
  );
}

function AppButton({ appId, pinned }: { appId: string; pinned: boolean }) {
  const def = APPS[appId]; const upd = useSettings((s) => s.update_); const taskbarPinned = useSettings((s) => s.taskbarPinned);
  const wins = useOS(useShallow((s) => Object.values(s.windows).filter((w) => w.appId === appId && w.desktop === s.currentDesktop).map((w) => w.id + (s.activeId === w.id && !s.windows[w.id].min ? "*" : ""))));
  const [fly, setFly] = useState(false); const t = useRef<any>(null); const mobile = useIsMobile();
  const ids = wins.map((x) => x.replace("*", "")); const isActive = wins.some((x) => x.endsWith("*"));
  const st = useOS.getState;
  const menu = (e: React.MouseEvent) => showMenu(e, [
    { label: def.name, icon: <AppIcon id={appId} size={16} />, disabled: true }, { sep: true },
    { label: "Open new window", icon: <Play size={14} />, onClick: () => st().launch(appId) },
    pinned ? { label: "Unpin from taskbar", icon: <PinOff size={14} />, onClick: () => upd({ taskbarPinned: taskbarPinned.filter((x) => x !== appId) }) } : { label: "Pin to taskbar", icon: <Pin size={14} />, onClick: () => upd({ taskbarPinned: [...taskbarPinned, appId] }) },
    ...(ids.length ? [{ label: ids.length > 1 ? "Close all windows" : "Close window", icon: <X size={14} />, onClick: () => ids.forEach((i) => st().closeWin(i)) }] : []),
  ]);
  return (
    <div className="relative" onMouseEnter={() => { if (!ids.length || mobile) return; clearTimeout(t.current); t.current = setTimeout(() => setFly(true), 450); }} onMouseLeave={() => { clearTimeout(t.current); t.current = setTimeout(() => setFly(false), 200); }}>
      <Btn label={def.name} onClick={() => { setFly(false); st().taskbarActivate(appId); }} onContextMenu={menu}>
        <AppIcon id={appId} size={24} />
        {ids.length > 0 && <span className="absolute bottom-[2px] left-1/2 -translate-x-1/2 h-[3px] rounded-full transition-all" style={{ width: isActive ? 16 : 6, background: isActive ? "var(--accent)" : "var(--text3)" }} />}
        {ids.length > 1 && <span className="absolute right-[5px] bottom-[5px] w-[5px] h-[5px] rounded-full bg-fg3 opacity-60" />}
      </Btn>
      {fly && ids.length > 0 && (
        <div className="absolute bottom-[54px] left-1/2 -translate-x-1/2 flex gap-2 p-2 acrylic pop rounded-lg" style={{ zIndex: 10001 }} onMouseEnter={() => clearTimeout(t.current)} onMouseLeave={() => setFly(false)}>
          {ids.map((id) => <Flyout key={id} id={id} close={() => setFly(false)} />)}
        </div>)}
    </div>
  );
}
function Flyout({ id, close }: { id: string; close: () => void }) {
  const win = useOS((s) => s.windows[id]); const st = useOS.getState; if (!win) return null;
  return (
    <div className="group rounded-md p-2 hover:bg-hov cursor-default relative" style={{ width: 196 }} onClick={() => { close(); st().focusWin(id); }}>
      <div className="flex items-center gap-2 mb-1.5 text-xs"><AppIcon id={win.appId} size={14} /><span className="truncate flex-1">{win.title}</span>
        <button className="w-5 h-5 rounded hover:bg-[#c42b1c] hover:text-white flex items-center justify-center opacity-70 hover:opacity-100" onClick={(e) => { e.stopPropagation(); st().closeWin(id); }} aria-label="Close window"><X size={12} /></button></div>
      <WinPreview id={id} width={180} height={110} />
    </div>
  );
}

export function Taskbar() {
  const s = useSettings(); const now = useNow(1000); const mobile = useIsMobile(); const panel = useOS((x) => x.panel); const notifCount = useOS((x) => x.notifs.length);
  const runningUnpinned = useOS(useShallow((x) => [...new Set(Object.values(x.windows).filter((w) => !s.taskbarPinned.includes(w.appId) && w.appId !== "props").map((w) => w.appId))]));
  const [reveal, setReveal] = useState(false); const st = useOS.getState; const weather = useWeather(); const unit = useData((d) => d.weather.unit);
  const { w: vw } = useViewport(); const hidden = s.taskbarAutoHide && !reveal && !panel;
  useEffect(() => { if (!panel) return; setReveal(true); }, [panel]);
  const apps = [...s.taskbarPinned.filter((a) => APPS[a] && (APPS[a].system || s.installed.includes(a))), ...runningUnpinned.filter((a) => APPS[a])];
  const shown = mobile ? apps.slice(0, Math.max(1, Math.floor((vw - 300) / 42))) : apps; const center = s.taskbarAlign === "center" && !mobile;
  const lang = s.language; const code = lang.slice(0, 3).toUpperCase(); const reg = /\(([^)]+)\)/.exec(lang)?.[1]; const region = reg ? (reg.split(" ").length > 1 ? reg.split(" ").map((w) => w[0]).join("").slice(0, 2) : reg.slice(0, 2)).toUpperCase() : "";

  const winX = (e: React.MouseEvent) => showMenu(e, [
    { label: "Installed apps", icon: <LayoutGrid size={14} />, onClick: () => st().openSettings("apps/installed") }, { label: "Task Manager", icon: <ListChecks size={14} />, onClick: () => st().launch("taskmgr") },
    { label: "Settings", icon: <Cog size={14} />, onClick: () => st().openSettings() }, { label: "File Explorer", icon: <FolderOpen size={14} />, onClick: () => st().launch("explorer") },
    { label: "Search", icon: <Search size={14} />, onClick: () => st().setPanel("search") }, { label: "Run", icon: <Play size={14} />, onClick: () => st().setRun(true) },
    { label: "Terminal", icon: <Term size={14} />, onClick: () => st().launch("terminal") }, { sep: true },
    { label: "Shut down or sign out", icon: <Power size={14} />, sub: [{ label: "Sign out", onClick: () => st().signOut() }, { label: "Sleep", icon: <Moon size={14} />, onClick: () => st().power("sleep") }, { label: "Shut down", icon: <Power size={14} />, onClick: () => st().power("shutdown") }, { label: "Restart", icon: <RotateCw size={14} />, onClick: () => st().power("restart") }] },
    { label: "Desktop", icon: <Monitor size={14} />, onClick: () => st().showDesktop() },
  ]);
  const barMenu = (e: React.MouseEvent) => { if ((e.target as HTMLElement).closest("button")) return; showMenu(e, [{ label: "Task Manager", icon: <ListChecks size={14} />, onClick: () => st().launch("taskmgr") }, { sep: true }, { label: "Taskbar settings", icon: <Cog size={14} />, onClick: () => st().openSettings("personalization/taskbar") }]); };

  return (
    <>
      {s.taskbarAutoHide && <div className="fixed bottom-0 inset-x-0 h-[3px]" style={{ zIndex: 10002 }} onMouseEnter={() => setReveal(true)} />}
      <div className="fixed bottom-0 inset-x-0 h-12 taskbar-bg flex items-center select-none text-fg" style={{ zIndex: 10000, transform: hidden ? "translateY(100%)" : "none", transition: "transform .25s cubic-bezier(.2,.8,.2,1)" }}
        onMouseLeave={() => setReveal(false)} onContextMenu={(e) => { e.preventDefault(); barMenu(e); }}>
        {/* widgets (far left) */}
        {s.showWidgets && !mobile && (
          <Btn label="Widgets" onClick={() => st().togglePanel("widgets")} active={panel === "widgets"} className="ml-2 gap-2 !px-2 shrink-0 absolute left-0 top-1">
            {weather.data ? <><span className="text-[22px] leading-none">{wmo(weather.data.code).icon}</span><span className="hidden lg:flex flex-col text-left text-[12px] leading-[14px] ml-0.5"><span>{toUnit(weather.data.temp, unit)}°{unit}</span><span className="text-fg2">{wmo(weather.data.code).label}</span></span></> : <span className="text-[22px]">⛅</span>}
          </Btn>)}
        {/* center cluster */}
        <div className={`flex items-center gap-[2px] ${center ? "absolute left-1/2 -translate-x-1/2" : mobile ? "ml-1" : "ml-[10px]"}`} style={!center && !mobile && s.showWidgets ? { marginLeft: 190 } : undefined}>
          <Btn label="Start" active={panel === "start"} onClick={() => st().togglePanel("start")} onContextMenu={(e: any) => { e.preventDefault(); e.stopPropagation(); winX(e); }}><WinLogo size={24} /></Btn>
          {s.showSearch === "box" && !mobile ? (
            <button onClick={() => st().togglePanel("search")} className={`h-9 w-[200px] ml-1 mr-1 rounded-full flex items-center gap-2 px-3 text-[13px] text-fg2 border border-stroke hover:bg-card ${panel === "search" ? "bg-card" : ""}`} style={{ background: "color-mix(in srgb, var(--text) 6%, transparent)" }}>
              <Search size={16} />Search</button>
          ) : s.showSearch !== "hidden" ? <Btn label="Search" active={panel === "search"} onClick={() => st().togglePanel("search")}><Search size={20} /></Btn> : null}
          {s.showTaskView && <Btn label="Task View" active={panel === "taskview"} onClick={() => st().togglePanel("taskview")}><TaskViewIcon /></Btn>}
          {shown.map((a) => <AppButton key={a} appId={a} pinned={s.taskbarPinned.includes(a)} />)}
        </div>
        {/* tray */}
        <div className="ml-auto flex items-center h-full pl-2">
          {!mobile && <Btn label="Show hidden icons" active={panel === "tray"} onClick={() => st().togglePanel("tray")} className="!min-w-7 !px-1.5"><ChevronUp size={16} /></Btn>}
          {!mobile && <Btn label="Language" onClick={() => st().openSettings("time/language")} className="!px-2"><span className="text-[11px] leading-[13px] text-center">{code}<br />{region}</span></Btn>}
          <Btn label="Quick settings" active={panel === "quick"} onClick={() => st().togglePanel("quick")} className="gap-3 !px-2 sm:!px-3"><NetIcon />{!mobile && <VolIcon />}<BatteryIcon /></Btn>
          <Btn label="Notifications and calendar" active={panel === "notif"} onClick={() => st().togglePanel("notif")} className="!px-2 gap-1.5">
            <span className="text-[12px] leading-[15px] text-right whitespace-nowrap">{fmtTime(now, s.hour24, false, s.timezone)}<br />{!mobile ? fmtDate(now, s.dateFormat, s.timezone) : fmtDate(now, s.dateFormat, s.timezone).replace(/[\/.-]\d{4}$|^\d{4}[\/.-]/, "")}</span>
            {notifCount > 0 && !mobile && <span className="relative"><Bell size={16} /><span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-accent" /></span>}
          </Btn>
          <button aria-label="Show desktop" title="Show desktop" onClick={() => st().showDesktop()} className="h-full w-[6px] ml-1 border-l border-stroke hover:bg-hov" />
        </div>
      </div>
      {panel === "tray" && (
        <div className="fixed right-24 bottom-[60px] acrylic pop rounded-lg p-2 flex gap-1" style={{ zIndex: 10001 }} onPointerDown={(e) => e.stopPropagation()}>
          <Btn label={`Bluetooth ${s.bluetooth ? "on" : "off"}`} onClick={() => { s.update_({ bluetooth: !s.bluetooth }); }}><Bluetooth size={18} className={s.bluetooth ? "text-accent" : "text-fg3"} /></Btn>
          <Btn label="Windows Security" onClick={() => st().openSettings("privacy/security")}><ShieldCheck size={18} className="text-[#2ea84b]" /></Btn>
          <Btn label="Task Manager" onClick={() => st().launch("taskmgr")}><AppIcon id="taskmgr" size={20} /></Btn>
        </div>)}
    </>
  );
}
