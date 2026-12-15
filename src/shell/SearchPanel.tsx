import { useMemo, useState } from "react";
import { Globe, Search, Settings as Cog, Clock } from "lucide-react";
import { useOS } from "../os/store";
import { AppIcon, NodeIcon } from "../os/icons";
import { searchApps, searchSettings, searchFiles, installedApps } from "../os/search";
import { useFS, pathOf } from "../os/fs";
import { openNode } from "../os/actions";

function Row({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub?: string; onClick: () => void }) {
  return <button onClick={onClick} className="w-full flex items-center gap-3 px-3 py-2 rounded-md hoverable text-left">{icon}<div className="min-w-0"><div className="text-[13px] truncate">{title}</div>{sub && <div className="text-[11px] text-fg2 truncate">{sub}</div>}</div></button>;
}

export function SearchResults({ q, onDone, filter = "all" }: { q: string; onDone: () => void; filter?: string }) {
  const st = useOS.getState; const nodes = useFS((f) => f.nodes); // re-run when files change
  const apps = useMemo(() => searchApps(q), [q]); const sets = useMemo(() => searchSettings(q), [q]); const files = useMemo(() => searchFiles(q), [q, nodes]); // eslint-disable-line
  const best = apps[0] ? { kind: "App", icon: <AppIcon id={apps[0].id} size={32} />, title: apps[0].name, go: () => st().launch(apps[0].id) } : sets[0] ? { kind: "Settings", icon: <Cog size={28} />, title: sets[0].title, go: () => st().openSettings(sets[0].page) } : files[0] ? { kind: "File", icon: <NodeIcon node={files[0]} size={32} />, title: files[0].name, go: () => openNode(files[0]) } : null;
  const done = (f: () => void) => () => { onDone(); f(); };
  const show = (k: string) => filter === "all" || filter === k;
  return (
    <div className="pb-4">
      {filter === "all" && best && (<><div className="text-sm font-semibold mt-1 mb-1">Best match</div>
        <button onClick={done(best.go)} className="w-full flex items-center gap-4 p-3 rounded-lg border border-stroke hoverable text-left" style={{ background: "var(--card)" }}>{best.icon}<div><div className="text-sm">{best.title}</div><div className="text-xs text-fg2">{best.kind}</div></div></button></>)}
      {show("apps") && apps.length > 0 && <><div className="text-sm font-semibold mt-3 mb-1">Apps</div>{apps.slice(0, 6).map((a) => <Row key={a.id} icon={<AppIcon id={a.id} size={24} />} title={a.name} sub="App" onClick={done(() => st().launch(a.id))} />)}</>}
      {show("settings") && sets.length > 0 && <><div className="text-sm font-semibold mt-3 mb-1">Settings</div>{sets.slice(0, 6).map((x) => <Row key={x.page} icon={<Cog size={22} className="text-fg2" />} title={x.title} sub="System settings" onClick={done(() => st().openSettings(x.page))} />)}</>}
      {show("docs") && files.length > 0 && <><div className="text-sm font-semibold mt-3 mb-1">Documents & folders</div>{files.map((f) => <Row key={f.id} icon={<NodeIcon node={f} size={24} />} title={f.name} sub={pathOf(nodes, f.parent!)} onClick={done(() => openNode(f))} />)}</>}
      {show("web") && <><div className="text-sm font-semibold mt-3 mb-1">Search the web</div><Row icon={<Globe size={22} className="text-accent" />} title={`${q} — See web results`} sub="Opens Microsoft Edge (simulated search)" onClick={done(() => st().launch("edge", { url: `edge://search?q=${encodeURIComponent(q)}` }))} /></>}
      {filter !== "all" && filter !== "web" && !((filter === "apps" && apps.length) || (filter === "settings" && sets.length) || (filter === "docs" && files.length)) && <div className="text-sm text-fg3 text-center py-8">No results for “{q}”</div>}
      {filter === "all" && !best && <div className="text-xs text-fg3 pt-3">No local matches. Try searching the web below.</div>}
    </div>
  );
}

export function SearchPanel() {
  const [q, setQ] = useState(""); const [filter, setFilter] = useState("all"); const st = useOS.getState;
  const quick = ["Weather", "Today in history", "Top news", "Windows 11"];
  return (
    <div className="flex flex-col h-full text-fg">
      <div className="p-4 pb-2"><div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg2" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for apps, settings, and documents" className="w-full h-10 pl-10 pr-3 rounded-full border border-stroke text-[13px] outline-none focus:border-b-accent focus:border-b-2" style={{ background: "color-mix(in srgb, var(--text) 7%, transparent)" }}
          onKeyDown={(e) => { if (e.key === "Enter" && q.trim()) { const a = searchApps(q)[0]; if (a) { st().launch(a.id); st().setPanel(null); } else { st().launch("edge", { url: `edge://search?q=${encodeURIComponent(q)}` }); st().setPanel(null); } } }} /></div>
        <div className="flex gap-1 mt-3 text-[13px] overflow-x-auto">
          {[["all", "All"], ["apps", "Apps"], ["docs", "Documents"], ["settings", "Settings"], ["web", "Web"]].map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`px-3 h-7 rounded-full whitespace-nowrap ${filter === k ? "bg-accent text-[var(--accent-fg)]" : "hover:bg-hov"}`}>{l}</button>))}</div></div>
      <div className="flex-1 min-h-0 overflow-y-auto scroll px-4">
        {q.trim() ? <SearchResults q={q} filter={filter} onDone={() => st().setPanel(null)} /> : (<>
          <div className="text-sm font-semibold mt-2 mb-1 flex items-center gap-2"><Clock size={14} />Recent apps</div>
          {installedApps().slice(0, 6).map((a) => <Row key={a.id} icon={<AppIcon id={a.id} size={24} />} title={a.name} sub="App" onClick={() => { st().launch(a.id); st().setPanel(null); }} />)}
          <div className="text-sm font-semibold mt-4 mb-2">Quick searches</div>
          <div className="flex flex-wrap gap-2 pb-4">{quick.map((t) => <button key={t} className="px-3 h-8 rounded-full border border-stroke text-[13px] hover:bg-hov flex items-center gap-1.5" onClick={() => { st().launch("edge", { url: `edge://search?q=${encodeURIComponent(t)}` }); st().setPanel(null); }}><Search size={13} />{t}</button>)}</div></>)}
      </div>
    </div>
  );
}
