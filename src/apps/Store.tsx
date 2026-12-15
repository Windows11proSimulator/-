import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CheckCircle2, Download, Home, Gamepad2, LayoutGrid, Library, Search, Star, Trash2, RefreshCw } from "lucide-react";
import type { AppProps } from "../os/types";
import { APPS, appList } from "../os/registry";
import type { AppDef } from "../os/registry";
import { useSettings } from "../os/settings";
import { useOS } from "../os/store";
import { AppIcon } from "../os/icons";

const Stars = ({ v }: { v: number }) => <span className="inline-flex items-center gap-0.5 text-xs text-fg2"><Star size={12} fill="#e8a317" className="text-[#e8a317]" />{v.toFixed(1)}</span>;

export default function Store({ props }: AppProps) {
  const s = useSettings(); const st = useOS.getState; const [tab, setTab] = useState<"home" | "apps" | "games" | "library">("home"); const [q, setQ] = useState(""); const [detail, setDetail] = useState<string | null>(props?.open || null); const [prog, setProg] = useState<Record<string, number>>({}); const [upd, setUpd] = useState<"" | "checking" | "done">("");
  const timers = useRef<Record<string, any>>({}); useEffect(() => () => Object.values(timers.current).forEach(clearInterval), []);
  useEffect(() => { if (props?.open) setDetail(props.open); }, [props?.nonce]); // eslint-disable-line
  const installed = (a: AppDef) => a.system || s.installed.includes(a.id);
  const install = (a: AppDef) => { if (prog[a.id] !== undefined) return; setProg((p) => ({ ...p, [a.id]: 0 })); timers.current[a.id] = setInterval(() => setProg((p) => { const n = (p[a.id] ?? 0) + 7 + Math.random() * 9; if (n >= 100) { clearInterval(timers.current[a.id]); const { [a.id]: _d, ...rest } = p; void _d; useSettings.getState().update_({ installed: [...new Set([...useSettings.getState().installed, a.id])] }); st().notify({ appId: "store", title: `${a.name} installed`, body: "Ready to use. Find it in Start › All apps." }); return rest; } return { ...p, [a.id]: n }; }), 200); };
  const uninstall = (a: AppDef) => st().msg({ title: "Uninstall", icon: "question", message: `Uninstall ${a.name}?`, buttons: [{ label: "Uninstall", primary: true, onClick: () => { s.update_({ installed: s.installed.filter((x) => x !== a.id), startPinned: s.startPinned.filter((x) => x !== a.id), taskbarPinned: s.taskbarPinned.filter((x) => x !== a.id) }); st().closeApp(a.id); st().notify({ appId: "store", title: "App uninstalled", body: `${a.name} was removed.` }); } }, { label: "Cancel" }] });
  const Btn = ({ a, big }: { a: AppDef; big?: boolean }) => { const p = prog[a.id]; const cls = big ? "!px-8 !min-h-9" : "!min-h-7 !px-3 text-xs";
    if (p !== undefined) return <div className={`btn ${cls} pointer-events-none relative overflow-hidden`}><span className="absolute inset-y-0 left-0 bg-accent/30" style={{ width: `${p}%` }} />Installing {Math.round(p)}%</div>;
    if (installed(a)) return <div className="flex gap-1.5"><button className={`btn btn-accent ${cls}`} onClick={(e) => { e.stopPropagation(); st().launch(a.id); }}>Open</button>{!a.system && big && <button className={`btn ${cls}`} onClick={(e) => { e.stopPropagation(); uninstall(a); }}><Trash2 size={14} />Uninstall</button>}</div>;
    return <button className={`btn btn-accent ${cls}`} onClick={(e) => { e.stopPropagation(); install(a); }}><Download size={big ? 15 : 12} />Get</button>; };
  const all = appList().filter((a) => !a.system); const match = (a: AppDef) => (a.name + a.desc + a.category).toLowerCase().includes(q.toLowerCase());
  const list = (tab === "games" ? all.filter((a) => a.category === "Games") : tab === "apps" ? all.filter((a) => a.category !== "Games") : tab === "library" ? appList().filter(installed) : all).filter(match);
  const Card = ({ a }: { a: AppDef }) => <div onClick={() => setDetail(a.id)} className="card p-3 flex gap-3 hover:bg-hov cursor-default"><AppIcon id={a.id} size={52} /><div className="min-w-0 flex-1 flex flex-col"><div className="text-sm font-semibold truncate">{a.name}</div><div className="text-xs text-fg2 truncate">{a.category} · {a.publisher}</div><div className="mt-auto pt-2 flex items-center justify-between"><Stars v={a.rating} /><Btn a={a} /></div></div></div>;
  const d = detail ? APPS[detail] : null;
  const nav: [typeof tab, React.ReactNode, string][] = [["home", <Home size={18} />, "Home"], ["apps", <LayoutGrid size={18} />, "Apps"], ["games", <Gamepad2 size={18} />, "Gaming"], ["library", <Library size={18} />, "Library"]];
  const feat = APPS.minesweeper;
  return (
    <div className="h-full flex bg-mica text-fg">
      <div className="w-[68px] sm:w-[190px] shrink-0 p-2 flex flex-col gap-1">{nav.map(([k, i, l]) => <button key={k} onClick={() => { setTab(k); setDetail(null); }} className={`flex items-center gap-3 h-11 px-3 rounded-md text-[13px] relative ${tab === k && !detail ? "bg-hov" : "hover:bg-hov"}`}>{tab === k && !detail && <span className="absolute left-0 top-3 bottom-3 w-[3px] rounded bg-accent" />}<span className="text-accent">{i}</span><span className="hidden sm:inline">{l}</span></button>)}</div>
      <div className="flex-1 min-w-0 flex flex-col bg-solid rounded-tl-lg border-t border-l border-stroke">
        <div className="h-14 shrink-0 flex items-center px-5 gap-3">{detail && <button aria-label="Back" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => setDetail(null)}><ArrowLeft size={16} /></button>}<div className="relative flex-1 max-w-md mx-auto"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg2" /><input className="input !rounded-full !pl-9" placeholder="Search apps, games and more" value={q} onChange={(e) => { setQ(e.target.value); setDetail(null); if (tab === "home" || tab === "library") setTab(q ? tab : "apps"); }} /></div></div>
        <div className="flex-1 overflow-y-auto scroll px-5 pb-6">
          {d ? (<div className="max-w-3xl mx-auto"><div className="flex gap-5 items-center mb-5"><AppIcon id={d.id} size={96} /><div className="flex-1 min-w-0"><h1 className="text-2xl font-semibold">{d.name}</h1><div className="text-sm text-accent">{d.publisher}</div><div className="text-xs text-fg2 mt-1 flex items-center gap-3"><Stars v={d.rating} /><span>{d.category}</span><span>{d.size}</span></div><div className="mt-3"><Btn a={d} big /></div></div></div>
            <div className="card p-4 mb-3"><div className="font-semibold mb-1">Description</div><div className="text-sm text-fg2">{d.desc}</div></div><div className="card p-4 text-sm text-fg2"><div className="font-semibold text-fg mb-1">About this simulated app</div>This app is part of the Windows 11 web simulation. “Installing” it only adds it to your simulated PC (saved in this browser) — nothing is downloaded to your real computer.</div></div>) :
          tab === "home" && !q ? (<>
            <div className="rounded-xl p-8 mb-6 text-white flex items-center gap-6 relative overflow-hidden" style={{ background: "linear-gradient(120deg, #0f2b5c, #2b6fd6 55%, #6f4ad6)" }}><div className="flex-1 z-10"><div className="text-xs uppercase tracking-wider opacity-80">Featured game</div><div className="text-3xl font-semibold my-1">{feat.name}</div><div className="text-sm opacity-90 max-w-sm mb-4">{feat.desc}</div><div className="flex gap-2"><Btn a={feat} big /><button className="btn !min-h-9" style={{ background: "rgba(255,255,255,.2)", color: "#fff", borderColor: "transparent" }} onClick={() => setDetail(feat.id)}>Details</button></div></div><div className="hidden sm:block z-10"><AppIcon id={feat.id} size={110} /></div></div>
            <div className="font-semibold mb-3">Top free apps</div><div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>{all.filter((a) => a.category !== "Games").map((a) => <Card key={a.id} a={a} />)}</div>
            <div className="font-semibold mb-3">Games</div><div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>{all.filter((a) => a.category === "Games").map((a) => <Card key={a.id} a={a} />)}</div></>) :
          (<div className="max-w-5xl mx-auto">{tab === "library" && <div className="flex items-center mb-4"><span className="font-semibold flex-1">Installed ({list.length})</span><button className="btn" onClick={() => { setUpd("checking"); setTimeout(() => { setUpd("done"); st().notify({ appId: "store", title: "Microsoft Store", body: "All your apps are up to date." }); }, 1800); }}><RefreshCw size={14} className={upd === "checking" ? "animate-spin" : ""} />{upd === "checking" ? "Checking…" : "Get updates"}</button></div>}
            {tab === "library" && upd === "done" && <div className="flex items-center gap-2 text-sm text-[#2ea84b] mb-3"><CheckCircle2 size={16} />Your apps are up to date.</div>}
            <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))" }}>{list.map((a) => <Card key={a.id} a={a} />)}</div>{list.length === 0 && <div className="text-center text-fg3 py-16">No apps found.</div>}</div>)}
        </div>
      </div>
    </div>
  );
}
