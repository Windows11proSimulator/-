import { useState } from "react";
import { Accessibility, Airplay, Battery, BatteryCharging, Bluetooth, Check, ChevronRight, Contrast, Moon, Pencil, Plane, Settings as Cog, Sun, Type, Wifi, WifiOff, ZoomIn, BellOff, ChevronLeft, Volume2, VolumeX, Pin as PinI } from "lucide-react";
import { useSettings } from "../os/settings";
import { useOS } from "../os/store";
import { Slider } from "../os/ui";
import { useBattery } from "../os/hooks";
import { beep } from "../os/sound";

const OUTPUTS = ["Speakers (Realtek Audio)", "Headphones (Bluetooth)", "HDMI Output (Display)"];

export function QuickSettings() {
  const s = useSettings(); const { level, charging } = useBattery(); const st = useOS.getState;
  const [edit, setEdit] = useState(false); const [view, setView] = useState<"main" | "access" | "audio" | "add">("main");
  const tiles: Record<string, { label: string; sub?: string; icon: React.ReactNode; on: boolean; toggle: () => void; chev?: () => void }> = {
    wifi: { label: "Wi-Fi", sub: s.airplane ? "Airplane mode" : s.wifi ? s.wifiNetwork : "Off", icon: s.wifi ? <Wifi size={18} /> : <WifiOff size={18} />, on: s.wifi && !s.airplane, toggle: () => s.update_({ wifi: !s.wifi, airplane: false }), chev: () => { st().openSettings("network/wifi"); st().setPanel(null); } },
    bluetooth: { label: "Bluetooth", sub: !s.bluetooth ? "Off" : Object.values(s.paired).some(Boolean) ? "Connected" : "Not connected", icon: <Bluetooth size={18} />, on: s.bluetooth && !s.airplane, toggle: () => s.update_({ bluetooth: !s.bluetooth, airplane: false }), chev: () => { st().openSettings("devices/bluetooth"); st().setPanel(null); } },
    airplane: { label: "Airplane mode", icon: <Plane size={18} />, on: s.airplane, toggle: () => s.update_(s.airplane ? { airplane: false, wifi: true, bluetooth: true } : { airplane: true, wifi: false, bluetooth: false }) },
    saver: { label: "Battery saver", sub: s.batterySaver ? "On" : undefined, icon: charging ? <BatteryCharging size={18} /> : <Battery size={18} />, on: s.batterySaver, toggle: () => s.update_({ batterySaver: !s.batterySaver }) },
    access: { label: "Accessibility", icon: <Accessibility size={18} />, on: s.magnifier || s.highContrast, toggle: () => setView("access"), chev: () => setView("access") },
    night: { label: "Night light", sub: s.nightLight ? "On" : undefined, icon: <Moon size={18} />, on: s.nightLight, toggle: () => s.update_({ nightLight: !s.nightLight }) },
    dnd: { label: "Do not disturb", icon: <BellOff size={18} />, on: s.dnd, toggle: () => s.update_({ dnd: !s.dnd }) },
    cast: { label: "Project", sub: "Simulated", icon: <Airplay size={18} />, on: false, toggle: () => st().notify({ appId: "settings", title: "Project", body: "No wireless displays were found (simulated)." }) },
  };
  const hidden = Object.keys(tiles).filter((k) => !s.qsTiles.includes(k));
  const head = (t: string) => <div className="flex items-center gap-2 mb-3"><button className="w-8 h-8 rounded-md hover:bg-hov flex items-center justify-center" onClick={() => setView("main")} aria-label="Back"><ChevronLeft size={18} /></button><span className="font-semibold">{t}</span></div>;

  return (
    <div className="p-5 text-fg" style={{ width: 360, maxWidth: "calc(100vw - 16px)" }}>
      {view === "access" ? (<>{head("Accessibility")}
        {[["Magnifier", ZoomIn, "magnifier"], ["Contrast themes", Contrast, "highContrast"], ["Sticky keys", Type, "stickyKeys"], ["Larger pointer", Sun, "cursorBig"]].map(([l, I, k]: any) => (
          <button key={k} className="w-full flex items-center gap-3 px-3 h-11 rounded-md hover:bg-hov text-sm" onClick={() => s.update_({ [k]: !(s as any)[k] } as any)}><I size={18} />{l}<span className="ml-auto">{(s as any)[k] ? <Check size={16} className="text-accent" /> : null}</span></button>))}
        <button className="w-full flex items-center gap-3 px-3 h-11 rounded-md hover:bg-hov text-sm" onClick={() => { st().openSettings("access/text"); st().setPanel(null); }}><Cog size={18} />More accessibility settings<ChevronRight size={14} className="ml-auto" /></button></>)
      : view === "audio" ? (<>{head("Choose a sound output")}
        {OUTPUTS.map((o) => { const dis = o.includes("Bluetooth") && !s.bluetooth; return <button key={o} disabled={dis} className={`w-full flex items-center gap-3 px-3 h-11 rounded-md hover:bg-hov text-sm text-left ${dis ? "opacity-40" : ""}`} onClick={() => { s.update_({ audioOut: o }); beep("click"); }}><span className="w-4">{s.audioOut === o && <Check size={16} className="text-accent" />}</span>{o}{dis && <span className="ml-auto text-xs">Bluetooth off</span>}</button>; })}</>)
      : view === "add" ? (<>{head("Add quick settings")}
        {hidden.length === 0 && <div className="text-sm text-fg2 p-3">All quick settings are already shown.</div>}
        {hidden.map((k) => <button key={k} className="w-full flex items-center gap-3 px-3 h-11 rounded-md hover:bg-hov text-sm" onClick={() => { s.update_({ qsTiles: [...s.qsTiles, k] }); setView("main"); }}>{tiles[k].icon}{tiles[k].label}</button>)}</>)
      : (<>
        <div className="grid grid-cols-3 gap-2">
          {s.qsTiles.filter((k) => tiles[k]).map((k) => { const t = tiles[k]; return (
            <div key={k} className="relative">
              <button onClick={() => (edit ? s.update_({ qsTiles: s.qsTiles.filter((x) => x !== k) }) : t.toggle())} className={`w-full h-[66px] rounded-md border flex flex-col items-start justify-between p-2.5 text-left transition-colors ${t.on ? "bg-accent text-[var(--accent-fg)] border-transparent" : "bg-card border-stroke hover:bg-hov"}`}>
                <div className="flex w-full items-start justify-between">{t.icon}{t.chev && !edit && <span onClick={(e) => { e.stopPropagation(); t.chev!(); }} className="w-5 h-5 -mr-1 -mt-0.5 flex items-center justify-center rounded hover:bg-black/10"><ChevronRight size={14} /></span>}</div>
                <div className="leading-tight w-full"><div className="text-[12px] truncate">{t.label}</div>{t.sub && <div className="text-[10px] opacity-75 truncate">{t.sub}</div>}</div>
              </button>
              {edit && <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-solid border border-stroke2 flex items-center justify-center pointer-events-none"><PinI size={11} /></span>}
            </div>); })}
          {edit && hidden.length > 0 && <button className="h-[66px] rounded-md border border-dashed border-fg3 flex items-center justify-center gap-1 text-sm hover:bg-hov" onClick={() => setView("add")}>+ Add</button>}
        </div>
        <div className="flex items-center gap-3 mt-5"><Sun size={18} className="shrink-0" /><Slider value={s.brightness} min={10} onChange={(v) => s.update_({ brightness: v })} /></div>
        <div className="flex items-center gap-3 mt-3"><button onClick={() => s.update_({ muted: !s.muted })} aria-label="Mute" className="shrink-0 hover:text-accent">{s.muted || s.volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
          <div onPointerUp={() => beep("click")} className="flex-1"><Slider value={s.muted ? 0 : s.volume} onChange={(v) => s.update_({ volume: v, muted: false })} /></div>
          <button className="w-8 h-8 rounded-md hover:bg-hov flex items-center justify-center shrink-0" aria-label="Audio output" onClick={() => setView("audio")}><ChevronRight size={16} /></button></div>
        <div className="text-[11px] text-fg2 mt-1 ml-[30px]">{s.audioOut}</div>
      </>)}
      {view === "main" && (
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-stroke -mx-5 px-5 -mb-1">
          <div className="flex items-center gap-2 text-sm">{charging ? <BatteryCharging size={18} /> : <Battery size={18} />}{Math.round(level * 100)}%{s.batterySaver && <span className="text-[11px] text-fg2">· Battery saver</span>}</div>
          <div className="flex gap-1"><button aria-label="Edit quick settings" className={`w-9 h-9 rounded-md hover:bg-hov flex items-center justify-center ${edit ? "bg-hov text-accent" : ""}`} onClick={() => setEdit(!edit)}><Pencil size={16} /></button>
            <button aria-label="All settings" className="w-9 h-9 rounded-md hover:bg-hov flex items-center justify-center" onClick={() => { st().openSettings(); }}><Cog size={16} /></button></div>
        </div>)}
    </div>
  );
}
