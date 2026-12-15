import { useState } from "react";
import { AlarmClock, Globe, Pause, Play, Plus, RotateCcw, Flag, Timer as TimerI, Trash2, Watch, X } from "lucide-react";
import type { AppProps } from "../os/types";
import { useData, useSettings, CITIES, cityName } from "../os/settings";
import { useClock, swElapsed } from "../os/clockStore";
import { useNow } from "../os/hooks";
import { Toggle } from "../os/ui";
import { uid } from "../os/fs";

const p2 = (n: number) => String(Math.floor(n)).padStart(2, "0");
const hms = (s: number) => `${p2(s / 3600)}:${p2((s % 3600) / 60)}:${p2(s % 60)}`;

function Stopwatch() {
  const sw = useClock((s) => s.sw); const a = useClock.getState; useNow(50); const t = swElapsed(sw); const f = (ms: number) => `${p2(ms / 3600000)}:${p2((ms / 60000) % 60)}:${p2((ms / 1000) % 60)}.${p2((ms % 1000) / 10)}`;
  return (<div className="h-full flex flex-col items-center p-6"><div className="text-6xl font-light tabular-nums mt-6 mb-8">{f(t)}</div>
    <div className="flex gap-3"><button className="btn btn-accent !px-6 !min-h-10" onClick={() => (sw.running ? a().swPause() : a().swStart())}>{sw.running ? <><Pause size={16} />Pause</> : <><Play size={16} />{sw.acc ? "Resume" : "Start"}</>}</button>
      <button className="btn !min-h-10" disabled={!sw.running} onClick={() => a().swLap()}><Flag size={15} />Lap</button><button className="btn !min-h-10" disabled={!sw.acc && !sw.running} onClick={() => a().swReset()}><RotateCcw size={15} />Reset</button></div>
    <div className="w-full max-w-md mt-8 overflow-y-auto scroll flex-1">{[...sw.laps].reverse().map((l, i, arr) => { const n = arr.length - i; const prev = sw.laps[n - 2] || 0; return <div key={n} className="flex justify-between px-4 h-10 items-center border-b border-stroke text-sm tabular-nums"><span className="text-fg2">Lap {n}</span><span>+{f(l - prev)}</span><span>{f(l)}</span></div>; })}</div></div>);
}

function Timer() {
  const t = useClock((s) => s.timer); const a = useClock.getState; useNow(250); const left = t.running && t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.left; const pct = t.total ? left / t.total : 0; const [h, setH] = useState(0); const [m, setM] = useState(5); const [s, setS] = useState(0);
  const R = 90; const C = 2 * Math.PI * R; const presets: [string, number][] = [["1 min", 60], ["5 min", 300], ["10 min", 600], ["15 min", 900], ["30 min", 1800], ["1 hour", 3600]];
  return (<div className="h-full flex flex-col items-center overflow-y-auto scroll p-6">
    <div className="relative w-[220px] h-[220px] my-2"><svg viewBox="0 0 220 220" className="w-full h-full -rotate-90"><circle cx="110" cy="110" r={R} fill="none" stroke="color-mix(in srgb, var(--text) 14%, transparent)" strokeWidth="8" /><circle cx="110" cy="110" r={R} fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: "stroke-dashoffset .3s linear" }} /></svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><div className="text-4xl font-light tabular-nums">{hms(left)}</div><div className="text-xs text-fg2 mt-1">{left === 0 && !t.running ? "Time's up!" : t.label}</div></div></div>
    <div className="flex gap-3 mb-6"><button className="btn btn-accent !px-6 !min-h-10" disabled={left === 0} onClick={() => (t.running ? a().tPause() : a().tStart())}>{t.running ? <><Pause size={16} />Pause</> : <><Play size={16} />Start</>}</button><button className="btn !min-h-10" onClick={() => a().tReset()}><RotateCcw size={15} />Reset</button></div>
    <div className="card p-4 w-full max-w-md"><div className="text-sm font-semibold mb-2">Set timer</div><div className="flex items-center gap-2 mb-3">{[["h", h, setH, 23], ["m", m, setM, 59], ["s", s, setS, 59]].map(([l, v, f, mx]: any) => <label key={l} className="flex items-center gap-1 text-xs"><input type="number" min={0} max={mx} value={v} onChange={(e) => f(Math.max(0, Math.min(mx, Number(e.target.value) || 0)))} className="input !w-16 text-center" />{l}</label>)}<button className="btn btn-accent ml-auto" onClick={() => { const sec = h * 3600 + m * 60 + s; if (sec > 0) a().tSet(sec); }}>Set</button></div>
      <div className="flex flex-wrap gap-2">{presets.map(([l, v]) => <button key={l} className="px-3 h-8 rounded-full border border-stroke text-[13px] hover:bg-hov" onClick={() => a().tSet(v, l)}>{l}</button>)}</div></div></div>);
}

function Alarms() {
  const alarms = useData((d) => d.alarms); const d = useData((x) => x.d); const [edit, setEdit] = useState<null | { id?: string; time: string; label: string; days: number[] }>(null); const h24 = useSettings((s) => s.hour24);
  const save = () => { if (!edit) return; d({ alarms: edit.id ? alarms.map((a) => (a.id === edit.id ? { ...a, ...edit, on: true } as any : a)) : [...alarms, { id: uid(), time: edit.time, label: edit.label, days: edit.days, on: true }] }); setEdit(null); };
  const dn = ["S", "M", "T", "W", "T", "F", "S"];
  return (<div className="h-full overflow-y-auto scroll p-4 max-w-xl mx-auto"><div className="flex items-center mb-3"><span className="font-semibold flex-1">Alarms</span><button className="btn btn-accent" onClick={() => setEdit({ time: "07:00", label: "Alarm", days: [] })}><Plus size={14} />Add</button></div>
    {alarms.length === 0 && <div className="text-fg3 text-sm text-center py-10">No alarms. Alarms ring (sound + notification) while the simulation is running.</div>}
    {alarms.map((a) => { const [hh, mm] = a.time.split(":").map(Number); const disp = h24 ? a.time : `${hh % 12 || 12}:${p2(mm)} ${hh < 12 ? "AM" : "PM"}`; return (
      <div key={a.id} className="card flex items-center gap-3 px-4 py-3 mb-2"><button className="flex-1 text-left" onClick={() => setEdit({ id: a.id, time: a.time, label: a.label, days: a.days })}><div className="text-3xl font-light">{disp}</div><div className="text-xs text-fg2">{a.label} · {a.days.length ? a.days.map((x) => "SMTWTFS"[x]).join(" ") : "Once"}</div></button>
        <Toggle on={a.on} onChange={(v) => d({ alarms: alarms.map((x) => (x.id === a.id ? { ...x, on: v } : x)) })} label="Alarm on" /><button aria-label="Delete alarm" className="p-1.5 rounded hover:bg-hov" onClick={() => d({ alarms: alarms.filter((x) => x.id !== a.id) })}><Trash2 size={15} /></button></div>); })}
    {edit && <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onPointerDown={(e) => e.stopPropagation()}><div className="bg-mica border border-stroke2 rounded-lg p-5 w-[320px] shadow-2xl"><div className="font-semibold mb-3">{edit.id ? "Edit alarm" : "Add alarm"}</div>
      <input type="time" className="input !text-2xl !h-14 text-center mb-3" value={edit.time} onChange={(e) => setEdit({ ...edit, time: e.target.value })} /><input className="input mb-3" placeholder="Alarm name" value={edit.label} onChange={(e) => setEdit({ ...edit, label: e.target.value })} />
      <div className="flex gap-1 mb-4">{dn.map((l, i) => <button key={i} className={`w-9 h-9 rounded-full text-sm border ${edit.days.includes(i) ? "bg-accent text-[var(--accent-fg)] border-transparent" : "border-stroke hover:bg-hov"}`} onClick={() => setEdit({ ...edit, days: edit.days.includes(i) ? edit.days.filter((x) => x !== i) : [...edit.days, i] })}>{l}</button>)}</div>
      <div className="flex justify-end gap-2"><button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-accent" disabled={!edit.time} onClick={save}>Save</button></div></div></div>}</div>);
}

function World() {
  const wc = useData((x) => x.worldClocks); const d = useData((x) => x.d); const now = useNow(1000); const h24 = useSettings((s) => s.hour24); const [add, setAdd] = useState("");
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone; const offs = (tz: string) => { const f = (z?: string) => new Date(now.toLocaleString("en-US", { timeZone: z })).getTime(); return Math.round((f(tz) - f(undefined)) / 3600000 * 10) / 10; };
  return (<div className="h-full overflow-y-auto scroll p-4 max-w-xl mx-auto"><div className="card p-5 mb-4 text-center"><div className="text-xs text-fg2">Local time · {local}</div><div className="text-5xl font-light my-1 tabular-nums">{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: !h24 })}</div><div className="text-sm text-fg2">{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div></div>
    {wc.map((tz) => { const o = offs(tz); return <div key={tz} className="card flex items-center px-4 py-3 mb-2 group"><div className="flex-1"><div className="text-[15px]">{cityName(tz)}</div><div className="text-xs text-fg2">{o === 0 ? "Same time" : `${Math.abs(o)} h ${o > 0 ? "ahead" : "behind"}`} · {now.toLocaleDateString([], { weekday: "short", timeZone: tz })}</div></div><div className="text-3xl font-light tabular-nums">{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !h24, timeZone: tz })}</div><button aria-label="Remove" className="ml-3 p-1.5 rounded hover:bg-hov opacity-0 group-hover:opacity-100" onClick={() => d({ worldClocks: wc.filter((z) => z !== tz) })}><X size={14} /></button></div>; })}
    <div className="flex gap-2 mt-4"><select className="input" value={add} onChange={(e) => setAdd(e.target.value)}><option value="">Add a city…</option>{CITIES.filter(([, z]) => !wc.includes(z)).map(([n, z]) => <option key={z} value={z}>{n}</option>)}</select><button className="btn btn-accent" disabled={!add} onClick={() => { d({ worldClocks: [...wc, add] }); setAdd(""); }}><Plus size={14} />Add</button></div></div>);
}

export default function Clock(_: AppProps) {
  const [tab, setTab] = useState<"timer" | "sw" | "alarm" | "world">("world"); const running = useClock((s) => s.timer.running || s.sw.running);
  const nav: [typeof tab, React.ReactNode, string][] = [["timer", <TimerI size={18} />, "Timer"], ["sw", <Watch size={18} />, "Stopwatch"], ["alarm", <AlarmClock size={18} />, "Alarm"], ["world", <Globe size={18} />, "World clock"]];
  return (<div className="h-full flex bg-mica text-fg"><div className="w-44 shrink-0 p-2 border-r border-stroke hidden min-[560px]:block">{nav.map(([k, i, l]) => <button key={k} onClick={() => setTab(k)} className={`w-full flex items-center gap-3 h-10 px-3 rounded-md text-[13px] relative ${tab === k ? "bg-hov" : "hover:bg-hov"}`}>{tab === k && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded bg-accent" />}{i}{l}{k === "timer" || k === "sw" ? running && <span className="ml-auto w-2 h-2 rounded-full bg-accent" /> : null}</button>)}</div>
    <div className="flex-1 min-w-0 flex flex-col"><div className="min-[560px]:hidden flex border-b border-stroke">{nav.map(([k, i, l]) => <button key={k} aria-label={l} onClick={() => setTab(k)} className={`flex-1 h-10 flex items-center justify-center ${tab === k ? "text-accent border-b-2 border-accent" : ""}`}>{i}</button>)}</div>
      <div className="flex-1 min-h-0 bg-solid">{tab === "timer" ? <Timer /> : tab === "sw" ? <Stopwatch /> : tab === "alarm" ? <Alarms /> : <World />}</div></div></div>);
}
