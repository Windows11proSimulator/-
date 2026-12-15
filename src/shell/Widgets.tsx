import { useEffect, useState } from "react";
import { Plus, RefreshCw, Search, Trash2, X, ExternalLink } from "lucide-react";
import { useData, useSettings, ymd, cityName } from "../os/settings";
import { useOS } from "../os/store";
import { useNow } from "../os/hooks";
import { geocode, toUnit, useWeather, wmo } from "../os/weather";
import { uid } from "../os/fs";

const W = ({ title, children, className = "", right }: { title: string; children: React.ReactNode; className?: string; right?: React.ReactNode }) => (
  <div className={`card p-3.5 flex flex-col min-h-0 ${className}`} style={{ background: "var(--card)" }}><div className="flex items-center justify-between mb-2"><span className="text-xs font-semibold text-fg2">{title}</span>{right}</div>{children}</div>
);

function WeatherW() {
  const { data, loading, reload, loc } = useWeather(); const d = useData((s) => s.d); const unit = loc.unit; const [q, setQ] = useState(""); const [res, setRes] = useState<{ city: string; lat: number; lon: number }[]>([]); const [searching, setSearching] = useState(false);
  const w = data && wmo(data.code);
  const doSearch = async () => { if (!q.trim()) return; setSearching(true); setRes(await geocode(q)); setSearching(false); };
  return (
    <W title="Weather" className="col-span-2" right={<div className="flex gap-1"><button className="text-xs px-2 rounded hover:bg-hov" onClick={() => d({ weather: { ...loc, unit: unit === "C" ? "F" : "C" } })}>°{unit === "C" ? "F" : "C"}</button><button aria-label="Refresh" className="p-1 rounded hover:bg-hov" onClick={reload}><RefreshCw size={13} className={loading ? "animate-spin" : ""} /></button></div>}>
      <div className="flex gap-1 mb-2 relative"><div className="relative flex-1"><Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-fg3" /><input className="input !pl-7 !min-h-7 !text-xs" placeholder="Change city…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && doSearch()} /></div><button className="btn !min-h-7 !px-2 text-xs" onClick={doSearch}>{searching ? "…" : "Go"}</button>
        {res.length > 0 && <div className="absolute top-8 inset-x-0 menu z-10 !min-w-0">{res.map((r) => <div key={r.city + r.lat} className="menu-item !h-8" onClick={() => { d({ weather: { ...loc, city: r.city, lat: r.lat, lon: r.lon } }); setRes([]); setQ(""); }}>{r.city}</div>)}</div>}</div>
      {!data ? <div className="text-sm text-fg2 py-6 text-center">Loading weather…</div> : (<>
        <div className="flex items-center gap-4"><span className="text-5xl">{w!.icon}</span><div><div className="text-3xl font-light">{toUnit(data.temp, unit)}°{unit}</div><div className="text-sm">{w!.label} · {loc.city}</div><div className="text-xs text-fg2">Feels {toUnit(data.feels, unit)}° · Humidity {data.humidity}% · Wind {Math.round(data.wind)} km/h</div></div></div>
        <div className="grid grid-cols-5 gap-1 mt-3 text-center text-xs">{data.daily.map((x) => <div key={x.day} className="rounded-md py-1.5 hover:bg-hov"><div className="text-fg2">{new Date(x.day + "T12:00").toLocaleDateString([], { weekday: "short" })}</div><div className="text-lg">{wmo(x.code).icon}</div><div>{toUnit(x.hi, unit)}°</div><div className="text-fg3">{toUnit(x.lo, unit)}°</div></div>)}</div>
        {data.sample && <div className="text-[11px] text-fg3 mt-2">Couldn't reach the weather service — showing sample data.</div>}</>)}
    </W>
  );
}

function CalendarW() {
  const now = useNow(60000); const events = useData((s) => s.events); const st = useOS.getState;
  const first = new Date(now.getFullYear(), now.getMonth(), 1); const blanks = first.getDay(); const dim = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); const ev = new Set(events.map((e) => e.date));
  const today = events.filter((e) => e.date === ymd(now)).sort((a, b) => a.start.localeCompare(b.start));
  return (
    <W title="Calendar" right={<button className="text-xs text-accent hover:underline" onClick={() => { st().setPanel(null); st().launch("calendar"); }}>Open</button>}>
      <div className="text-sm font-semibold mb-1">{now.toLocaleDateString([], { month: "long", year: "numeric" })}</div>
      <div className="grid grid-cols-7 text-center text-[10px] text-fg2">{"SMTWTFS".split("").map((d, i) => <div key={i}>{d}</div>)}</div>
      <div className="grid grid-cols-7 text-center text-[11px] gap-y-0.5">{Array.from({ length: blanks }).map((_, i) => <div key={"b" + i} />)}{Array.from({ length: dim }, (_, i) => i + 1).map((d) => { const k = ymd(new Date(now.getFullYear(), now.getMonth(), d)); return <div key={d} className={`h-6 flex items-center justify-center rounded-full relative ${d === now.getDate() ? "bg-accent text-[var(--accent-fg)]" : ""}`}>{d}{ev.has(k) && d !== now.getDate() && <span className="absolute bottom-0 w-1 h-1 rounded-full bg-accent" />}</div>; })}</div>
      <div className="mt-2 text-xs text-fg2">{today.length ? today.map((e) => `${e.start} ${e.title}`).join(" · ") : "No events today"}</div>
    </W>
  );
}

function ClockW() {
  const now = useNow(1000); const h24 = useSettings((s) => s.hour24); const wc = useData((s) => s.worldClocks).slice(0, 3);
  const s = now.getSeconds(), m = now.getMinutes(), h = now.getHours() % 12; const ang = (v: number, mx: number) => (v / mx) * 360;
  return (
    <W title="Clock">
      <div className="flex items-center gap-3">
        <svg width="84" height="84" viewBox="0 0 100 100" className="shrink-0"><circle cx="50" cy="50" r="47" fill="var(--solid)" stroke="var(--stroke2)" strokeWidth="2" />
          {Array.from({ length: 12 }).map((_, i) => <line key={i} x1="50" y1="8" x2="50" y2={i % 3 === 0 ? 16 : 12} stroke="var(--text2)" strokeWidth={i % 3 === 0 ? 2.5 : 1.2} transform={`rotate(${i * 30} 50 50)`} />)}
          <line x1="50" y1="50" x2="50" y2="28" stroke="var(--text)" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${ang(h + m / 60, 12)} 50 50)`} />
          <line x1="50" y1="50" x2="50" y2="16" stroke="var(--text)" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${ang(m + s / 60, 60)} 50 50)`} />
          <line x1="50" y1="56" x2="50" y2="12" stroke="var(--accent)" strokeWidth="1.2" transform={`rotate(${ang(s, 60)} 50 50)`} /><circle cx="50" cy="50" r="2.5" fill="var(--accent)" /></svg>
        <div className="text-xs min-w-0"><div className="text-xl font-light">{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !h24 })}</div>
          {wc.map((tz) => <div key={tz} className="flex justify-between gap-2 text-fg2"><span className="truncate">{cityName(tz)}</span><span>{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !h24, timeZone: tz })}</span></div>)}</div>
      </div>
    </W>
  );
}

function TodoW() {
  const todos = useData((s) => s.todos); const d = useData((s) => s.d); const [t, setT] = useState("");
  const add = () => { if (!t.trim()) return; d({ todos: [...todos, { id: uid(), text: t.trim(), done: false }] }); setT(""); };
  return (
    <W title={`To Do (${todos.filter((x) => !x.done).length} left)`} className="min-h-[190px]">
      <div className="flex gap-1 mb-2"><input className="input !min-h-7 !text-xs" placeholder="Add a task" value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} /><button aria-label="Add task" className="btn !min-h-7 !px-2" onClick={add}><Plus size={14} /></button></div>
      <div className="overflow-y-auto scroll flex-1 max-h-[150px]">{todos.length === 0 && <div className="text-xs text-fg3 py-3 text-center">All done! 🎉</div>}
        {todos.map((x) => <div key={x.id} className="group flex items-center gap-2 py-1 text-[13px]"><input type="checkbox" checked={x.done} className="accent-[var(--accent)]" onChange={() => d({ todos: todos.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) })} /><span className={`flex-1 truncate ${x.done ? "line-through text-fg3" : ""}`}>{x.text}</span><button aria-label="Delete task" className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-hov rounded" onClick={() => d({ todos: todos.filter((y) => y.id !== x.id) })}><Trash2 size={13} /></button></div>)}</div>
    </W>
  );
}
function NotesW() {
  const notes = useData((s) => s.notes); const d = useData((s) => s.d);
  return <W title="Notes" className="min-h-[190px]" right={notes && <button className="text-xs text-fg2 hover:text-fg" onClick={() => d({ notes: "" })}>Clear</button>}><textarea className="flex-1 min-h-[130px] w-full resize-none bg-transparent outline-none text-[13px] selectable" placeholder="Jot something down… (saved automatically)" value={notes} onChange={(e) => d({ notes: e.target.value })} /></W>;
}

interface Story { id: number; title: string; url?: string; score: number }
const SAMPLE: Story[] = [{ id: 1, title: "Windows 11 tips: master Snap Layouts and virtual desktops", score: 0 }, { id: 2, title: "How the Fluent Design System shapes modern interfaces", score: 0 }, { id: 3, title: "Why local-first apps are making a comeback", score: 0 }];
function NewsW() {
  const [stories, setStories] = useState<Story[] | null>(null); const [offline, setOffline] = useState(false); const st = useOS.getState;
  const load = async () => {
    setStories(null); setOffline(false);
    try { const ids: number[] = await (await fetch("https://hacker-news.firebaseio.com/v0/topstories.json")).json(); const items = await Promise.all(ids.slice(0, 6).map((i) => fetch(`https://hacker-news.firebaseio.com/v0/item/${i}.json`).then((r) => r.json()))); setStories(items.filter(Boolean)); }
    catch { setStories(SAMPLE); setOffline(true); }
  };
  useEffect(() => { void load(); }, []);
  return (
    <W title="Top stories · Hacker News" className="col-span-2" right={<button aria-label="Refresh news" className="p-1 rounded hover:bg-hov" onClick={load}><RefreshCw size={13} /></button>}>
      {!stories ? <div className="text-sm text-fg2 py-4 text-center">Loading headlines…</div> : stories.map((s) => (
        <button key={s.id} className="flex items-start gap-2 text-left py-1.5 px-1 rounded hover:bg-hov text-[13px] group" onClick={() => { st().setPanel(null); st().launch("edge", { url: s.url || `https://news.ycombinator.com/item?id=${s.id}` }); }}>
          <span className="flex-1">{s.title}</span>{s.score > 0 && <span className="text-[11px] text-fg3 shrink-0">▲ {s.score}</span>}<ExternalLink size={12} className="opacity-0 group-hover:opacity-60 mt-1 shrink-0" /></button>))}
      {offline && <div className="text-[11px] text-fg3 mt-1">Offline — showing sample headlines.</div>}
    </W>
  );
}

export function Widgets() {
  const now = useNow(60000); const name = useSettings((s) => s.userName); const h = now.getHours(); const st = useOS.getState;
  return (
    <div className="flex flex-col h-full text-fg">
      <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0"><div><div className="text-lg font-semibold">{h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"}, {name}</div><div className="text-xs text-fg2">{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div></div>
        <button aria-label="Close widgets" className="w-8 h-8 rounded-md hover:bg-hov flex items-center justify-center" onClick={() => st().setPanel(null)}><X size={16} /></button></div>
      <div className="flex-1 overflow-y-auto scroll px-4 pb-4"><div className="grid grid-cols-2 gap-3"><WeatherW /><CalendarW /><ClockW /><TodoW /><NotesW /><NewsW /></div></div>
    </div>
  );
}
