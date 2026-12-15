import { useCallback, useEffect, useRef, useState } from "react";
import { Circle, Download, Eraser, FileText, FolderOpen, Minus, PaintBucket, Pencil, Pipette, Redo2, Save, Square, Triangle, Undo2, Brush, Trash2 } from "lucide-react";
import type { AppProps } from "../os/types";
import { useFS, download, uid } from "../os/fs";
import { nodeSrc } from "../os/assets";
import { useOS, guards } from "../os/store";
import { FileDialog } from "../components/FileDialog";
import type { DialogResult } from "../components/FileDialog";
import { Slider } from "../os/ui";

type Tool = "pencil" | "brush" | "eraser" | "fill" | "picker" | "line" | "rect" | "ellipse" | "triangle";
const PALETTE = ["#000000", "#7f7f7f", "#880015", "#ed1c24", "#ff7f27", "#fff200", "#22b14c", "#00a2e8", "#3f48cc", "#a349a4", "#ffffff", "#c3c3c3", "#b97a57", "#ffaec9", "#ffc90e", "#efe4b0", "#b5e61d", "#99d9ea", "#7092be", "#c8bfe7"];
const rgb = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

function flood(ctx: CanvasRenderingContext2D, sx: number, sy: number, hex: string) {
  const { width: w, height: h } = ctx.canvas; const img = ctx.getImageData(0, 0, w, h); const d = img.data; const i0 = (sy * w + sx) * 4; const t = [d[i0], d[i0 + 1], d[i0 + 2], d[i0 + 3]]; const [r, g, b] = rgb(hex);
  if (t[0] === r && t[1] === g && t[2] === b && t[3] === 255) return; const tol = 28; const m = (i: number) => Math.abs(d[i] - t[0]) <= tol && Math.abs(d[i + 1] - t[1]) <= tol && Math.abs(d[i + 2] - t[2]) <= tol && Math.abs(d[i + 3] - t[3]) <= tol;
  const seen = new Uint8Array(w * h); const stack = [sx, sy];
  while (stack.length) { const y = stack.pop()!, x0 = stack.pop()!; let x = x0; while (x >= 0 && !seen[y * w + x] && m((y * w + x) * 4)) x--; x++; let up = false, dn = false;
    while (x < w && !seen[y * w + x] && m((y * w + x) * 4)) { const p = y * w + x; seen[p] = 1; d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; d[p * 4 + 3] = 255;
      if (y > 0) { const ok = !seen[p - w] && m((p - w) * 4); if (ok && !up) { stack.push(x, y - 1); up = true; } else if (!ok) up = false; }
      if (y < h - 1) { const ok = !seen[p + w] && m((p + w) * 4); if (ok && !dn) { stack.push(x, y + 1); dn = true; } else if (!ok) dn = false; } x++; } }
  ctx.putImageData(img, 0, 0);
}

export default function Paint({ winId, props }: AppProps) {
  const cv = useRef<HTMLCanvasElement>(null); const [tool, setTool] = useState<Tool>("pencil"); const [color, setColor] = useState("#000000"); const [size, setSize] = useState(4); const [filled, setFilled] = useState(false);
  const undo = useRef<ImageData[]>([]); const redo = useRef<ImageData[]>([]); const [, bump] = useState(0); const [dirty, setDirty] = useState(false); const [fileId, setFileId] = useState<string | null>(props?.fileId || null); const [pos, setPos] = useState({ x: 0, y: 0 }); const [zoom, setZoom] = useState(100);
  const [dlg, setDlg] = useState<null | { mode: "open" | "save"; done?: () => void }>(null); const [menu, setMenu] = useState(false); const [dim, setDim] = useState({ w: 960, h: 540 });
  const node = useFS((s) => (fileId ? s.nodes[fileId] : null)); const name = node?.name || "Untitled"; const st = useOS.getState;
  const ctx = () => cv.current!.getContext("2d", { willReadFrequently: true })!;
  const pushUndo = () => { const c = ctx(); undo.current.push(c.getImageData(0, 0, c.canvas.width, c.canvas.height)); if (undo.current.length > 40) undo.current.shift(); redo.current = []; setDirty(true); bump((x) => x + 1); };
  const clear = () => { const c = ctx(); c.fillStyle = "#fff"; c.fillRect(0, 0, c.canvas.width, c.canvas.height); };
  useEffect(() => { clear(); if (props?.fileId) loadNode(props.fileId); }, []); // eslint-disable-line
  useEffect(() => { st().setTitle(winId, `${dirty ? "*" : ""}${name} - Paint`); }, [dirty, name, winId]); // eslint-disable-line
  const ref = useRef({ dirty, name, fileId }); ref.current = { dirty, name, fileId };

  const loadNode = (id: string) => { const n = useFS.getState().nodes[id]; if (!n) return; const img = new Image(); img.onload = () => { const w = Math.min(img.width, 2400), h = Math.min(img.height, 2400); setDim({ w, h }); setTimeout(() => { const c = ctx(); c.canvas.width = w; c.canvas.height = h; clear(); c.drawImage(img, 0, 0, w, h); undo.current = []; redo.current = []; setDirty(false); setFileId(id); useFS.getState().touch(id); bump((x) => x + 1); }, 0); }; img.src = nodeSrc(n); };
  const doSave = useCallback((done?: () => void) => {
    const r = ref.current; if (r.fileId && useFS.getState().nodes[r.fileId]) { useFS.getState().write(r.fileId, cv.current!.toDataURL("image/png"), "image/png"); setDirty(false); st().notify({ appId: "paint", title: "Image saved", body: `${r.name} was saved.` }); done?.(); } else setDlg({ mode: "save", done });
  }, []); // eslint-disable-line
  useEffect(() => { guards.set(winId, { dirty: () => ref.current.dirty, label: () => ref.current.name, save: (d) => doSave(d) }); return () => { guards.delete(winId); }; }, [winId, doSave]);
  const onPick = (r: DialogResult) => { const d = dlg!; setDlg(null); if (d.mode === "open") { loadNode(r.id!); return; }
    const url = cv.current!.toDataURL("image/png"); let id = r.id; if (id) useFS.getState().write(id, url, "image/png"); else id = useFS.getState().create(r.parent, r.name, "file", { content: url, mime: "image/png" }); setFileId(id); setDirty(false); st().notify({ appId: "paint", title: "Image saved", body: `${r.name} was saved to ${useFS.getState().nodes[r.parent]?.name}.` }); d.done?.(); };
  const newImg = () => { const go = () => { clear(); undo.current = []; redo.current = []; setFileId(null); setDirty(false); bump((x) => x + 1); }; if (!dirty) go(); else st().msg({ title: "Paint", icon: "question", message: `Do you want to save changes to ${name}?`, buttons: [{ label: "Save", primary: true, onClick: () => doSave(go) }, { label: "Don't save", onClick: go }, { label: "Cancel" }] }); };
  const doUndo = () => { const c = ctx(); const p = undo.current.pop(); if (!p) return; redo.current.push(c.getImageData(0, 0, c.canvas.width, c.canvas.height)); c.putImageData(p, 0, 0); bump((x) => x + 1); };
  const doRedo = () => { const c = ctx(); const p = redo.current.pop(); if (!p) return; undo.current.push(c.getImageData(0, 0, c.canvas.width, c.canvas.height)); c.putImageData(p, 0, 0); bump((x) => x + 1); };
  const resize = (w: number, h: number) => { const c = cv.current!; const tmp = document.createElement("canvas"); tmp.width = c.width; tmp.height = c.height; tmp.getContext("2d")!.drawImage(c, 0, 0); pushUndo(); c.width = w; c.height = h; clear(); ctx().drawImage(tmp, 0, 0); setDim({ w, h }); };

  const pt = (e: React.PointerEvent) => { const c = cv.current!; const r = c.getBoundingClientRect(); return { x: Math.round(((e.clientX - r.left) * c.width) / r.width), y: Math.round(((e.clientY - r.top) * c.height) / r.height) }; };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return; const c = ctx(); const p = pt(e); (e.target as HTMLElement).setPointerCapture(e.pointerId);
    if (tool === "picker") { const d = c.getImageData(p.x, p.y, 1, 1).data; setColor("#" + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, "0")).join("")); setTool("pencil"); return; }
    pushUndo(); if (tool === "fill") { flood(c, p.x, p.y, color); return; }
    const base = c.getImageData(0, 0, c.canvas.width, c.canvas.height); c.lineJoin = c.lineCap = "round"; c.strokeStyle = c.fillStyle = tool === "eraser" ? "#ffffff" : color;
    c.lineWidth = tool === "pencil" ? Math.max(1, size / 3) : tool === "eraser" ? size * 2.5 : size; c.shadowBlur = tool === "brush" ? size / 2.5 : 0; c.shadowColor = color; c.globalAlpha = tool === "brush" ? 0.85 : 1;
    let last = p; if (["pencil", "brush", "eraser"].includes(tool)) { c.beginPath(); c.arc(p.x, p.y, c.lineWidth / 2, 0, Math.PI * 2); c.fill(); }
    const mv = (ev: PointerEvent) => { const q = { x: Math.round(((ev.clientX - cv.current!.getBoundingClientRect().left) * c.canvas.width) / cv.current!.getBoundingClientRect().width), y: Math.round(((ev.clientY - cv.current!.getBoundingClientRect().top) * c.canvas.height) / cv.current!.getBoundingClientRect().height) };
      if (["pencil", "brush", "eraser"].includes(tool)) { c.beginPath(); c.moveTo(last.x, last.y); c.lineTo(q.x, q.y); c.stroke(); last = q; return; }
      c.putImageData(base, 0, 0); c.beginPath();
      if (tool === "line") { c.moveTo(p.x, p.y); c.lineTo(q.x, q.y); c.stroke(); }
      else if (tool === "rect") { filled ? c.fillRect(p.x, p.y, q.x - p.x, q.y - p.y) : c.strokeRect(p.x, p.y, q.x - p.x, q.y - p.y); }
      else if (tool === "ellipse") { c.ellipse((p.x + q.x) / 2, (p.y + q.y) / 2, Math.abs(q.x - p.x) / 2, Math.abs(q.y - p.y) / 2, 0, 0, Math.PI * 2); filled ? c.fill() : c.stroke(); }
      else if (tool === "triangle") { c.moveTo((p.x + q.x) / 2, p.y); c.lineTo(q.x, q.y); c.lineTo(p.x, q.y); c.closePath(); filled ? c.fill() : c.stroke(); } };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); c.shadowBlur = 0; c.globalAlpha = 1; };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };
  const T = ({ t, icon, label }: { t: Tool; icon: React.ReactNode; label: string }) => <button title={label} aria-label={label} onClick={() => setTool(t)} className={`w-8 h-8 rounded flex items-center justify-center ${tool === t ? "bg-accent text-[var(--accent-fg)]" : "hover:bg-hov"}`}>{icon}</button>;
  const onKey = (e: React.KeyboardEvent) => { const c = e.ctrlKey || e.metaKey; if (c && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); } else if (c && e.key.toLowerCase() === "y") { e.preventDefault(); doRedo(); } else if (c && e.key.toLowerCase() === "s") { e.preventDefault(); doSave(); } };
  return (
    <div className="h-full flex flex-col bg-mica outline-none" tabIndex={0} onKeyDown={onKey}>
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 px-2 py-1.5 border-b border-stroke shrink-0 relative z-10">
        <div className="relative"><button className="px-3 h-8 rounded hover:bg-hov text-[13px]" onClick={() => setMenu(!menu)}>File</button>
          {menu && <><div className="fixed inset-0" onClick={() => setMenu(false)} /><div className="menu absolute left-0 top-9 z-20">{[["New", <FileText size={14} key="n" />, newImg], ["Open…", <FolderOpen size={14} key="o" />, () => setDlg({ mode: "open" })], ["Save", <Save size={14} key="s" />, () => doSave()], ["Save as…", <Save size={14} key="sa" />, () => setDlg({ mode: "save" })], ["Export as PNG (download)", <Download size={14} key="d" />, () => cv.current!.toBlob((b) => b && download(`${name.replace(/\.[^.]+$/, "")}.png`, b))]].map(([l, i, f]: any) => <div key={l} className="menu-item" onClick={() => { setMenu(false); f(); }}>{i}{l}</div>)}</div></>}</div>
        <button title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!undo.current.length} onClick={doUndo} className="w-8 h-8 rounded hover:bg-hov disabled:opacity-30 flex items-center justify-center"><Undo2 size={16} /></button><button title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!redo.current.length} onClick={doRedo} className="w-8 h-8 rounded hover:bg-hov disabled:opacity-30 flex items-center justify-center"><Redo2 size={16} /></button>
        <span className="w-px h-6 bg-stroke mx-1" />
        <T t="pencil" icon={<Pencil size={16} />} label="Pencil" /><T t="brush" icon={<Brush size={16} />} label="Brush" /><T t="eraser" icon={<Eraser size={16} />} label="Eraser" /><T t="fill" icon={<PaintBucket size={16} />} label="Fill with colour" /><T t="picker" icon={<Pipette size={16} />} label="Colour picker" />
        <span className="w-px h-6 bg-stroke mx-1" />
        <T t="line" icon={<Minus size={16} />} label="Line" /><T t="rect" icon={<Square size={16} />} label="Rectangle" /><T t="ellipse" icon={<Circle size={16} />} label="Ellipse" /><T t="triangle" icon={<Triangle size={16} />} label="Triangle" />
        <label className="flex items-center gap-1 text-xs ml-1"><input type="checkbox" checked={filled} onChange={(e) => setFilled(e.target.checked)} />Fill</label>
        <span className="w-px h-6 bg-stroke mx-1" /><div className="flex items-center gap-2 w-36 text-xs"><span>Size</span><Slider min={1} max={40} value={size} onChange={setSize} /><span className="w-5">{size}</span></div>
        <button title="Clear canvas" aria-label="Clear canvas" className="w-8 h-8 rounded hover:bg-hov flex items-center justify-center" onClick={() => { pushUndo(); clear(); }}><Trash2 size={16} /></button>
      </div>
      <div className="flex items-center gap-1 px-2 py-1.5 border-b border-stroke shrink-0 flex-wrap"><span className="w-7 h-7 rounded border border-stroke2 mr-2" style={{ background: color }} title="Current colour" />{PALETTE.map((c) => <button key={c} aria-label={c} onClick={() => setColor(c)} className={`w-[22px] h-[22px] rounded-sm border ${color === c ? "border-accent ring-1 ring-accent" : "border-stroke2"}`} style={{ background: c }} />)}<label className="ml-2 text-xs flex items-center gap-1.5">Custom<input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-7 h-7 bg-transparent cursor-pointer" /></label></div>
      <div className="flex-1 min-h-0 overflow-auto scroll p-3" style={{ background: "color-mix(in srgb, var(--text) 10%, var(--mica))" }}>
        <canvas ref={cv} width={dim.w} height={dim.h} onPointerDown={down} onPointerMove={(e) => setPos(pt(e))} className="bg-white shadow-lg block" style={{ width: (dim.w * zoom) / 100, height: (dim.h * zoom) / 100, touchAction: "none", cursor: tool === "picker" ? "copy" : "crosshair", maxWidth: "none" }} />
      </div>
      <div className="h-7 shrink-0 flex items-center gap-4 px-3 text-xs text-fg2 border-t border-stroke"><span>{pos.x}, {pos.y} px</span><span className="flex items-center gap-1">Canvas <select className="bg-transparent outline-none" value={`${dim.w}x${dim.h}`} onChange={(e) => { const [w, h] = e.target.value.split("x").map(Number); resize(w, h); }}>{[...new Set(["640x480", "960x540", "1280x720", "1920x1080", `${dim.w}x${dim.h}`])].map((v) => <option key={v} value={v}>{v}</option>)}</select></span><span className="ml-auto flex items-center gap-2 w-40">{zoom}%<Slider min={25} max={300} step={25} value={zoom} onChange={setZoom} /></span></div>
      {dlg && <FileDialog mode={dlg.mode} accept="image" startFolder="pictures" defaultName={name === "Untitled" ? "Untitled.png" : name} onCancel={() => setDlg(null)} onPick={onPick} />}
    </div>
  );
}
void uid;
