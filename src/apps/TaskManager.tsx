import { useEffect, useRef, useState } from "react";
import { Activity, Gauge, ListChecks, Play, Rocket, X } from "lucide-react";
import type { AppProps } from "../os/types";
import { useOS } from "../os/store";
import { useSettings } from "../os/settings";
import { APPS } from "../os/registry";
import { AppIcon } from "../os/icons";
import { Bar, Tog } from "./settings/ui";

const BG: [string, number, number][] = [["System", 0.3, 24], ["Desktop Window Manager", 1.1, 96], ["Windows Explorer (shell)", 0.6, 88], ["Runtime Broker", 0.1, 21], ["Service Host: Windows Update", 0.0, 34], ["Antimalware Service Executable", 0.4, 142], ["Search indexer", 0.2, 44], ["Widgets service", 0.2, 63]];
const BASE_MEM: Record<string, number> = { explorer: 92, edge: 312, notepad: 28, calc: 34, paint: 64, photos: 88, clock: 31, calendar: 52, terminal: 41, settings: 74, store: 96, taskmgr: 46, props: 8 };
const N = 60;

function Spark({ data, color, h = 60, fill = true }: { data: number[]; color: string; h?: number; fill?: boolean }) {
  const pts = data.map((v, i) => `${(i / (N - 1)) * 100},${h - (Math.min(100, v) / 100) * h}`).join(" ");
  return <svg viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" className="w-full h-full"><polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />{fill && <polygon points={`0,${h} ${pts} 100,${h}`} fill={color} opacity=".15" />}</svg>;
}

export default function TaskManager(_: AppProps) {
  const wins = useOS((s) => s.windows); const st = useOS.getState; const settings = useSettings();
  const [tab, setTab] = useState<"proc" | "perf" | "start">("proc"); const [selId, setSelId] = useState<string | null>(null); const [perf, setPerf] = useState<"cpu" | "mem" | "disk" | "net">("cpu");
  const [hist, setHist] = useState({ cpu: Array(N).fill(2), mem: Array(N).fill(40), disk: Array(N).fill(1), net: Array(N).fill(0) });
  const per = useRef<Record<string, { cpu: number; disk: number; net: number }>>({}); const [, tick] = useState(0); const start = useRef(performance.now());
  const wref = useRef(wins); wref.current = wins;
  useEffect(() => {
    const t = setInterval(() => {
      const ws = Object.values(wref.current); let total = 2 + Math.random() * 3;
      [...ws.map((w) => w.id), ...BG.map((b) => b[0])].forEach((k) => { const p = (per.current[k] ||= { cpu: 0, disk: 0, net: 0 }); const bg = BG.find((b) => b[0] === k); p.cpu = Math.max(0, Math.min(40, p.cpu * 0.6 + Math.random() * (bg ? 1.5 : 4) * (bg ? bg[1] : 1))); p.disk = Math.random() < 0.15 ? Math.random() * 2 : p.disk * 0.5; p.net = k.includes("edge") || Math.random() < 0.05 ? Math.random() * 1.5 : p.net * 0.5; total += p.cpu; });
      const mem = Math.min(95, 32 + ws.length * 2.5 + Math.random() * 1.5);
      setHist((h) => ({ cpu: [...h.cpu.slice(1), Math.min(100, total)], mem: [...h.mem.slice(1), mem], disk: [...h.disk.slice(1), Math.random() < 0.3 ? Math.random() * 12 : Math.random() * 2], net: [...h.net.slice(1), Math.random() < 0.4 ? Math.random() * 30 : Math.random() * 3] })); tick((x) => x + 1);
    }, 1000); return () => clearInterval(t);
  }, []);
  const list = Object.values(wins).filter((w) => w.appId !== "props");
  const heat = (v: number, max = 30) => ({ background: `color-mix(in srgb, #e8a317 ${Math.min(60, (v / max) * 60)}%, transparent)` });
  const mem = (appId: string, id: string) => Math.round((BASE_MEM[appId] || 40) + (id.charCodeAt(0) % 9) * 3 + (per.current[id]?.cpu || 0));
  const total = list.reduce((a, w) => a + mem(w.appId, w.id), 0) + BG.reduce((a, b) => a + b[2], 0);
  const endTask = () => { if (!selId) return; const w = wins[selId]; if (w) { st().forceClose(selId); setSelId(null); st().notify({ appId: "taskmgr", title: "Task ended", body: `${APPS[w.appId]?.name || "App"} was closed.` }); } else st().msg({ title: "Task Manager", icon: "error", message: "Access denied. This is a protected simulated system process and can't be ended.", buttons: [{ label: "OK", primary: true }] }); };
  const cpu = hist.cpu[N - 1], memP = hist.mem[N - 1];
  const nav: [typeof tab, React.ReactNode, string][] = [["proc", <ListChecks size={18} />, "Processes"], ["perf", <Gauge size={18} />, "Performance"], ["start", <Rocket size={18} />, "Startup apps"]];
  const Row = ({ id, name, icon, cpu: c, memory, disk, net, sub }: { id: string; name: string; icon?: React.ReactNode; cpu: number; memory: number; disk: number; net: number; sub?: boolean }) => (
    <div onClick={() => setSelId(id)} className={`grid items-center h-8 px-3 text-[13px] whitespace-nowrap cursor-default ${selId === id ? "tile-sel" : "hover:bg-hov"}`} style={{ gridTemplateColumns: "minmax(180px,1fr) 70px 90px 90px 90px" }}><span className={`flex items-center gap-2 truncate ${sub ? "" : ""}`}>{icon}{name}</span>
      <span className="text-right px-2 h-full flex items-center justify-end" style={heat(c, 25)}>{c.toFixed(1)}%</span><span className="text-right px-2 h-full flex items-center justify-end" style={heat(memory, 400)}>{memory.toFixed(1)} MB</span><span className="text-right px-2 h-full flex items-center justify-end" style={heat(disk, 3)}>{disk.toFixed(1)} MB/s</span><span className="text-right px-2 h-full flex items-center justify-end" style={heat(net, 3)}>{net.toFixed(1)} Mbps</span></div>
  );
  const pdata = { cpu: ["CPU", hist.cpu, "#2b88f0", `${cpu.toFixed(0)}%`], mem: ["Memory", hist.mem, "#8a5ad6", `${(memP * 0.16).toFixed(1)}/16 GB (${memP.toFixed(0)}%)`], disk: ["Disk 0 (C:)", hist.disk, "#2ea84b", `${hist.disk[N - 1].toFixed(0)}%`], net: ["Wi-Fi", hist.net, "#d4691e", `${(hist.net[N - 1] / 3).toFixed(1)} Mbps`] } as const;
  const up = Math.floor((performance.now() - start.current) / 1000) + 3600; const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className="h-full flex bg-mica text-fg">
      <div className="w-12 shrink-0 flex flex-col items-center gap-1 pt-2 border-r border-stroke">{nav.map(([k, ic, l]) => <button key={k} title={l} aria-label={l} onClick={() => setTab(k)} className={`w-10 h-10 rounded-md flex items-center justify-center relative ${tab === k ? "bg-hov" : "hover:bg-hov"}`}>{tab === k && <span className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded bg-accent" />}{ic}</button>)}</div>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-12 shrink-0 flex items-center px-4 gap-2 border-b border-stroke"><span className="font-semibold text-[15px] flex-1">{tab === "proc" ? "Processes" : tab === "perf" ? "Performance" : "Startup apps"}</span>
          {tab === "proc" && <><button className="btn" onClick={() => st().setRun(true)}><Play size={13} />Run new task</button><button className="btn" disabled={!selId} onClick={endTask}><X size={13} />End task</button></>}</div>
        {tab === "proc" && (<div className="flex-1 min-h-0 flex flex-col bg-solid"><div className="grid text-xs px-3 h-14 items-end pb-1 border-b border-stroke text-fg2 shrink-0" style={{ gridTemplateColumns: "minmax(180px,1fr) 70px 90px 90px 90px" }}><span>Name</span><span className="text-right px-2"><b className="text-fg text-sm block">{cpu.toFixed(0)}%</b>CPU</span><span className="text-right px-2"><b className="text-fg text-sm block">{memP.toFixed(0)}%</b>Memory</span><span className="text-right px-2"><b className="text-fg text-sm block">{hist.disk[N - 1].toFixed(0)}%</b>Disk</span><span className="text-right px-2"><b className="text-fg text-sm block">{hist.net[N - 1].toFixed(0)}%</b>Network</span></div>
          <div className="flex-1 overflow-y-auto scroll"><div className="px-3 py-1.5 text-xs font-semibold text-accent">Apps ({list.length})</div>
            {list.length === 0 && <div className="px-6 py-3 text-sm text-fg3">No apps are running.</div>}
            {list.map((w) => <Row key={w.id} id={w.id} name={`${APPS[w.appId]?.name || w.appId}${w.min ? " (minimized)" : ""} — ${w.title}`} icon={<AppIcon id={w.appId} size={18} />} cpu={per.current[w.id]?.cpu || 0} memory={mem(w.appId, w.id)} disk={per.current[w.id]?.disk || 0} net={per.current[w.id]?.net || 0} />)}
            <div className="px-3 py-1.5 mt-2 text-xs font-semibold text-accent">Background processes ({BG.length})</div>{BG.map(([n, , m]) => <Row key={n} id={n} name={n} icon={<Activity size={16} className="text-fg3" />} cpu={per.current[n]?.cpu || 0} memory={m} disk={per.current[n]?.disk || 0} net={per.current[n]?.net || 0} />)}</div>
          <div className="h-7 shrink-0 border-t border-stroke px-3 flex items-center text-xs text-fg2">Total simulated memory in use: {total.toLocaleString()} MB · Values are simulated</div></div>)}
        {tab === "perf" && (<div className="flex-1 min-h-0 flex"><div className="w-48 shrink-0 border-r border-stroke p-2 flex flex-col gap-1 overflow-y-auto scroll">{(Object.keys(pdata) as (keyof typeof pdata)[]).map((k) => <button key={k} onClick={() => setPerf(k)} className={`flex gap-2 p-2 rounded-md text-left ${perf === k ? "bg-hov" : "hover:bg-hov"}`}><div className="w-14 h-10 border border-stroke bg-solid shrink-0" style={{ borderColor: pdata[k][2] as string }}><Spark data={pdata[k][1] as number[]} color={pdata[k][2] as string} h={40} /></div><div className="min-w-0 text-xs"><div className="font-semibold">{pdata[k][0]}</div><div className="text-fg2 truncate">{pdata[k][3]}</div></div></button>)}</div>
          <div className="flex-1 p-5 overflow-y-auto scroll"><div className="flex items-baseline justify-between mb-2"><span className="text-2xl font-light">{pdata[perf][0]}</span><span className="text-sm text-fg2">{perf === "cpu" ? "Simulated virtual CPU" : perf === "mem" ? "16.0 GB (simulated)" : perf === "disk" ? "Virtual SSD" : "Simulated adapter"}</span></div>
            <div className="h-48 border bg-solid" style={{ borderColor: pdata[perf][2] as string }}><Spark data={pdata[perf][1] as number[]} color={pdata[perf][2] as string} h={100} /></div><div className="text-xs text-fg3 mt-1">60 seconds</div>
            <div className="grid grid-cols-2 gap-x-8 gap-y-3 mt-5 text-sm">{[["Utilization", pdata[perf][3]], ["Processes", String(list.length + BG.length)], ["Windows open", String(list.length)], ["Up time", `0:${pad(Math.floor(up / 3600))}:${pad(Math.floor((up % 3600) / 60))}:${pad(up % 60)}`], ["Cores / threads", `${navigator.hardwareConcurrency || 4} logical`], ["Memory in use", `${total.toLocaleString()} MB`]].map(([a, b]) => <div key={a}><div className="text-xs text-fg2">{a}</div><div className="text-lg">{b}</div></div>)}</div></div></div>)}
        {tab === "start" && (<div className="flex-1 overflow-y-auto scroll p-4"><div className="text-xs text-fg2 mb-3">Startup entries are simulated. Changes are shared with Settings › Apps › Startup.</div>{Object.entries(settings.startup).map(([k, v]) => <div key={k} className="card flex items-center gap-3 px-4 h-12 mb-1"><span className="flex-1 text-sm">{k}</span><span className="text-xs text-fg2 w-20">{v ? "Enabled" : "Disabled"}</span><Tog on={v} onChange={(x) => settings.update_({ startup: { ...settings.startup, [k]: x } })} /></div>)}<div className="mt-4"><Bar pct={0} /></div></div>)}
      </div>
    </div>
  );
}
