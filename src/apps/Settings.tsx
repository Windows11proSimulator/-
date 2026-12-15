import { useEffect, useMemo, useRef, useState } from "react";
import { Accessibility, Bluetooth, ChevronRight, Globe, LayoutGrid, Menu, Monitor, Paintbrush, RefreshCw, Search, Shield, User, Wifi, Volume2, Bell, Power, HardDrive, Layers, Info, Mouse, Keyboard, Printer, Cable, SlidersHorizontal, BarChart3, Image as ImgI, Palette, Lock, PanelBottom, Rocket, Type, Contrast, ZoomIn, Command, ShieldCheck, Clock, Languages, Sun, ListChecks, Cog, UserCircle } from "lucide-react";
import type { ReactNode } from "react";
import type { AppProps } from "../os/types";
import { useSettings } from "../os/settings";
import { useOS } from "../os/store";
import { SETTINGS_INDEX, searchSettings } from "../os/search";
import { Avatar } from "../os/icons";
import { WALLPAPERS } from "../os/assets";
import { Slider } from "../os/ui";
import { NavCtx, Row, Group, Tog, useNav } from "./settings/ui";
import { P1 } from "./settings/pages1";
import { P2, UpdateP } from "./settings/pages2";

type Item = [string, string, string, ReactNode];
const I = (n: ReactNode) => n;
const SECTIONS: { id: string; label: string; icon: ReactNode; items: Item[] }[] = [
  { id: "system", label: "System", icon: <Monitor size={18} />, items: [["system/display", "Display", "Brightness, night light, scale", I(<Monitor size={18} />)], ["system/sound", "Sound", "Volume levels, output, mixer", I(<Volume2 size={18} />)], ["system/notifications", "Notifications", "Alerts from apps, do not disturb", I(<Bell size={18} />)], ["system/power", "Power & battery", "Sleep, battery saver, power mode", I(<Power size={18} />)], ["system/storage", "Storage", "Storage space, cleanup, your files", I(<HardDrive size={18} />)], ["system/multitasking", "Multitasking", "Snap windows, desktops, Alt+Tab", I(<Layers size={18} />)], ["system/about", "About", "Device specifications, rename PC", I(<Info size={18} />)]] },
  { id: "devices", label: "Bluetooth & devices", icon: <Bluetooth size={18} />, items: [["devices/bluetooth", "Bluetooth", "Pair and connect devices", I(<Bluetooth size={18} />)], ["devices/mouse", "Mouse", "Buttons, cursor speed, scrolling", I(<Mouse size={18} />)], ["devices/keyboard", "Keyboard", "Repeat rate, text suggestions", I(<Keyboard size={18} />)], ["devices/printers", "Printers & scanners", "Preferences, troubleshoot", I(<Printer size={18} />)]] },
  { id: "network", label: "Network & internet", icon: <Wifi size={18} />, items: [["network/wifi", "Wi-Fi", "Connect, manage networks", I(<Wifi size={18} />)], ["network/ethernet", "Ethernet", "IP assignment, metered", I(<Cable size={18} />)], ["network/properties", "Network properties", "Adapter details, IP address", I(<SlidersHorizontal size={18} />)], ["network/data", "Data usage", "Usage per app", I(<BarChart3 size={18} />)]] },
  { id: "personalization", label: "Personalization", icon: <Paintbrush size={18} />, items: [["personalization/background", "Background", "Wallpapers, photos, desktop icons", I(<ImgI size={18} />)], ["personalization/colors", "Colors", "Light/dark mode, accent colour, transparency", I(<Palette size={18} />)], ["personalization/themes", "Themes", "Install, create, manage", I(<Paintbrush size={18} />)], ["personalization/lockscreen", "Lock screen", "Background and preview", I(<Lock size={18} />)], ["personalization/start", "Start", "Pinned apps", I(<LayoutGrid size={18} />)], ["personalization/taskbar", "Taskbar", "Alignment, search, widgets, auto-hide", I(<PanelBottom size={18} />)]] },
  { id: "apps", label: "Apps", icon: <LayoutGrid size={18} />, items: [["apps/installed", "Installed apps", "Uninstall and manage", I(<ListChecks size={18} />)], ["apps/defaults", "Default apps", "File and link defaults", I(<Cog size={18} />)], ["apps/startup", "Startup", "Apps that start at sign-in", I(<Rocket size={18} />)]] },
  { id: "accounts", label: "Accounts", icon: <User size={18} />, items: [["accounts/info", "Your info", "Name, picture and email", I(<UserCircle size={18} />)], ["accounts/signin", "Sign-in options", "Password and lock", I(<Lock size={18} />)]] },
  { id: "time", label: "Time & language", icon: <Globe size={18} />, items: [["time/datetime", "Date & time", "Time zone, 24-hour clock, date format", I(<Clock size={18} />)], ["time/language", "Language & region", "Display language", I(<Languages size={18} />)], ["time/keyboard", "Typing", "Suggestions, layout", I(<Keyboard size={18} />)]] },
  { id: "access", label: "Accessibility", icon: <Accessibility size={18} />, items: [["access/text", "Text size", "Scale text, animations, pointer", I(<Type size={18} />)], ["access/contrast", "Contrast themes", "High contrast", I(<Contrast size={18} />)], ["access/magnifier", "Magnifier", "Zoom the screen", I(<ZoomIn size={18} />)], ["access/shortcuts", "Keyboard shortcuts", "Win, Alt and function keys", I(<Command size={18} />)]] },
  { id: "privacy", label: "Privacy & security", icon: <Shield size={18} />, items: [["privacy/permissions", "App permissions", "Location, camera, microphone", I(<Shield size={18} />)], ["privacy/security", "Windows Security", "Scan, firewall, protection", I(<ShieldCheck size={18} />)]] },
  { id: "update", label: "Windows Update", icon: <RefreshCw size={18} />, items: [] },
];
const TITLES: Record<string, string> = Object.fromEntries([...SECTIONS.flatMap((s) => s.items.map((i) => [i[0], i[1]])), ["update", "Windows Update"], ["update/history", "Update history"]]);

function Landing({ id }: { id: string }) {
  const nav = useNav(); const sec = SECTIONS.find((s) => s.id === id)!;
  return <Group>{sec.items.map(([p, t, d, ic]) => <Row key={p} icon={ic} title={t} desc={d} chev onClick={() => nav(p)} />)}</Group>;
}

function Home({ go }: { go: (p: string) => void }) {
  const s = useSettings(); const { update_: u } = s; const wp = WALLPAPERS.find((w) => w.id === s.wallpaper)?.css || WALLPAPERS[0].css;
  const card = (icon: ReactNode, title: string, sub: string, page: string) => <button onClick={() => go(page)} className="card p-4 text-left hover:bg-hov flex items-center gap-3 min-w-0">{icon}<div className="min-w-0"><div className="text-sm font-semibold truncate">{title}</div><div className="text-xs text-fg2 truncate">{sub}</div></div></button>;
  return (<>
    <div className="flex items-center gap-4 mb-5"><div className="rounded-lg border border-stroke2 shrink-0" style={{ width: 120, height: 72, background: wp }} /><div className="min-w-0"><div className="text-xl font-semibold truncate">{s.pcName}</div><div className="text-sm text-fg2">Windows 11 Pro · Virtual Web PC</div><button className="text-xs text-accent hover:underline" onClick={() => go("system/about")}>Rename</button></div></div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
      {card(<Wifi size={22} className="text-accent" />, s.wifi && !s.airplane ? s.wifiNetwork || "Wi-Fi" : "Offline", s.wifi && !s.airplane ? "Connected, secured" : "Wi-Fi is off", "network/wifi")}
      {card(<RefreshCw size={22} className="text-accent" />, "Windows Update", s.update.last ? `Last checked ${new Date(s.update.last).toLocaleDateString()}` : "Check for updates", "update")}
      {card(<Paintbrush size={22} className="text-accent" />, "Personalization", "Background, colours, themes", "personalization/background")}
      {card(<Avatar avatar={s.avatar} size={26} />, s.userName, "Account and sign-in", "accounts/info")}</div>
    <Group title="Quick settings">
      <Row icon={<Sun size={18} />} title="Brightness"><div className="w-48"><Slider value={s.brightness} min={10} onChange={(v) => u({ brightness: v })} /></div></Row>
      <Row icon={<Volume2 size={18} />} title="Volume"><div className="w-48"><Slider value={s.muted ? 0 : s.volume} onChange={(v) => u({ volume: v, muted: false })} /></div></Row>
      <Row icon={<Palette size={18} />} title="Dark mode"><Tog on={s.theme === "dark"} onChange={(v) => u({ theme: v ? "dark" : "light" })} /></Row>
      <Row icon={<Bluetooth size={18} />} title="Bluetooth"><Tog on={s.bluetooth} onChange={(v) => u({ bluetooth: v })} /></Row></Group>
  </>);
}

export default function Settings({ winId, props }: AppProps) {
  const [page, setPage] = useState<string>(props?.page || "home"); const [q, setQ] = useState(""); const [navOpen, setNavOpen] = useState(false); const [narrow, setNarrow] = useState(false);
  const s = useSettings(); const root = useRef<HTMLDivElement>(null); const body = useRef<HTMLDivElement>(null);
  useEffect(() => { if (props?.page) setPage(props.page); }, [props?.nonce, props?.page]); // eslint-disable-line
  useEffect(() => { const el = root.current!; const ro = new ResizeObserver(() => setNarrow(el.clientWidth < 680)); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => { body.current?.scrollTo(0, 0); setNavOpen(false); }, [page]);
  const sec = page === "home" ? null : SECTIONS.find((x) => x.id === page.split("/")[0]);
  const title = page === "home" ? "Home" : TITLES[page] || sec?.label || "Settings";
  useEffect(() => { useOS.getState().setTitle(winId, `Settings${page === "home" ? "" : " - " + title}`); }, [page, title, winId]);
  const go = (p: string) => { setPage(p); setQ(""); };
  const results = useMemo(() => searchSettings(q).slice(0, 7), [q]);
  const Page = P1[page] || P2[page]; void SETTINGS_INDEX; void UpdateP;
  const navList = (
    <div className="flex flex-col h-full">
      <button className="flex items-center gap-3 p-2 mb-2 rounded-md hover:bg-hov text-left" onClick={() => go("accounts/info")}><Avatar avatar={s.avatar} size={48} /><div className="min-w-0"><div className="text-sm font-semibold truncate">{s.userName}</div><div className="text-xs text-fg2 truncate">Local account</div></div></button>
      <div className="relative mb-2"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg2" /><input className="input !pl-8 !rounded-full" placeholder="Find a setting" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <div className="menu absolute left-0 right-0 top-9 z-20 !min-w-0">{results.length ? results.map((r) => <div key={r.page} className="menu-item" onClick={() => go(r.page)}>{r.title}<span className="ml-auto text-xs text-fg3">{r.page.split("/")[0]}</span></div>) : <div className="menu-item disabled">No results</div>}</div>}</div>
      <div className="flex-1 overflow-y-auto scroll -mx-1 px-1">
        <button onClick={() => go("home")} className={`w-full flex items-center gap-3 h-10 px-3 rounded-md text-[13px] relative ${page === "home" ? "bg-hov" : "hover:bg-hov"}`}>{page === "home" && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded bg-accent" />}<Monitor size={18} className="text-accent" />Home</button>
        {SECTIONS.map((x) => { const on = sec?.id === x.id; return <button key={x.id} onClick={() => go(x.id)} className={`w-full flex items-center gap-3 h-10 px-3 rounded-md text-[13px] relative ${on ? "bg-hov" : "hover:bg-hov"}`}>{on && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded bg-accent" />}<span className="text-accent">{x.icon}</span>{x.label}</button>; })}</div>
    </div>
  );
  return (
    <NavCtx.Provider value={go}>
      <div ref={root} className="flex h-full bg-mica text-fg relative">
        {!narrow && <div className="w-[270px] shrink-0 p-3 pr-1">{navList}</div>}
        {narrow && navOpen && <><div className="absolute inset-0 z-30 bg-black/30" onClick={() => setNavOpen(false)} /><div className="absolute left-0 top-0 bottom-0 w-[280px] z-40 bg-mica p-3 shadow-2xl">{navList}</div></>}
        <div ref={body} className="flex-1 min-w-0 overflow-y-auto scroll px-5 sm:px-8 pt-3 pb-8">
          <div className="max-w-[860px] mx-auto">
            <div className="flex items-center gap-2 mb-5 h-10">
              {narrow && <button aria-label="Navigation" className="w-9 h-9 rounded-md hover:bg-hov flex items-center justify-center -ml-2" onClick={() => setNavOpen(true)}><Menu size={18} /></button>}
              <h1 className="text-[26px] font-semibold flex items-center flex-wrap gap-1.5 leading-none">
                {page !== "home" && sec && sec.items.some((i) => i[0] === page) || page === "update/history" ? <><button className="text-fg2 hover:text-fg" onClick={() => go(page === "update/history" ? "update" : sec!.id)}>{page === "update/history" ? "Windows Update" : sec!.label}</button><ChevronRight size={20} className="text-fg3 mt-0.5" /></> : null}{title}</h1></div>
            {page === "home" ? <Home go={go} /> : Page ? <Page /> : sec && sec.items.length ? <Landing id={sec.id} /> : <div className="text-fg2">Nothing here.</div>}
          </div>
        </div>
      </div>
    </NavCtx.Provider>
  );
}
