import { useCallback, useEffect, useRef, useState } from "react";
import { Flag, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { AppProps } from "../os/types";
import { useData } from "../os/settings";
import { uid } from "../os/fs";

/* ============================ Minesweeper ============================ */
const LV = { beginner: { w: 9, h: 9, m: 10 }, intermediate: { w: 16, h: 16, m: 40 } } as const;
interface Cell { mine: boolean; open: boolean; flag: boolean; n: number }
const NC = ["", "#1976d2", "#2e7d32", "#d32f2f", "#512da8", "#8d1c1c", "#00838f", "#222", "#777"];
export function Minesweeper(_: AppProps) {
  const [lv, setLv] = useState<keyof typeof LV>("beginner"); const { w, h, m } = LV[lv]; const [cells, setCells] = useState<Cell[]>(() => Array.from({ length: w * h }, () => ({ mine: false, open: false, flag: false, n: 0 })));
  const [status, setStatus] = useState<"ready" | "play" | "won" | "lost">("ready"); const [time, setTime] = useState(0); const [flagMode, setFlagMode] = useState(false); const best = useData((d) => d.mine); const d = useData((x) => x.d);
  const reset = useCallback((l = lv) => { const L = LV[l]; setCells(Array.from({ length: L.w * L.h }, () => ({ mine: false, open: false, flag: false, n: 0 }))); setStatus("ready"); setTime(0); }, [lv]);
  useEffect(() => { if (status !== "play") return; const t = setInterval(() => setTime((x) => x + 1), 1000); return () => clearInterval(t); }, [status]);
  const nb = (i: number) => { const x = i % w, y = Math.floor(i / w); const r: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h) r.push(ny * w + nx); } return r; };
  const open = (i: number) => {
    if (status === "won" || status === "lost") return; let cs = cells.map((c) => ({ ...c }));
    if (cs[i].flag || cs[i].open) return;
    if (status === "ready") { const safe = new Set([i, ...nb(i)]); let placed = 0; while (placed < m) { const k = Math.floor(Math.random() * w * h); if (!cs[k].mine && !safe.has(k)) { cs[k].mine = true; placed++; } } cs.forEach((c, k) => (c.n = nb(k).filter((j) => cs[j].mine).length)); setStatus("play"); }
    if (cs[i].mine) { cs.forEach((c) => { if (c.mine) c.open = true; }); setCells(cs); setStatus("lost"); return; }
    const stack = [i]; while (stack.length) { const k = stack.pop()!; if (cs[k].open || cs[k].flag) continue; cs[k].open = true; if (cs[k].n === 0) nb(k).forEach((j) => !cs[j].open && stack.push(j)); }
    setCells(cs); if (cs.filter((c) => !c.open).length === m) { setStatus("won"); cs.forEach((c) => { if (c.mine) c.flag = true; }); const b = best[lv]; if (!b || time < b) d({ mine: { ...best, [lv]: time } }); }
  };
  const flag = (i: number) => { if (status === "won" || status === "lost" || cells[i].open) return; setCells(cells.map((c, k) => (k === i ? { ...c, flag: !c.flag } : c))); };
  const flags = cells.filter((c) => c.flag).length;
  return (
    <div className="h-full flex flex-col items-center bg-mica p-3 gap-3 overflow-auto">
      <div className="flex items-center gap-2 w-full max-w-[460px]"><select className="input !w-auto" value={lv} onChange={(e) => { const l = e.target.value as keyof typeof LV; setLv(l); reset(l); }}><option value="beginner">Beginner 9×9</option><option value="intermediate">Intermediate 16×16</option></select>
        <button className={`btn ${flagMode ? "btn-accent" : ""}`} onClick={() => setFlagMode(!flagMode)} title="Toggle flag mode (for touch screens)"><Flag size={14} />Flag mode</button><span className="flex-1" /><span className="text-xs text-fg2">Best: {best[lv] !== undefined ? `${best[lv]}s` : "—"}</span></div>
      <div className="flex items-center justify-between w-full max-w-[460px] card px-4 h-12"><span className="font-mono text-xl text-[#d32f2f]">💣 {String(Math.max(0, m - flags)).padStart(3, "0")}</span><button aria-label="New game" className="text-2xl hover:scale-110 transition" onClick={() => reset()}>{status === "lost" ? "😵" : status === "won" ? "😎" : "🙂"}</button><span className="font-mono text-xl">⏱ {String(Math.min(999, time)).padStart(3, "0")}</span></div>
      <div className="grid gap-[2px] p-2 card" style={{ gridTemplateColumns: `repeat(${w}, 1fr)` }} onContextMenu={(e) => e.preventDefault()}>
        {cells.map((c, i) => <button key={i} onClick={() => (flagMode ? flag(i) : open(i))} onContextMenu={(e) => { e.preventDefault(); flag(i); }} className={`flex items-center justify-center font-bold text-sm select-none ${c.open ? "bg-solid" : "bg-[color-mix(in_srgb,var(--accent)_35%,var(--solid))] hover:brightness-110"} ${c.open && c.mine ? "!bg-[#ffcdd2]" : ""}`} style={{ width: lv === "beginner" ? 34 : 24, height: lv === "beginner" ? 34 : 24, color: NC[c.n], borderRadius: 3 }}>{c.open ? (c.mine ? "💣" : c.n || "") : c.flag ? "🚩" : ""}</button>)}</div>
      <div className="text-sm h-5">{status === "won" ? `🎉 You cleared the field in ${time}s!` : status === "lost" ? "💥 Boom! Click the face to try again." : "Left-click to reveal · right-click (or Flag mode) to flag"}</div>
    </div>
  );
}

/* ================================ Snake ================================ */
export function Snake(_: AppProps) {
  const G = 20; const cv = useRef<HTMLCanvasElement>(null); const st = useRef({ snake: [{ x: 10, y: 10 }], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 15, y: 10 }, score: 0, over: false, paused: false, started: false });
  const [score, setScore] = useState(0); const [best, setBest] = useState(() => Number(localStorage.getItem("snake-best") || 0)); const [over, setOver] = useState(false); const [paused, setPaused] = useState(false); const [started, setStarted] = useState(false); const root = useRef<HTMLDivElement>(null);
  const draw = useCallback(() => {
    const c = cv.current; if (!c) return; const x = c.getContext("2d")!; const s = st.current; const z = c.width / G; const dark = document.documentElement.dataset.theme === "dark";
    x.fillStyle = dark ? "#1b1f24" : "#eaf3e6"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = dark ? "#222830" : "#dfeadb"; for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) if ((i + j) % 2) x.fillRect(i * z, j * z, z, z);
    x.fillStyle = "#e53935"; x.beginPath(); x.arc((s.food.x + 0.5) * z, (s.food.y + 0.5) * z, z * 0.38, 0, 7); x.fill();
    s.snake.forEach((p, i) => { x.fillStyle = i === 0 ? "#1b5e20" : i % 2 ? "#2e7d32" : "#43a047"; x.beginPath(); x.roundRect(p.x * z + 1, p.y * z + 1, z - 2, z - 2, 5); x.fill(); });
  }, []);
  const reset = () => { st.current = { snake: [{ x: 10, y: 10 }], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 15, y: 10 }, score: 0, over: false, paused: false, started: true }; setScore(0); setOver(false); setPaused(false); setStarted(true); draw(); };
  const turn = (x: number, y: number) => { const s = st.current; if (!s.started) reset(); if (s.dir.x === -x && s.dir.y === -y) return; s.next = { x, y }; };
  useEffect(() => { draw(); root.current?.focus(); }, [draw]);
  useEffect(() => {
    const t = setInterval(() => { const s = st.current; if (s.over || s.paused || !s.started) return; s.dir = s.next; const h = { x: s.snake[0].x + s.dir.x, y: s.snake[0].y + s.dir.y };
      if (h.x < 0 || h.y < 0 || h.x >= G || h.y >= G || s.snake.some((p) => p.x === h.x && p.y === h.y)) { s.over = true; setOver(true); setBest((b) => { const n = Math.max(b, s.score); localStorage.setItem("snake-best", String(n)); return n; }); return; }
      s.snake.unshift(h); if (h.x === s.food.x && h.y === s.food.y) { s.score++; setScore(s.score); do { s.food = { x: Math.floor(Math.random() * G), y: Math.floor(Math.random() * G) }; } while (s.snake.some((p) => p.x === s.food.x && p.y === s.food.y)); } else s.snake.pop(); draw(); }, 115);
    return () => clearInterval(t);
  }, [draw]);
  const key = (e: React.KeyboardEvent) => { const m: Record<string, [number, number]> = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }; const v = m[e.key]; if (v) { e.preventDefault(); turn(...v); } else if (e.key === " " || e.key === "p") { e.preventDefault(); if (!st.current.started || st.current.over) reset(); else { st.current.paused = !st.current.paused; setPaused(st.current.paused); } } };
  const sw = useRef<{ x: number; y: number } | null>(null);
  return (
    <div ref={root} tabIndex={0} onKeyDown={key} className="h-full flex flex-col items-center bg-mica p-3 gap-2 outline-none overflow-auto" onPointerDown={(e) => (sw.current = { x: e.clientX, y: e.clientY })} onPointerUp={(e) => { const a = sw.current; if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (Math.hypot(dx, dy) > 30) Math.abs(dx) > Math.abs(dy) ? turn(dx > 0 ? 1 : -1, 0) : turn(0, dy > 0 ? 1 : -1); sw.current = null; }}>
      <div className="flex items-center justify-between w-full max-w-[420px] text-sm"><span>Score <b className="text-lg">{score}</b></span><span className="text-fg2">Best {best}</span><button className="btn" onClick={() => { reset(); root.current?.focus(); }}><RotateCcw size={14} />New game</button></div>
      <div className="relative w-full max-w-[420px] aspect-square"><canvas ref={cv} width={400} height={400} className="w-full h-full rounded-lg border border-stroke2" />
        {(!started || over || paused) && <div className="absolute inset-0 rounded-lg bg-black/55 text-white flex flex-col items-center justify-center gap-3 text-center p-4"><div className="text-2xl font-semibold">{over ? "Game over" : paused ? "Paused" : "Snake"}</div><div className="text-sm opacity-80">{over ? `You scored ${score}` : "Arrow keys / WASD / swipe to steer · Space to pause"}</div><button className="btn btn-accent" onClick={() => { if (paused) { st.current.paused = false; setPaused(false); } else reset(); root.current?.focus(); }}>{paused ? "Resume" : over ? "Play again" : "Start"}</button></div>}</div>
      <div className="grid grid-cols-3 gap-1 w-36 mt-1">{<><span /><button className="btn !p-0 h-9" aria-label="Up" onClick={() => turn(0, -1)}>▲</button><span /><button className="btn !p-0 h-9" aria-label="Left" onClick={() => turn(-1, 0)}>◀</button><button className="btn !p-0 h-9" aria-label="Down" onClick={() => turn(0, 1)}>▼</button><button className="btn !p-0 h-9" aria-label="Right" onClick={() => turn(1, 0)}>▶</button></>}</div>
    </div>
  );
}

/* ================================ 2048 ================================ */
const TILE: Record<number, [string, string]> = { 2: ["#eee4da", "#776e65"], 4: ["#ede0c8", "#776e65"], 8: ["#f2b179", "#fff"], 16: ["#f59563", "#fff"], 32: ["#f67c5f", "#fff"], 64: ["#f65e3b", "#fff"], 128: ["#edcf72", "#fff"], 256: ["#edcc61", "#fff"], 512: ["#edc850", "#fff"], 1024: ["#edc53f", "#fff"], 2048: ["#edc22e", "#fff"] };
const spawn = (b: number[]) => { const e = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0); if (!e.length) return b; const n = [...b]; n[e[Math.floor(Math.random() * e.length)]] = Math.random() < 0.9 ? 2 : 4; return n; };
const fresh = () => spawn(spawn(Array(16).fill(0)));
function slide(line: number[]) { const v = line.filter(Boolean); let gain = 0; for (let i = 0; i < v.length - 1; i++) if (v[i] === v[i + 1]) { v[i] *= 2; gain += v[i]; v.splice(i + 1, 1); } while (v.length < 4) v.push(0); return { v, gain }; }
export function Game2048(_: AppProps) {
  const [b, setB] = useState(fresh); const [score, setScore] = useState(0); const [best, setBest] = useState(() => Number(localStorage.getItem("2048-best") || 0)); const root = useRef<HTMLDivElement>(null); const sw = useRef<{ x: number; y: number } | null>(null);
  const move = (dir: "L" | "R" | "U" | "D") => setB((cur) => { let gain = 0; const out = [...cur]; for (let k = 0; k < 4; k++) { const idx = [0, 1, 2, 3].map((j) => (dir === "L" || dir === "R" ? k * 4 + j : j * 4 + k)); const line = idx.map((i) => cur[i]); const rev = dir === "R" || dir === "D"; const { v, gain: g } = slide(rev ? [...line].reverse() : line); gain += g; (rev ? v.reverse() : v).forEach((x, j) => (out[idx[j]] = x)); }
    if (out.every((x, i) => x === cur[i])) return cur; setScore((s) => { const n = s + gain; setBest((bb) => { const m = Math.max(bb, n); localStorage.setItem("2048-best", String(m)); return m; }); return n; }); return spawn(out); });
  const dead = b.every((v) => v) && !b.some((v, i) => (i % 4 < 3 && v === b[i + 1]) || (i < 12 && v === b[i + 4])); const won = b.includes(2048);
  useEffect(() => { root.current?.focus(); }, []);
  const key = (e: React.KeyboardEvent) => { const m: Record<string, "L" | "R" | "U" | "D"> = { ArrowLeft: "L", a: "L", ArrowRight: "R", d: "R", ArrowUp: "U", w: "U", ArrowDown: "D", s: "D" }; if (m[e.key]) { e.preventDefault(); move(m[e.key]); } };
  return (
    <div ref={root} tabIndex={0} onKeyDown={key} className="h-full flex flex-col items-center bg-mica p-3 gap-3 outline-none overflow-auto" onPointerDown={(e) => (sw.current = { x: e.clientX, y: e.clientY })} onPointerUp={(e) => { const a = sw.current; if (!a) return; const dx = e.clientX - a.x, dy = e.clientY - a.y; if (Math.hypot(dx, dy) > 30) move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : dy > 0 ? "D" : "U"); sw.current = null; }}>
      <div className="flex items-center gap-3 w-full max-w-[400px]"><div className="text-4xl font-extrabold text-[#f2b179] flex-1">2048</div><div className="card px-3 py-1 text-center"><div className="text-[10px] text-fg2">SCORE</div><div className="font-bold">{score}</div></div><div className="card px-3 py-1 text-center"><div className="text-[10px] text-fg2">BEST</div><div className="font-bold">{best}</div></div></div>
      <div className="relative w-full max-w-[400px] aspect-square rounded-lg p-2 grid grid-cols-4 gap-2" style={{ background: "#bbada0", touchAction: "none" }}>
        {b.map((v, i) => <div key={i} className="rounded-md flex items-center justify-center font-bold transition-colors" style={{ background: v ? (TILE[v] || ["#3c3a32", "#fff"])[0] : "rgba(238,228,218,.35)", color: v ? (TILE[v] || ["", "#fff"])[1] : undefined, fontSize: v >= 1024 ? 22 : v >= 128 ? 28 : 34 }}>{v || ""}</div>)}
        {(dead || won) && <div className="absolute inset-0 rounded-lg flex flex-col items-center justify-center gap-3 text-white" style={{ background: won ? "rgba(237,194,46,.6)" : "rgba(30,30,30,.65)" }}><div className="text-3xl font-bold">{won ? "You win! 🎉" : "Game over"}</div><button className="btn btn-accent" onClick={() => { setB(fresh()); setScore(0); }}>Try again</button></div>}</div>
      <div className="flex items-center gap-2"><button className="btn" onClick={() => { setB(fresh()); setScore(0); root.current?.focus(); }}><RotateCcw size={14} />New game</button></div>
      <div className="text-xs text-fg2 text-center">Arrow keys / WASD or swipe to slide the tiles. Merge equal numbers to reach 2048.</div>
    </div>
  );
}

/* ============================= Sticky Notes ============================= */
const SC = ["#fff7a8", "#ffd6e7", "#cdeeff", "#d4f5c4", "#e6d7ff", "#ffe0b2"];
export function StickyNotes(_: AppProps) {
  const notes = useData((d) => d.stickies); const d = useData((x) => x.d); const upd = (id: string, p: Partial<(typeof notes)[0]>) => d({ stickies: notes.map((n) => (n.id === id ? { ...n, ...p } : n)) });
  return (
    <div className="h-full flex flex-col bg-mica"><div className="flex items-center px-4 h-12 shrink-0"><span className="font-semibold flex-1">Sticky Notes <span className="text-fg2 font-normal text-sm">· {notes.length}</span></span><button className="btn btn-accent" onClick={() => d({ stickies: [{ id: uid(), text: "", color: SC[notes.length % SC.length] }, ...notes] })}><Plus size={14} />New note</button></div>
      <div className="flex-1 overflow-y-auto scroll p-4 pt-0 grid gap-3 content-start" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))" }}>
        {notes.length === 0 && <div className="col-span-full text-center text-fg3 py-16">No notes yet. Add one!</div>}
        {notes.map((n) => <div key={n.id} className="rounded-md shadow-md flex flex-col text-[#222]" style={{ background: n.color, minHeight: 180 }}><div className="flex items-center gap-1 px-2 h-8 bg-black/5 rounded-t-md">{SC.map((c) => <button key={c} aria-label="Colour" className={`w-4 h-4 rounded-full border ${n.color === c ? "border-black/60" : "border-black/10"}`} style={{ background: c }} onClick={() => upd(n.id, { color: c })} />)}<span className="flex-1" /><button aria-label="Delete note" className="p-1 rounded hover:bg-black/10" onClick={() => d({ stickies: notes.filter((x) => x.id !== n.id) })}><Trash2 size={13} /></button></div>
          <textarea value={n.text} onChange={(e) => upd(n.id, { text: e.target.value })} placeholder="Take a note…" className="flex-1 bg-transparent resize-none outline-none p-3 text-[14px] selectable placeholder:text-black/40" /></div>)}</div></div>
  );
}
