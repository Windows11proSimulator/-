import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Delete, Menu, Trash2 } from "lucide-react";
import type { AppProps } from "../os/types";

const fmt = (n: number): string => {
  if (!isFinite(n)) return "Invalid input"; let s = String(parseFloat(n.toPrecision(15)));
  if (s.length > 16 || /e/.test(s)) s = n.toExponential(8).replace(/\.?0+e/, "e").replace("e+", "e+"); return s;
};
const sym: Record<string, string> = { "+": "+", "-": "−", "*": "×", "/": "÷" };
const comp = (a: number, op: string, b: number) => (op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : b === 0 ? NaN : a / b);

function evaluate(src: string, deg: boolean): number {
  let s = src.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, " pi "); let open = (s.match(/\(/g) || []).length - (s.match(/\)/g) || []).length; while (open-- > 0) s += ")";
  const toks = s.match(/\d+\.?\d*|\.\d+|[a-z]+|[+\-*/^()!]/gi) || []; let i = 0;
  const f = (x: number) => (deg ? (x * Math.PI) / 180 : x); const inv = (x: number) => (deg ? (x * 180) / Math.PI : x);
  const fact = (n: number) => { if (n < 0 || n !== Math.floor(n) || n > 170) return NaN; let r = 1; for (let k = 2; k <= n; k++) r *= k; return r; };
  const expr = (): number => { let v = term(); while (toks[i] === "+" || toks[i] === "-") { const o = toks[i++]; const r = term(); v = o === "+" ? v + r : v - r; } return v; };
  const term = (): number => { let v = pow(); while (toks[i] === "*" || toks[i] === "/" || toks[i] === "mod") { const o = toks[i++]; const r = pow(); v = o === "*" ? v * r : o === "/" ? (r === 0 ? NaN : v / r) : v % r; } return v; };
  const pow = (): number => { const b = unary(); if (toks[i] === "^") { i++; return Math.pow(b, pow()); } return b; };
  const unary = (): number => { if (toks[i] === "-") { i++; return -unary(); } if (toks[i] === "+") { i++; return unary(); } return post(); };
  const post = (): number => { let v = prim(); while (toks[i] === "!") { i++; v = fact(v); } return v; };
  const prim = (): number => {
    const t = toks[i++]; if (t === undefined) return NaN;
    if (t === "(") { const v = expr(); if (toks[i] === ")") i++; return v; }
    if (/^[\d.]/.test(t)) return parseFloat(t); const l = t.toLowerCase();
    if (l === "pi") return Math.PI; if (l === "e") return Math.E;
    const fns: Record<string, (x: number) => number> = { sin: (x) => Math.sin(f(x)), cos: (x) => Math.cos(f(x)), tan: (x) => Math.tan(f(x)), asin: (x) => inv(Math.asin(x)), acos: (x) => inv(Math.acos(x)), atan: (x) => inv(Math.atan(x)), ln: Math.log, log: Math.log10, sqrt: Math.sqrt, abs: Math.abs, exp: Math.exp, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh };
    if (fns[l]) { if (toks[i] === "(") { i++; const v = expr(); if (toks[i] === ")") i++; return fns[l](v); } return fns[l](unary()); }
    return NaN;
  };
  const v = expr(); return i < toks.length ? NaN : v;
}

export default function Calculator(_: AppProps) {
  const [mode, setMode] = useState<"standard" | "scientific">("standard"); const [navOpen, setNav] = useState(false); const [hist, setHist] = useState<{ e: string; r: string }[]>([]); const [showHist, setShowHist] = useState(false);
  // standard engine
  const [cur, setCur] = useState("0"); const [acc, setAcc] = useState<number | null>(null); const [op, setOp] = useState<string | null>(null); const [fresh, setFresh] = useState(true); const [expr, setExpr] = useState(""); const [mem, setMem] = useState<number | null>(null); const [err, setErr] = useState(false);
  // scientific
  const [sx, setSx] = useState(""); const [res, setRes] = useState("0"); const [done, setDone] = useState(false); const [deg, setDeg] = useState(true); const [second, setSecond] = useState(false);
  const root = useRef<HTMLDivElement>(null); useEffect(() => { root.current?.focus(); }, []);
  const val = () => Number(mode === "standard" ? cur : res) || 0;
  const reset = () => { setCur("0"); setAcc(null); setOp(null); setFresh(true); setExpr(""); setErr(false); setSx(""); setRes("0"); setDone(false); };

  const digit = (d: string) => {
    if (mode === "scientific") { setSx((p) => (done ? d : p + d)); setDone(false); setRes(""); return; }
    if (err) reset(); if (fresh) { setCur(d === "." ? "0." : d); setFresh(false); } else if (d === "." ? !cur.includes(".") : true) setCur((c) => (c === "0" && d !== "." ? d : c.length < 16 ? c + d : c));
    if (op === null && expr.endsWith("=")) setExpr("");
  };
  const apply = (o: string) => {
    if (err) return; let a = acc;
    if (a !== null && op && !fresh) { const r = comp(a, op, Number(cur)); if (!isFinite(r)) { setCur("Cannot divide by zero"); setErr(true); return; } a = r; setCur(fmt(r)); } else a = Number(cur);
    setAcc(a); setOp(o); setFresh(true); setExpr(`${fmt(a)} ${sym[o]}`);
  };
  const equals = () => {
    if (mode === "scientific") { if (!sx) return; const r = evaluate(sx, deg); const s = isNaN(r) ? "Invalid input" : fmt(r); setHist((h) => [{ e: sx + " =", r: s }, ...h].slice(0, 40)); setRes(s); setDone(true); if (!isNaN(r)) setSx(s); return; }
    if (err) return; if (op === null || acc === null) { setExpr(`${fmt(Number(cur))} =`); setFresh(true); return; }
    const b = Number(cur); const r = comp(acc, op, b); const e = `${fmt(acc)} ${sym[op]} ${fmt(b)} =`;
    if (!isFinite(r)) { setCur("Cannot divide by zero"); setErr(true); setExpr(e); return; }
    setHist((h) => [{ e, r: fmt(r) }, ...h].slice(0, 40)); setCur(fmt(r)); setExpr(e); setAcc(null); setOp(null); setFresh(true);
  };
  const unaryOp = (name: string) => {
    if (mode === "scientific") { const map: Record<string, string> = { sq: "^2", inv: "1/(", sqrt: "sqrt(", neg: "", abs: "abs(", exp: "exp(", fact: "!", tenx: "10^", pow: "^", mod: " mod ", sin: second ? "asin(" : "sin(", cos: second ? "acos(" : "cos(", tan: second ? "atan(" : "tan(", ln: "ln(", log: "log(", pi: "π", e: "e", op: "(", cp: ")" };
      if (name === "neg") { setSx((p) => (p.startsWith("-") ? p.slice(1) : "-" + p)); return; } setSx((p) => (done && !["sq", "fact", "pow", "mod"].includes(name) ? "" : p) + map[name]); setDone(false); setRes(""); return; }
    if (err) return; const v = Number(cur); let r = v; let e = "";
    if (name === "sq") { r = v * v; e = `sqr(${fmt(v)})`; } else if (name === "sqrt") { r = Math.sqrt(v); e = `√(${fmt(v)})`; } else if (name === "inv") { r = 1 / v; e = `1/(${fmt(v)})`; } else if (name === "neg") { setCur(cur.startsWith("-") ? cur.slice(1) : cur === "0" ? "0" : "-" + cur); return; }
    if (!isFinite(r)) { setCur(name === "inv" ? "Cannot divide by zero" : "Invalid input"); setErr(true); return; } setCur(fmt(r)); setExpr(e); setFresh(true);
  };
  const percent = () => { if (mode === "scientific") { setSx((p) => p + "/100"); return; } if (err) return; const v = Number(cur); const r = acc !== null && op ? (acc * v) / 100 : 0; setCur(fmt(r)); setExpr(`${expr} ${fmt(r)}`); setFresh(false); };
  const ce = () => { if (mode === "scientific") { setSx(""); setRes("0"); return; } setCur("0"); setErr(false); setFresh(true); };
  const back = () => { if (mode === "scientific") { setSx((p) => p.replace(/(sin\(|cos\(|tan\(|asin\(|acos\(|atan\(|ln\(|log\(|sqrt\(|abs\(|exp\(| mod |.)$/, "")); return; } if (err || fresh) return; setCur((c) => (c.length > 1 && c !== "-0" ? c.slice(0, -1) : "0")); };
  const memory = (k: string) => { const v = val(); if (k === "mc") setMem(null); else if (k === "mr" && mem !== null) { if (mode === "standard") { setCur(fmt(mem)); setFresh(true); setErr(false); } else { setSx(String(mem)); setDone(false); } } else if (k === "m+") setMem((m) => (m ?? 0) + v); else if (k === "m-") setMem((m) => (m ?? 0) - v); else if (k === "ms") setMem(v); };

  const keyRef = useRef<(e: KeyboardEvent | React.KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    const k = e.key; if (e.ctrlKey || e.metaKey) return;
    if (/^\d$/.test(k) || k === ".") digit(k); else if (["+", "-", "*", "/"].includes(k)) { mode === "scientific" ? (setSx((p) => (done ? res : p) + (k === "*" ? "×" : k === "/" ? "÷" : k === "-" ? "−" : k)), setDone(false)) : apply(k); }
    else if (k === "Enter" || k === "=") { e.preventDefault(); equals(); } else if (k === "Backspace") back(); else if (k === "Escape") reset(); else if (k === "Delete") ce(); else if (k === "%") percent(); else if (mode === "scientific" && ["(", ")", "^", "!"].includes(k)) { setSx((p) => p + k); setDone(false); } else return; e.preventDefault();
  };
  const onKey = useCallback((e: React.KeyboardEvent) => keyRef.current(e), []);

  const B = ({ l, on, cls = "", span = 1 }: { l: React.ReactNode; on: () => void; cls?: string; span?: number }) => (
    <button onClick={() => { on(); root.current?.focus(); }} className={`rounded-[5px] flex items-center justify-center text-[15px] border border-stroke transition-all active:scale-[.97] ${cls}`} style={{ gridColumn: `span ${span}` }}>{l}</button>
  );
  const num = "bg-solid hover:bg-[color-mix(in_srgb,var(--solid)_85%,var(--text))] font-semibold text-[17px]"; const fn = "bg-card hover:bg-hov"; const eq = "bg-accent text-[var(--accent-fg)] hover:brightness-110 border-transparent text-xl";
  const display = mode === "standard" ? cur : sx ? sx : res; const big = display.length > 14 ? "text-2xl" : display.length > 10 ? "text-3xl" : "text-5xl";
  return (
    <div ref={root} tabIndex={0} onKeyDown={onKey} className="h-full flex bg-mica outline-none relative">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center gap-1 px-2 h-10 shrink-0"><button aria-label="Menu" className="w-9 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => setNav(!navOpen)}><Menu size={18} /></button><span className="font-semibold text-lg capitalize">{mode}</span>
          <button aria-label="History" className={`ml-auto w-9 h-8 rounded hover:bg-hov flex items-center justify-center ${showHist ? "bg-hov" : ""}`} onClick={() => setShowHist(!showHist)}><Clock size={16} /></button></div>
        <div className="px-4 pt-2 pb-1 text-right shrink-0 min-h-[100px] flex flex-col justify-end"><div className="text-sm text-fg2 h-5 truncate selectable">{mode === "standard" ? expr : ""}</div>
          <div className={`${big} font-semibold leading-tight truncate selectable`} style={{ fontFamily: "var(--font-sans)" }}>{display === "" ? "0" : display}</div></div>
        <div className="grid grid-cols-5 gap-[2px] px-1 pb-1 shrink-0">
          {["mc", "mr", "m+", "m-", "ms"].map((k) => <button key={k} onClick={() => { memory(k); root.current?.focus(); }} disabled={(k === "mc" || k === "mr") && mem === null} className="h-7 text-[12px] rounded hover:bg-hov disabled:opacity-30 uppercase">{k.toUpperCase()}</button>)}</div>
        {mem !== null && <div className="px-4 text-[11px] text-fg2 -mt-0.5">Memory: {fmt(mem)}</div>}
        {mode === "standard" ? (
          <div className="flex-1 min-h-0 grid grid-cols-4 gap-[2px] p-1" style={{ gridTemplateRows: "repeat(6, minmax(0, 1fr))" }}>
            <B l="%" on={percent} cls={fn} /><B l="CE" on={ce} cls={fn} /><B l="C" on={reset} cls={fn} /><B l={<Delete size={18} />} on={back} cls={fn} />
            <B l="¹⁄ₓ" on={() => unaryOp("inv")} cls={fn} /><B l="x²" on={() => unaryOp("sq")} cls={fn} /><B l="²√x" on={() => unaryOp("sqrt")} cls={fn} /><B l="÷" on={() => apply("/")} cls={fn} />
            {["7", "8", "9"].map((d) => <B key={d} l={d} on={() => digit(d)} cls={num} />)}<B l="×" on={() => apply("*")} cls={fn} />
            {["4", "5", "6"].map((d) => <B key={d} l={d} on={() => digit(d)} cls={num} />)}<B l="−" on={() => apply("-")} cls={fn} />
            {["1", "2", "3"].map((d) => <B key={d} l={d} on={() => digit(d)} cls={num} />)}<B l="+" on={() => apply("+")} cls={fn} />
            <B l="+/−" on={() => unaryOp("neg")} cls={num} /><B l="0" on={() => digit("0")} cls={num} /><B l="." on={() => digit(".")} cls={num} /><B l="=" on={equals} cls={eq} />
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-5 gap-[2px] p-1" style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))" }}>
            <B l={deg ? "DEG" : "RAD"} on={() => setDeg(!deg)} cls={`${fn} text-xs`} /><B l="2ⁿᵈ" on={() => setSecond(!second)} cls={`${second ? "bg-accent text-[var(--accent-fg)]" : fn} text-xs`} /><B l="π" on={() => unaryOp("pi")} cls={fn} /><B l="e" on={() => unaryOp("e")} cls={fn} /><B l="C" on={reset} cls={fn} />
            <B l={second ? "sin⁻¹" : "sin"} on={() => unaryOp("sin")} cls={`${fn} text-xs`} /><B l={second ? "cos⁻¹" : "cos"} on={() => unaryOp("cos")} cls={`${fn} text-xs`} /><B l={second ? "tan⁻¹" : "tan"} on={() => unaryOp("tan")} cls={`${fn} text-xs`} /><B l="%" on={percent} cls={fn} /><B l={<Delete size={18} />} on={back} cls={fn} />
            <B l="x²" on={() => unaryOp("sq")} cls={fn} /><B l="¹⁄ₓ" on={() => unaryOp("inv")} cls={fn} /><B l="|x|" on={() => unaryOp("abs")} cls={fn} /><B l="exp" on={() => unaryOp("exp")} cls={`${fn} text-xs`} /><B l="mod" on={() => unaryOp("mod")} cls={`${fn} text-xs`} />
            <B l="²√x" on={() => unaryOp("sqrt")} cls={fn} /><B l="(" on={() => unaryOp("op")} cls={fn} /><B l=")" on={() => unaryOp("cp")} cls={fn} /><B l="n!" on={() => unaryOp("fact")} cls={fn} /><B l="÷" on={() => { setSx((p) => (done ? res : p) + "÷"); setDone(false); }} cls={fn} />
            <B l="xʸ" on={() => unaryOp("pow")} cls={fn} />{["7", "8", "9"].map((d) => <B key={d} l={d} on={() => digit(d)} cls={num} />)}<B l="×" on={() => { setSx((p) => (done ? res : p) + "×"); setDone(false); }} cls={fn} />
            <B l="10ˣ" on={() => unaryOp("tenx")} cls={fn} />{["4", "5", "6"].map((d) => <B key={d} l={d} on={() => digit(d)} cls={num} />)}<B l="−" on={() => { setSx((p) => (done ? res : p) + "−"); setDone(false); }} cls={fn} />
            <B l={second ? "eˣ" : "log"} on={() => (second ? unaryOp("exp") : unaryOp("log"))} cls={`${fn} text-xs`} />{["1", "2", "3"].map((d) => <B key={d} l={d} on={() => digit(d)} cls={num} />)}<B l="+" on={() => { setSx((p) => (done ? res : p) + "+"); setDone(false); }} cls={fn} />
            <B l="ln" on={() => unaryOp("ln")} cls={fn} /><B l="+/−" on={() => unaryOp("neg")} cls={num} /><B l="0" on={() => digit("0")} cls={num} /><B l="." on={() => digit(".")} cls={num} /><B l="=" on={equals} cls={eq} />
          </div>)}
      </div>
      {showHist && <div className="w-[190px] border-l border-stroke bg-card flex flex-col shrink-0"><div className="flex items-center justify-between px-3 h-10 text-sm font-semibold">History<button aria-label="Clear history" className="p-1 rounded hover:bg-hov" onClick={() => setHist([])}><Trash2 size={14} /></button></div>
        <div className="flex-1 overflow-y-auto scroll px-2">{hist.length === 0 ? <div className="text-xs text-fg3 p-2">There's no history yet.</div> : hist.map((h, i) => <button key={i} className="w-full text-right p-2 rounded hover:bg-hov" onClick={() => { if (mode === "standard") { setCur(h.r); setFresh(true); setErr(false); } else { setSx(h.r); setDone(false); } }}><div className="text-xs text-fg2 truncate">{h.e}</div><div className="text-lg font-semibold truncate">{h.r}</div></button>)}</div></div>}
      {navOpen && <><div className="absolute inset-0 z-10" onClick={() => setNav(false)} /><div className="absolute left-0 top-0 bottom-0 w-56 z-20 acrylic p-2 pop" style={{ background: "var(--menu)" }}><div className="h-9" />
        {(["standard", "scientific"] as const).map((m) => <button key={m} className={`w-full h-10 px-3 rounded text-left text-sm capitalize hover:bg-hov flex items-center gap-2 ${mode === m ? "bg-hov" : ""}`} onClick={() => { setMode(m); setNav(false); reset(); }}>{mode === m && <span className="w-1 h-4 rounded bg-accent" />}{m}</button>)}</div></>}
    </div>
  );
}
