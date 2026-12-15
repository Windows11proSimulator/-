import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Lock, LogOut, Moon, Pin, PinOff, Power, RotateCw, Search, Settings as Cog, Trash2, Play, Pencil } from "lucide-react";
import { useOS, useIsMobile } from "../os/store";
import { useSettings } from "../os/settings";
import { useFS, isUnder, pathOf } from "../os/fs";
import { APPS } from "../os/registry";
import { AppIcon, Avatar, NodeIcon } from "../os/icons";
import { installedApps } from "../os/search";
import { openNode } from "../os/actions";
import { showMenu, timeAgo } from "../os/ui";
import { SearchResults } from "./SearchPanel";

export function StartMenu() {
  const s = useSettings(); const mobile = useIsMobile(); const st = useOS.getState; const nodes = useFS((f) => f.nodes); const user = useOS((o) => o.user);
  const [q, setQ] = useState(""); const [all, setAll] = useState(false); const [pop, setPop] = useState<"" | "user" | "power">("");
  const pinned = s.startPinned.filter((a) => APPS[a] && (APPS[a].system || s.installed.includes(a)));
  const recent = useMemo(() => Object.values(nodes).filter((n) => n.type === "file" && isUnder(nodes, n.id, "user")).sort((a, b) => (b.opened ?? b.modified) - (a.opened ?? a.modified)).slice(0, 6), [nodes]);
  const launch = (id: string) => { st().launch(id); st().setPanel(null); };
  const appMenu = (e: React.MouseEvent, id: string) => {
    const isP = s.startPinned.includes(id); const tb = s.taskbarPinned.includes(id);
    showMenu(e, [
      { label: "Open", icon: <Play size={14} />, onClick: () => launch(id) },
      isP ? { label: "Unpin from Start", icon: <PinOff size={14} />, onClick: () => s.update_({ startPinned: s.startPinned.filter((x) => x !== id) }) } : { label: "Pin to Start", icon: <Pin size={14} />, onClick: () => s.update_({ startPinned: [...s.startPinned, id] }) },
      tb ? { label: "Unpin from taskbar", icon: <PinOff size={14} />, onClick: () => s.update_({ taskbarPinned: s.taskbarPinned.filter((x) => x !== id) }) } : { label: "Pin to taskbar", icon: <Pin size={14} />, onClick: () => s.update_({ taskbarPinned: [...s.taskbarPinned, id] }) },
      ...(!APPS[id].system ? [{ sep: true }, { label: "Uninstall", icon: <Trash2 size={14} />, onClick: () => { s.update_({ installed: s.installed.filter((x) => x !== id), startPinned: s.startPinned.filter((x) => x !== id), taskbarPinned: s.taskbarPinned.filter((x) => x !== id) }); st().closeApp(id); st().notify({ appId: "store", title: "App uninstalled", body: `${APPS[id].name} was removed.` }); } }] : []),
    ]);
  };
  const letters = useMemo(() => { const g: Record<string, ReturnType<typeof installedApps>> = {}; const apps = installedApps().sort((a, b) => a.name.localeCompare(b.name)); apps.forEach((a) => { const l = /[a-z]/i.test(a.name[0]) ? a.name[0].toUpperCase() : /\d/.test(a.name[0]) ? "#" : a.name[0]; (g[l] ||= []).push(a); }); return Object.entries(g); }, [s.installed]); // eslint-disable-line

  return (
    <div className="flex flex-col h-full text-fg" onClick={() => pop && setPop("")}>
      <div className="px-8 pt-7 pb-3 shrink-0" style={{ padding: mobile ? "16px 16px 8px" : undefined }}>
        <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for apps, settings, and documents" autoFocus className="w-full h-10 pl-10 pr-3 rounded-full border border-stroke text-[13px] outline-none focus:border-b-accent focus:border-b-2" style={{ background: "color-mix(in srgb, var(--text) 7%, transparent)" }}
            onKeyDown={(e) => { if (e.key === "Enter" && q.trim()) { const a = installedApps().find((x) => x.name.toLowerCase().startsWith(q.toLowerCase())); if (a) launch(a.id); else { st().launch("edge", { url: `edge://search?q=${encodeURIComponent(q)}` }); st().setPanel(null); } } }} /></div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto scroll" style={{ padding: mobile ? "0 12px" : "0 32px" }}>
        {q.trim() ? <SearchResults q={q} onDone={() => st().setPanel(null)} /> : all ? (
          <div>
            <div className="flex items-center justify-between my-2"><span className="font-semibold text-sm">All apps</span><button className="btn btn-ghost !min-h-7 text-xs" onClick={() => setAll(false)}><ChevronLeft size={14} />Back</button></div>
            {letters.map(([l, list]) => (<div key={l}><div className="px-3 py-1 text-sm font-semibold text-accent mt-1">{l}</div>
              {list.map((a) => <div key={a.id} className="flex items-center gap-3 px-3 h-10 rounded-md hoverable cursor-default text-[13px]" onClick={() => launch(a.id)} onContextMenu={(e) => appMenu(e, a.id)}><AppIcon id={a.id} size={24} />{a.name}</div>)}</div>))}
          </div>
        ) : (<>
          <div className="flex items-center justify-between mb-2 mt-1"><span className="font-semibold text-sm">Pinned</span><button className="btn !min-h-7 text-xs" style={{ background: "var(--ctrl)" }} onClick={() => setAll(true)}>All<ChevronRight size={14} /></button></div>
          <div className="grid gap-y-1" style={{ gridTemplateColumns: `repeat(${mobile ? 4 : 6}, minmax(0, 1fr))` }}>
            {pinned.map((id) => (
              <button key={id} onClick={() => launch(id)} onContextMenu={(e) => appMenu(e, id)} className="flex flex-col items-center gap-1.5 py-2.5 rounded-md hoverable active:scale-95 transition-transform"><AppIcon id={id} size={32} /><span className="text-[12px] leading-tight text-center w-full truncate px-1">{APPS[id].name}</span></button>))}
          </div>
          {pinned.length === 0 && <div className="text-xs text-fg3 py-6 text-center">No pinned apps. Right-click an app in All apps to pin it.</div>}
          <div className="flex items-center justify-between mt-6 mb-2"><span className="font-semibold text-sm">Recommended</span><button className="btn !min-h-7 text-xs" style={{ background: "var(--ctrl)" }} onClick={() => { st().launch("explorer", { loc: "home" }); st().setPanel(null); }}>More<ChevronRight size={14} /></button></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-2 pb-4">
            {recent.map((n) => (
              <button key={n.id} onClick={() => { st().setPanel(null); openNode(n); }} className="flex items-center gap-3 px-3 py-2 rounded-md hoverable text-left" title={pathOf(nodes, n.parent!)}>
                <NodeIcon node={n} size={28} thumb /><div className="min-w-0"><div className="text-[13px] truncate">{n.name}</div><div className="text-[11px] text-fg2">{n.opened ? "Opened" : "Modified"} {timeAgo(n.opened ?? n.modified)}</div></div></button>))}
            {recent.length === 0 && <div className="text-xs text-fg3 col-span-2 py-4 text-center">Files you create or open will show up here.</div>}
          </div></>)}
      </div>
      <div className="h-[64px] shrink-0 flex items-center justify-between px-8 border-t border-stroke relative" style={{ background: "color-mix(in srgb, var(--text) 4%, transparent)", padding: mobile ? "0 16px" : undefined }}>
        <button className="flex items-center gap-3 px-3 py-1.5 rounded-md hoverable -ml-3" onClick={(e) => { e.stopPropagation(); setPop(pop === "user" ? "" : "user"); }}><Avatar avatar={user === "guest" ? "grad:5" : s.avatar} size={32} /><span className="text-[13px]">{user === "guest" ? "Guest" : s.userName}</span></button>
        <button className="w-10 h-10 rounded-md hoverable flex items-center justify-center" aria-label="Power" onClick={(e) => { e.stopPropagation(); setPop(pop === "power" ? "" : "power"); }}><Power size={18} /></button>
        {pop === "user" && <div className="menu absolute left-8 bottom-[60px]" onClick={(e) => e.stopPropagation()}>
          <div className="menu-item" onClick={() => { st().openSettings("accounts/info"); }}><Pencil size={14} />Change account settings</div>
          <div className="menu-item" onClick={() => st().lock()}><Lock size={14} />Lock</div><div className="menu-item" onClick={() => st().signOut()}><LogOut size={14} />Sign out</div>
          <div className="menu-sep" /><div className="menu-item" onClick={() => st().openSettings()}><Cog size={14} />Settings</div></div>}
        {pop === "power" && <div className="menu absolute right-6 bottom-[60px]" onClick={(e) => e.stopPropagation()}>
          <div className="menu-item" onClick={() => st().power("sleep")}><Moon size={14} />Sleep</div><div className="menu-item" onClick={() => st().power("shutdown")}><Power size={14} />Shut down</div><div className="menu-item" onClick={() => st().power("restart")}><RotateCw size={14} />Restart</div></div>}
      </div>
    </div>
  );
}
