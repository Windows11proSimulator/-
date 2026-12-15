import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, Clock, ExternalLink, Globe, History as Hist, Home, Lock, Plus, RotateCw, Search, Star, Trash2, X, MoreHorizontal, Loader2, WifiOff } from "lucide-react";
import type { AppProps } from "../os/types";
import { useData } from "../os/settings";
import { useNow } from "../os/hooks";
import { showMenu } from "../os/ui";
import { useOS } from "../os/store";

interface Tab { id: number; hist: string[]; idx: number; nonce: number }
let tid = 1;
const NEW = "edge://newtab";
const normalize = (v: string): string => {
  const t = v.trim(); if (!t) return NEW;
  if (/^(https?|edge):\/\//i.test(t)) return t;
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/.test(t) && !/\s/.test(t)) return `https://${t}`;
  return `edge://search?q=${encodeURIComponent(t)}`;
};
const titleOf = (u: string): string => {
  if (u === NEW) return "New tab"; if (u.startsWith("edge://search")) return `${decodeURIComponent(new URLSearchParams(u.split("?")[1]).get("q") || "")} - Search`;
  if (u.startsWith("edge://wiki/")) return decodeURIComponent(u.slice(12)) + " - Wikipedia"; if (u === "edge://history") return "History"; if (u === "edge://favorites") return "Favorites";
  try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; }
};

function TitleSlot({ winId, children }: { winId: string; children: React.ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null); useLayoutEffect(() => setEl(document.getElementById(`tb-${winId}`)), [winId]);
  return el ? createPortal(children, el) : null;
}

const WIKI_SUGGEST = ["Windows 11", "Microsoft", "Computer", "Albert Einstein", "Solar System", "Python (programming language)", "Moon", "Tokyo"];
function NewTab({ go }: { go: (u: string) => void }) {
  const now = useNow(30000); const bm = useData((d) => d.bookmarks); const [q, setQ] = useState("");
  return (
    <div className="h-full overflow-y-auto scroll flex flex-col items-center pt-[10vh] px-4" style={{ background: "linear-gradient(160deg, color-mix(in srgb, var(--accent) 14%, var(--solid)), var(--solid))" }}>
      <div className="text-4xl font-light mb-1">{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div><div className="text-sm text-fg2 mb-6">{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div>
      <form className="w-full max-w-xl relative" onSubmit={(e) => { e.preventDefault(); go(normalize(q)); }}><Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-fg2" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the web or enter a web address" className="w-full h-12 rounded-full pl-12 pr-4 bg-solid border border-stroke2 shadow-md outline-none focus:border-accent text-[15px]" /></form>
      <div className="flex flex-wrap justify-center gap-3 mt-10 max-w-2xl">{bm.slice(0, 8).map((b) => <button key={b.url} onClick={() => go(b.url)} className="w-[104px] p-3 rounded-lg hover:bg-hov flex flex-col items-center gap-2"><span className="w-12 h-12 rounded-xl bg-solid border border-stroke flex items-center justify-center text-lg font-semibold text-accent shadow-sm">{b.title[0]}</span><span className="text-xs truncate w-full text-center">{b.title}</span></button>)}</div>
      <div className="mt-8 text-sm text-fg2">Explore Wikipedia</div><div className="flex flex-wrap justify-center gap-2 mt-2 max-w-2xl pb-8">{WIKI_SUGGEST.map((s) => <button key={s} onClick={() => go(`edge://wiki/${encodeURIComponent(s)}`)} className="px-3 h-8 rounded-full border border-stroke bg-solid text-[13px] hover:bg-hov">{s}</button>)}</div>
    </div>
  );
}

function Offline({ retry, what }: { retry: () => void; what: string }) { return <div className="h-full flex flex-col items-center justify-center gap-3 text-center p-6"><WifiOff size={40} className="text-fg3" /><div className="text-lg">Can't reach {what}</div><div className="text-sm text-fg2 max-w-sm">You may be offline, or the service is blocked in this environment. Check your connection and try again.</div><button className="btn btn-accent" onClick={retry}>Try again</button></div>; }

function SearchPage({ q, go }: { q: string; go: (u: string) => void }) {
  const [res, setRes] = useState<{ title: string; snippet: string; wordcount: number }[] | null>(null); const [err, setErr] = useState(false); const [n, setN] = useState(0);
  useEffect(() => { setRes(null); setErr(false); fetch(`https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=12&format=json&origin=*`).then((r) => r.json()).then((j) => setRes(j.query.search)).catch(() => setErr(true)); }, [q, n]);
  const clean = (h: string) => h.replace(/<span class="searchmatch">(.*?)<\/span>/g, "<b>$1</b>").replace(/<(?!\/?b>)[^>]*>/g, "");
  return (
    <div className="h-full overflow-y-auto scroll bg-solid"><div className="max-w-3xl mx-auto p-6">
      <div className="text-xs text-fg2 mb-1">Edge Search · results from Wikipedia (the only searchable source in this simulation)</div><h2 className="text-xl font-semibold mb-4">{q}</h2>
      {err ? <Offline what="Wikipedia" retry={() => setN(n + 1)} /> : !res ? <div className="flex items-center gap-2 text-fg2"><Loader2 className="animate-spin" size={16} />Searching…</div> : res.length === 0 ? <div className="text-fg2">No results found for “{q}”.</div> : res.map((r) => (
        <div key={r.title} className="mb-5"><button className="text-[17px] text-accent hover:underline text-left" onClick={() => go(`edge://wiki/${encodeURIComponent(r.title)}`)}>{r.title}</button><div className="text-xs text-[#2e7d32]">en.wikipedia.org › wiki › {r.title.replace(/ /g, "_")}</div><div className="text-sm text-fg2 selectable" dangerouslySetInnerHTML={{ __html: clean(r.snippet) + "…" }} /></div>))}
      <div className="mt-8 pt-4 border-t border-stroke text-sm text-fg2">Search elsewhere (opens in a real browser tab): {[["Bing", "https://www.bing.com/search?q="], ["DuckDuckGo", "https://duckduckgo.com/?q="], ["Google", "https://www.google.com/search?q="]].map(([n, u]) => <a key={n} className="text-accent hover:underline mr-3" href={u + encodeURIComponent(q)} target="_blank" rel="noopener noreferrer">{n}</a>)}</div></div></div>
  );
}

function WikiPage({ title, go }: { title: string; go: (u: string) => void }) {
  const [d, setD] = useState<{ title: string; text: string; img?: string } | null>(null); const [err, setErr] = useState(false); const [n, setN] = useState(0); const [q, setQ] = useState("");
  useEffect(() => { if (title === "Main Page") return; setD(null); setErr(false);
    fetch(`https://en.wikipedia.org/w/api.php?action=query&prop=extracts|pageimages&explaintext=1&piprop=thumbnail&pithumbsize=360&titles=${encodeURIComponent(title)}&redirects=1&format=json&origin=*`).then((r) => r.json()).then((j) => { const p: any = Object.values(j.query.pages)[0]; setD({ title: p.title, text: p.extract || "This page has no readable content.", img: p.thumbnail?.source }); }).catch(() => setErr(true)); }, [title, n]);
  if (title === "Main Page") return <div className="h-full overflow-y-auto scroll bg-solid"><div className="max-w-2xl mx-auto p-8 text-center"><div className="text-4xl font-serif mb-2">Wikipedia</div><div className="text-fg2 mb-6">The free encyclopedia (reader view)</div>
    <form onSubmit={(e) => { e.preventDefault(); go(normalize(q || "Wikipedia")); }} className="flex gap-2"><input className="input !h-10" placeholder="Search Wikipedia" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn btn-accent !h-10">Search</button></form>
    <div className="mt-6 flex flex-wrap gap-2 justify-center">{WIKI_SUGGEST.map((s) => <button key={s} className="px-3 h-8 rounded-full border border-stroke text-[13px] hover:bg-hov" onClick={() => go(`edge://wiki/${encodeURIComponent(s)}`)}>{s}</button>)}</div></div></div>;
  if (err) return <Offline what="Wikipedia" retry={() => setN(n + 1)} />; if (!d) return <div className="h-full flex items-center justify-center text-fg2 gap-2"><Loader2 className="animate-spin" size={16} />Loading…</div>;
  return (
    <div className="h-full overflow-y-auto scroll bg-solid"><article className="max-w-3xl mx-auto p-6 selectable">
      <div className="flex items-start gap-5"><div className="flex-1"><h1 className="text-3xl font-serif mb-1">{d.title}</h1><div className="text-xs text-fg2 mb-4">Reader view · text from Wikipedia (CC BY-SA)</div></div>{d.img && <img src={d.img} alt="" className="w-40 rounded border border-stroke hidden sm:block" />}</div>
      {d.text.split("\n").filter(Boolean).map((l, i) => { const h = /^(=+)\s*(.*?)\s*=+$/.exec(l); return h ? <h3 key={i} className={`font-serif mt-5 mb-2 border-b border-stroke ${h[1].length === 2 ? "text-xl" : "text-lg"}`}>{h[2]}</h3> : <p key={i} className="mb-3 leading-relaxed text-[15px]">{l}</p>; })}
      <a className="inline-flex items-center gap-1 text-accent hover:underline mt-4 text-sm" href={`https://en.wikipedia.org/wiki/${encodeURIComponent(d.title.replace(/ /g, "_"))}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={13} />Open the full article on wikipedia.org</a></article></div>
  );
}

function Frame({ url, reload }: { url: string; reload: number }) {
  const [loading, setLoading] = useState(true); const [slow, setSlow] = useState(false); const [hide, setHide] = useState(false);
  useEffect(() => { setLoading(true); setSlow(false); setHide(false); const t = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(t); }, [url, reload]);
  return (
    <div className="h-full flex flex-col bg-white relative">
      {!hide && <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 text-xs bg-[#fff4ce] text-[#3b3a39] border-b border-[#e8d98a]">{loading ? <Loader2 size={13} className="animate-spin" /> : <Globe size={13} />}<span className="flex-1">{slow || !loading ? "Many websites refuse to be shown inside another page. If this area stays blank, open the site in a real browser tab." : "Loading…"}</span><a href={url} target="_blank" rel="noopener noreferrer" className="underline flex items-center gap-1 font-medium"><ExternalLink size={12} />Open in a new tab</a><button aria-label="Dismiss" onClick={() => setHide(true)}><X size={13} /></button></div>}
      <iframe key={url + reload} src={url} title={url} className="flex-1 w-full border-0 bg-white" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox" onLoad={() => setLoading(false)} referrerPolicy="no-referrer" />
    </div>
  );
}

function ListPage({ kind, go }: { kind: "history" | "favorites"; go: (u: string) => void }) {
  const d = useData(); const items = kind === "history" ? d.history : d.bookmarks.map((b) => ({ ...b, at: 0 }));
  return (
    <div className="h-full overflow-y-auto scroll bg-solid"><div className="max-w-3xl mx-auto p-6"><div className="flex items-center mb-4"><h2 className="text-2xl font-semibold flex-1 capitalize">{kind}</h2>{kind === "history" && items.length > 0 && <button className="btn" onClick={() => d.d({ history: [] })}><Trash2 size={14} />Clear browsing data</button>}</div>
      {items.length === 0 && <div className="text-fg2">{kind === "history" ? "No browsing history yet." : "No favorites yet. Click the star in the address bar to add one."}</div>}
      {items.map((h, i) => <div key={h.url + i} className="flex items-center gap-3 px-3 h-11 rounded-md hover:bg-hov group"><Globe size={16} className="text-fg2" /><button className="flex-1 min-w-0 text-left" onClick={() => go(h.url)}><div className="text-sm truncate">{h.title || titleOf(h.url)}</div><div className="text-xs text-fg3 truncate">{h.url}</div></button>{kind === "history" && <span className="text-xs text-fg3">{new Date(h.at).toLocaleString()}</span>}<button aria-label="Remove" className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-hov" onClick={() => kind === "history" ? d.d({ history: d.history.filter((x) => x !== h) }) : d.d({ bookmarks: d.bookmarks.filter((x) => x.url !== h.url) })}><X size={14} /></button></div>)}</div></div>
  );
}

export default function Edge({ winId, props }: AppProps) {
  const [tabs, setTabs] = useState<Tab[]>([{ id: tid++, hist: [props?.url ? normalize(props.url) : NEW], idx: 0, nonce: 0 }]); const [active, setActive] = useState(tabs[0].id); const [addr, setAddr] = useState(""); const [focus, setFocus] = useState(false);
  const d = useData(); const st = useOS.getState; const tab = tabs.find((t) => t.id === active) || tabs[0]; const url = tab.hist[tab.idx]; const starred = d.bookmarks.some((b) => b.url === url);
  const upd = useCallback((id: number, f: (t: Tab) => Tab) => setTabs((ts) => ts.map((t) => (t.id === id ? f(t) : t))), []);
  const go = useCallback((u: string) => { upd(active, (t) => ({ ...t, hist: [...t.hist.slice(0, t.idx + 1), u], idx: t.idx + 1 })); if (u !== NEW) useData.getState().d({ history: [{ url: u, title: titleOf(u), at: Date.now() }, ...useData.getState().history.filter((h) => h.url !== u)].slice(0, 200) }); }, [active, upd]);
  useEffect(() => { if (!focus) setAddr(url === NEW ? "" : url.startsWith("edge://") && !url.startsWith("edge://search") && !url.startsWith("edge://wiki") ? url : url.startsWith("edge://search") ? new URLSearchParams(url.split("?")[1]).get("q") || "" : url.startsWith("edge://wiki/") ? "wikipedia: " + decodeURIComponent(url.slice(12)) : url); }, [url, focus]);
  useEffect(() => { st().setTitle(winId, `${titleOf(url)} - Microsoft Edge`); }, [url, winId]); // eslint-disable-line
  const newTab = (u = NEW) => { if (tabs.length >= 8) return; const t = { id: tid++, hist: [u], idx: 0, nonce: 0 }; setTabs([...tabs, t]); setActive(t.id); };
  const closeTab = (id: number) => { if (tabs.length === 1) return st().closeWin(winId); const i = tabs.findIndex((t) => t.id === id); const rest = tabs.filter((t) => t.id !== id); setTabs(rest); if (id === active) setActive(rest[Math.max(0, i - 1)].id); };
  const submit = () => { go(normalize(addr)); (document.activeElement as HTMLElement)?.blur(); };
  const toggleStar = () => d.d({ bookmarks: starred ? d.bookmarks.filter((b) => b.url !== url) : [...d.bookmarks, { title: titleOf(url), url }] });
  const page = useMemo(() => {
    if (url === NEW) return <NewTab go={go} />; if (url.startsWith("edge://search")) return <SearchPage key={url} q={new URLSearchParams(url.split("?")[1]).get("q") || ""} go={go} />;
    if (url.startsWith("edge://wiki/")) return <WikiPage key={url + tab.nonce} title={decodeURIComponent(url.slice(12))} go={go} />; if (url === "edge://history") return <ListPage kind="history" go={go} />; if (url === "edge://favorites") return <ListPage kind="favorites" go={go} />;
    if (url.startsWith("edge://")) return <div className="h-full flex flex-col items-center justify-center gap-2"><Globe size={40} className="text-fg3" /><div className="text-lg">This page isn't available</div><div className="text-sm text-fg2">{url}</div><button className="btn btn-accent" onClick={() => go(NEW)}>Go to the new tab page</button></div>;
    return <Frame url={url} reload={tab.nonce} />;
  }, [url, tab.nonce, go]);
  const secure = url.startsWith("https://");
  return (
    <div className="flex flex-col h-full bg-solid text-fg">
      <TitleSlot winId={winId}>
        <div className="flex items-end h-full gap-0.5 pl-1 overflow-x-auto" style={{ scrollbarWidth: "none" }} data-nodrag-none="">
          {tabs.map((t) => { const u = t.hist[t.idx]; const on = t.id === active; return (
            <div key={t.id} data-nodrag onClick={() => setActive(t.id)} className={`group flex items-center gap-2 pl-3 pr-1 h-[28px] min-w-[110px] max-w-[210px] flex-1 rounded-t-lg text-xs cursor-default ${on ? "bg-solid" : "hover:bg-hov"}`}>
              <Globe size={13} className="shrink-0 text-fg2" /><span className="truncate flex-1">{titleOf(u)}</span><button aria-label="Close tab" className="w-5 h-5 rounded hover:bg-hov flex items-center justify-center opacity-70 hover:opacity-100" onClick={(e) => { e.stopPropagation(); closeTab(t.id); }}><X size={12} /></button></div>); })}
          <button data-nodrag aria-label="New tab" className="w-7 h-7 mb-0.5 ml-0.5 rounded hover:bg-hov flex items-center justify-center shrink-0" onClick={() => newTab()}><Plus size={15} /></button>
          <div className="flex-1 min-w-[20px] h-full" />
        </div>
      </TitleSlot>
      <div className="flex items-center gap-1 px-2 h-10 shrink-0 border-b border-stroke">
        <button aria-label="Back" disabled={tab.idx === 0} className="w-8 h-8 rounded hover:bg-hov disabled:opacity-30 flex items-center justify-center" onClick={() => upd(active, (t) => ({ ...t, idx: t.idx - 1 }))}><ArrowLeft size={16} /></button>
        <button aria-label="Forward" disabled={tab.idx >= tab.hist.length - 1} className="w-8 h-8 rounded hover:bg-hov disabled:opacity-30 flex items-center justify-center" onClick={() => upd(active, (t) => ({ ...t, idx: t.idx + 1 }))}><ArrowRight size={16} /></button>
        <button aria-label="Refresh" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => upd(active, (t) => ({ ...t, nonce: t.nonce + 1 }))}><RotateCw size={15} /></button>
        <button aria-label="Home" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => go(NEW)}><Home size={16} /></button>
        <div className={`flex-1 min-w-0 h-8 rounded-full flex items-center gap-2 px-3 border ${focus ? "border-accent bg-solid" : "border-transparent bg-[color-mix(in_srgb,var(--text)_7%,transparent)]"}`}>
          {url === NEW || url.startsWith("edge://") ? <Search size={14} className="text-fg2 shrink-0" /> : <Lock size={13} className={secure ? "text-[#2e7d32] shrink-0" : "text-[#d13438] shrink-0"} />}
          <input value={addr} onChange={(e) => setAddr(e.target.value)} onFocus={(e) => { setFocus(true); e.target.select(); }} onBlur={() => setFocus(false)} onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") { setFocus(false); (e.target as HTMLElement).blur(); } }} placeholder="Search or enter web address" className="flex-1 min-w-0 bg-transparent outline-none text-[13px]" spellCheck={false} aria-label="Address bar" />
          <button aria-label={starred ? "Remove from favorites" : "Add to favorites"} onClick={toggleStar} disabled={url === NEW}><Star size={15} className={starred ? "text-[#e8a317]" : "text-fg2"} fill={starred ? "#e8a317" : "none"} /></button></div>
        <button aria-label="Favorites" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => go("edge://favorites")}><BookOpen size={16} /></button>
        <button aria-label="History" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => go("edge://history")}><Hist size={16} /></button>
        <button aria-label="Settings and more" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); showMenu({ clientX: r.right - 200, clientY: r.bottom + 2 }, [{ label: "New tab", icon: <Plus size={14} />, onClick: () => newTab() }, { label: "History", icon: <Clock size={14} />, onClick: () => go("edge://history") }, { label: "Favorites", icon: <Star size={14} />, onClick: () => go("edge://favorites") }, { sep: true }, { label: "Clear history", icon: <Trash2 size={14} />, onClick: () => d.d({ history: [] }) }, { label: "Browser settings (Windows Settings)", onClick: () => st().openSettings("apps/defaults") }]); }}><MoreHorizontal size={16} /></button>
      </div>
      {d.bookmarks.length > 0 && <div className="flex items-center gap-1 px-2 h-8 shrink-0 border-b border-stroke text-xs overflow-x-auto" style={{ scrollbarWidth: "none" }}>{d.bookmarks.map((b) => <button key={b.url} className="flex items-center gap-1.5 px-2 h-6 rounded hover:bg-hov shrink-0 max-w-[160px]" onClick={() => go(b.url)} onContextMenu={(e) => showMenu(e, [{ label: "Open in new tab", onClick: () => newTab(b.url) }, { label: "Delete", icon: <Trash2 size={13} />, onClick: () => d.d({ bookmarks: d.bookmarks.filter((x) => x.url !== b.url) }) }])}><Star size={12} className="text-[#e8a317] shrink-0" fill="#e8a317" /><span className="truncate">{b.title}</span></button>)}</div>}
      <div className="flex-1 min-h-0 relative">{page}</div>
    </div>
  );
}
