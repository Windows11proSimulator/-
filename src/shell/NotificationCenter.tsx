import { useState } from "react";
import { BellOff, ChevronDown, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useOS } from "../os/store";
import { useSettings, useData, ymd } from "../os/settings";
import { AppIcon } from "../os/icons";
import { appName } from "../os/search";
import { timeAgo } from "../os/ui";
import { useNow } from "../os/hooks";

export function NotificationCenter() {
  const notifs = useOS((s) => s.notifs); const st = useOS.getState; const dnd = useSettings((s) => s.dnd); const upd = useSettings((s) => s.update_);
  const events = useData((d) => d.events); const now = useNow(30000);
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1)); const [sel, setSel] = useState(ymd(now)); const [open, setOpen] = useState(true);
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1); const start = new Date(first); start.setDate(1 - first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const evDays = new Set(events.map((e) => e.date)); const dayEvents = events.filter((e) => e.date === sel).sort((a, b) => a.start.localeCompare(b.start));
  return (
    <div className="flex flex-col text-fg" style={{ width: 380, maxWidth: "calc(100vw - 16px)", maxHeight: "calc(100vh - 76px)" }}>
      <div className="flex items-center justify-between px-4 pt-3 pb-2 shrink-0"><span className="font-semibold text-sm">Notifications</span>
        <div className="flex items-center gap-1">
          <button className={`w-8 h-8 rounded-md hover:bg-hov flex items-center justify-center ${dnd ? "text-accent bg-hov" : ""}`} title="Do not disturb" aria-label="Do not disturb" onClick={() => upd({ dnd: !dnd })}><BellOff size={16} /></button>
          {notifs.length > 0 && <button className="btn btn-ghost !min-h-7 text-xs" onClick={() => st().clearNotifs()}>Clear all</button>}</div></div>
      <div className="overflow-y-auto scroll px-3 shrink min-h-[90px]" style={{ maxHeight: 280 }}>
        {notifs.length === 0 ? <div className="text-center text-sm text-fg2 py-8">{dnd ? "Do not disturb is on" : "No new notifications"}</div> :
          notifs.map((n) => (
            <div key={n.id} className="card p-3 mb-2 group relative cursor-default hover:bg-hov" onClick={() => { st().setPanel(null); if (n.appId !== "system") st().launch(n.appId); st().removeNotif(n.id); }}>
              <div className="flex items-center gap-2 text-xs text-fg2 mb-1"><AppIcon id={n.appId} size={14} />{appName(n.appId)}<span className="ml-auto mr-5">{timeAgo(n.at)}</span></div>
              <div className="text-[13px] font-semibold">{n.title}</div><div className="text-[12px] text-fg2 mt-0.5">{n.body}</div>
              <button aria-label="Dismiss" className="absolute top-2 right-2 p-1 rounded hover:bg-hov opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); st().removeNotif(n.id); }}><X size={13} /></button>
            </div>))}
      </div>
      <div className="mt-1 border-t border-stroke bg-[color-mix(in_srgb,var(--text)_3%,transparent)] shrink-0 rounded-b-xl">
        <button className="w-full flex items-center justify-between px-4 h-11 text-sm hover:bg-hov" onClick={() => setOpen(!open)}><span>{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</span><ChevronDown size={16} className={`transition-transform ${open ? "" : "-rotate-90"}`} /></button>
        {open && (<div className="px-4 pb-3">
          <div className="flex items-center justify-between mb-1"><span className="text-sm font-semibold">{cursor.toLocaleDateString([], { month: "long", year: "numeric" })}</span>
            <div className="flex"><button aria-label="Previous month" className="w-8 h-8 hover:bg-hov rounded flex items-center justify-center" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft size={16} /></button>
              <button aria-label="Next month" className="w-8 h-8 hover:bg-hov rounded flex items-center justify-center" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight size={16} /></button></div></div>
          <div className="grid grid-cols-7 text-center text-[11px] text-fg2 mb-1">{["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <div key={d}>{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-y-0.5">
            {days.map((d) => { const k = ymd(d); const today = k === ymd(now); const isSel = k === sel; const other = d.getMonth() !== cursor.getMonth();
              return (<button key={k} onClick={() => setSel(k)} className={`h-9 mx-auto w-9 rounded-full text-[12px] relative flex items-center justify-center ${today ? "bg-accent text-[var(--accent-fg)]" : isSel ? "ring-2 ring-accent" : "hover:bg-hov"} ${other && !today ? "text-fg3" : ""}`}>{d.getDate()}
                {evDays.has(k) && <span className="absolute bottom-[3px] w-1 h-1 rounded-full" style={{ background: today ? "var(--accent-fg)" : "var(--accent)" }} />}</button>); })}
          </div>
          <div className="mt-2 border-t border-stroke pt-2">
            <div className="flex items-center justify-between text-xs text-fg2 mb-1"><span>{dayEvents.length ? `Events on ${new Date(sel + "T00:00").toLocaleDateString([], { month: "short", day: "numeric" })}` : "No events"}</span>
              <button className="flex items-center gap-1 text-accent hover:underline" onClick={() => { st().setPanel(null); st().launch("calendar", { date: sel, add: true }); }}><Plus size={12} />Add event</button></div>
            <div className="max-h-[70px] overflow-y-auto scroll">{dayEvents.map((e) => <div key={e.id} className="flex items-center gap-2 text-[12px] py-0.5"><span className="w-1 h-4 rounded" style={{ background: e.color }} /><span className="text-fg2 w-10">{e.start}</span><span className="truncate">{e.title}</span></div>)}</div>
          </div>
        </div>)}
      </div>
    </div>
  );
}
