import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from "lucide-react";
import type { AppProps } from "../os/types";
import { useData, ymd } from "../os/settings";
import type { CalEvent } from "../os/settings";
import { uid } from "../os/fs";

const COLORS = ["#0067c0", "#d13438", "#2ea84b", "#e8a317", "#8a5ad6", "#00a5a8"];
type Draft = Partial<CalEvent> & { date: string };

export default function Calendar({ props }: AppProps) {
  const events = useData((d) => d.events); const d = useData((x) => x.d); const today = ymd(new Date());
  const [cursor, setCursor] = useState(() => (props?.date ? new Date(props.date + "T12:00") : new Date())); const [view, setView] = useState<"month" | "week">("month");
  const [edit, setEdit] = useState<Draft | null>(props?.add ? { date: props.date || today, start: "09:00", end: "10:00", color: COLORS[0], title: "", notes: "" } : null);
  const byDay = useMemo(() => { const m: Record<string, CalEvent[]> = {}; events.forEach((e) => (m[e.date] ||= []).push(e)); Object.values(m).forEach((l) => l.sort((a, b) => a.start.localeCompare(b.start))); return m; }, [events]);
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1); const startM = new Date(first); startM.setDate(1 - first.getDay());
  const startW = new Date(cursor); startW.setDate(cursor.getDate() - cursor.getDay());
  const cells = Array.from({ length: view === "month" ? 42 : 7 }, (_, i) => { const x = new Date(view === "month" ? startM : startW); x.setDate(x.getDate() + i); return x; });
  const move = (n: number) => setCursor(view === "month" ? new Date(cursor.getFullYear(), cursor.getMonth() + n, 1) : new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + n * 7));
  const blank = (date: string): Draft => ({ date, start: "09:00", end: "10:00", color: COLORS[0], title: "", notes: "" });
  const save = () => { if (!edit || !edit.title?.trim()) return; const ev: CalEvent = { id: edit.id || uid(), title: edit.title.trim(), date: edit.date, start: edit.start || "09:00", end: edit.end || edit.start || "10:00", color: edit.color || COLORS[0], notes: edit.notes || "" }; d({ events: edit.id ? events.map((e) => (e.id === ev.id ? ev : e)) : [...events, ev] }); setEdit(null); };
  const upcoming = events.filter((e) => e.date + e.start >= today + new Date().toTimeString().slice(0, 5)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)).slice(0, 8);
  return (
    <div className="h-full flex bg-solid text-fg @container">
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center gap-2 px-4 h-14 shrink-0 border-b border-stroke flex-wrap">
          <button className="btn" onClick={() => setCursor(new Date())}>Today</button><button aria-label="Previous" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => move(-1)}><ChevronLeft size={18} /></button><button aria-label="Next" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => move(1)}><ChevronRight size={18} /></button>
          <h2 className="text-lg font-semibold flex-1 min-w-[140px]">{view === "month" ? cursor.toLocaleDateString([], { month: "long", year: "numeric" }) : `${cells[0].toLocaleDateString([], { month: "short", day: "numeric" })} – ${cells[6].toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`}</h2>
          <div className="flex rounded-md border border-stroke overflow-hidden text-[13px]">{(["month", "week"] as const).map((v) => <button key={v} className={`px-3 h-8 capitalize ${view === v ? "bg-accent text-[var(--accent-fg)]" : "hover:bg-hov"}`} onClick={() => setView(v)}>{v}</button>)}</div>
          <button className="btn btn-accent" onClick={() => setEdit(blank(ymd(cursor)))}><Plus size={14} />New event</button></div>
        <div className="grid grid-cols-7 text-center text-xs text-fg2 py-1.5 border-b border-stroke shrink-0">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => <div key={x}>{x}</div>)}</div>
        <div className="flex-1 min-h-0 grid grid-cols-7" style={{ gridTemplateRows: `repeat(${view === "month" ? 6 : 1}, minmax(0, 1fr))` }}>
          {cells.map((c) => { const k = ymd(c); const evs = byDay[k] || []; const other = view === "month" && c.getMonth() !== cursor.getMonth(); const max = view === "month" ? 3 : 20;
            return (<div key={k} onClick={() => setEdit(blank(k))} className={`border-r border-b border-stroke p-1 overflow-hidden cursor-default hover:bg-hov ${other ? "bg-[color-mix(in_srgb,var(--text)_3%,transparent)]" : ""}`}>
              <div className={`text-xs w-6 h-6 flex items-center justify-center rounded-full mb-0.5 ${k === today ? "bg-accent text-[var(--accent-fg)] font-semibold" : other ? "text-fg3" : ""}`}>{c.getDate()}</div>
              {evs.slice(0, max).map((e) => <button key={e.id} className="w-full text-left text-[11px] px-1.5 h-5 rounded mb-0.5 truncate text-white block" style={{ background: e.color }} onClick={(ev) => { ev.stopPropagation(); setEdit({ ...e }); }} title={`${e.start} ${e.title}`}>{e.start} {e.title}</button>)}
              {evs.length > max && <div className="text-[10px] text-fg2 px-1">+{evs.length - max} more</div>}</div>); })}
        </div></div>
      <div className="w-60 shrink-0 border-l border-stroke p-4 hidden @3xl:block overflow-y-auto scroll"><div className="font-semibold text-sm mb-3">Upcoming</div>{upcoming.length === 0 && <div className="text-xs text-fg3">No upcoming events.</div>}
        {upcoming.map((e) => <button key={e.id} className="w-full text-left flex gap-2 mb-3 hover:bg-hov rounded p-1" onClick={() => setEdit({ ...e })}><span className="w-1 rounded shrink-0" style={{ background: e.color }} /><span className="min-w-0"><div className="text-sm truncate">{e.title}</div><div className="text-xs text-fg2">{new Date(e.date + "T12:00").toLocaleDateString([], { month: "short", day: "numeric" })} · {e.start}–{e.end}</div></span></button>)}</div>
      {edit && <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onPointerDown={(e) => e.stopPropagation()}><div className="bg-mica border border-stroke2 rounded-lg p-5 w-[380px] max-w-full shadow-2xl">
        <div className="flex items-center mb-3"><span className="font-semibold flex-1">{edit.id ? "Edit event" : "New event"}</span><button aria-label="Close" className="p-1 rounded hover:bg-hov" onClick={() => setEdit(null)}><X size={16} /></button></div>
        <input autoFocus className="input mb-3" placeholder="Event title" value={edit.title || ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} onKeyDown={(e) => e.key === "Enter" && save()} />
        <div className="grid grid-cols-3 gap-2 mb-3 text-xs text-fg2"><label>Date<input type="date" className="input mt-1" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></label><label>Start<input type="time" className="input mt-1" value={edit.start} onChange={(e) => setEdit({ ...edit, start: e.target.value })} /></label><label>End<input type="time" className="input mt-1" value={edit.end} onChange={(e) => setEdit({ ...edit, end: e.target.value })} /></label></div>
        <div className="flex gap-2 mb-3">{COLORS.map((c) => <button key={c} aria-label={c} className={`w-7 h-7 rounded-full border-2 ${edit.color === c ? "border-fg" : "border-transparent"}`} style={{ background: c }} onClick={() => setEdit({ ...edit, color: c })} />)}</div>
        <textarea className="input !h-20 mb-4 resize-none" placeholder="Notes" value={edit.notes || ""} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />
        <div className="flex gap-2">{edit.id && <button className="btn" onClick={() => { d({ events: events.filter((e) => e.id !== edit.id) }); setEdit(null); }}><Trash2 size={14} />Delete</button>}<span className="flex-1" /><button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-accent" disabled={!edit.title?.trim()} onClick={save}>Save</button></div></div></div>}
    </div>
  );
}
