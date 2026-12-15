import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Image as ImgI, Info, Maximize, Pause, Pencil, Play, RotateCcw, RotateCw, Trash2, Upload, ZoomIn, ZoomOut, Wallpaper } from "lucide-react";
import type { AppProps } from "../os/types";
import { useFS, isImage, exportNode, fmtSize, pathOf } from "../os/fs";
import { nodeSrc } from "../os/assets";
import { useOS } from "../os/store";
import { setAsWallpaper } from "../os/actions";
import { Empty } from "../os/ui";

export default function Photos({ props }: AppProps) {
  const nodes = useFS((s) => s.nodes); const st = useOS.getState; const [cur, setCur] = useState<string | null>(props?.fileId || null);
  const imgs = useMemo(() => Object.values(nodes).filter((n) => isImage(n) && n.parent !== "recycle").sort((a, b) => b.modified - a.modified), [nodes]);
  const fileIn = useRef<HTMLInputElement>(null); const [zoom, setZoom] = useState(1); const [rot, setRot] = useState(0); const [pan, setPan] = useState({ x: 0, y: 0 }); const [slide, setSlide] = useState(false); const [info, setInfo] = useState(false);
  const idx = imgs.findIndex((i) => i.id === cur); const n = idx >= 0 ? imgs[idx] : null; const box = useRef<HTMLDivElement>(null);
  const reset = () => { setZoom(1); setRot(0); setPan({ x: 0, y: 0 }); };
  const go = (d: number) => { if (!imgs.length) return; const i = (idx + d + imgs.length) % imgs.length; setCur(imgs[i].id); reset(); };
  useEffect(() => { if (cur && !n) setCur(null); }, [cur, n]);
  useEffect(() => { if (!slide) return; const t = setInterval(() => go(1), 3000); return () => clearInterval(t); }); // eslint-disable-line
  const imp = async (files: FileList | null) => { if (!files?.length) return; const r = await useFS.getState().importFiles("pictures", Array.from(files).filter((f) => f.type.startsWith("image/"))); st().notify({ appId: "photos", title: "Photos imported", body: `${r.length} photo${r.length === 1 ? "" : "s"} added to the simulated Pictures folder.` }); };
  const key = (e: React.KeyboardEvent) => { if (!n) return; if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(8, z * 1.25)); else if (e.key === "-") setZoom((z) => Math.max(0.2, z / 1.25)); else if (e.key === "Escape") setCur(null); else if (e.key === "Delete") del(); else if (e.key === "0") reset(); };
  const del = () => { if (!n) return; const next = imgs[(idx + 1) % imgs.length]; useFS.getState().trash([n.id]); setCur(next && next.id !== n.id ? next.id : null); reset(); };
  const drag = (e: React.PointerEvent) => { if (zoom <= 1) return; const sx = e.clientX - pan.x, sy = e.clientY - pan.y; const mv = (ev: PointerEvent) => setPan({ x: ev.clientX - sx, y: ev.clientY - sy }); const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); }; window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); };
  const Btn = ({ icon, label, on, active }: { icon: React.ReactNode; label: string; on: () => void; active?: boolean }) => <button title={label} aria-label={label} onClick={on} className={`w-9 h-9 rounded-md flex items-center justify-center hover:bg-hov ${active ? "bg-hov text-accent" : ""}`}>{icon}</button>;
  return (
    <div className="h-full flex flex-col bg-mica outline-none" tabIndex={0} onKeyDown={key}>
      <input ref={fileIn} type="file" accept="image/*" multiple hidden onChange={(e) => { void imp(e.target.files); e.target.value = ""; }} />
      {!n ? (<>
        <div className="flex items-center gap-2 px-4 h-12 shrink-0"><span className="font-semibold text-lg flex-1">Photos <span className="text-sm text-fg2 font-normal">· {imgs.length} item{imgs.length === 1 ? "" : "s"}</span></span>
          <button className="btn" disabled={!imgs.length} onClick={() => { setCur(imgs[0].id); setSlide(true); reset(); }}><Play size={14} />Slideshow</button><button className="btn btn-accent" onClick={() => fileIn.current?.click()}><Upload size={14} />Import</button></div>
        <div className="flex-1 overflow-y-auto scroll px-4 pb-4" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void imp(e.dataTransfer.files); }}>
          {imgs.length === 0 ? <Empty icon={<ImgI size={44} />} title="No photos yet" sub="Import photos from your computer, or drag and drop them here. They're stored in this browser only." /> :
            <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>{imgs.map((i) => <button key={i.id} onClick={() => { setCur(i.id); reset(); }} className="aspect-square relative overflow-hidden rounded-md group bg-card" title={i.name}><img src={nodeSrc(i)} alt={i.name} loading="lazy" className="w-full h-full object-cover transition-transform group-hover:scale-105" draggable={false} /><span className="absolute inset-x-0 bottom-0 px-2 py-1 text-[11px] text-white bg-gradient-to-t from-black/60 to-transparent truncate opacity-0 group-hover:opacity-100">{i.name}</span></button>)}</div>}
        </div></>) : (<>
        <div className="flex items-center gap-1 px-2 h-12 shrink-0 border-b border-stroke"><Btn icon={<ArrowLeft size={18} />} label="Back to gallery" on={() => { setCur(null); setSlide(false); }} /><span className="text-sm truncate flex-1 px-2">{n.name} <span className="text-fg3">({idx + 1}/{imgs.length})</span></span>
          <Btn icon={<ZoomOut size={17} />} label="Zoom out" on={() => setZoom((z) => Math.max(0.2, z / 1.25))} /><button className="text-xs w-12 h-9 rounded hover:bg-hov" onClick={reset} title="Fit to window">{Math.round(zoom * 100)}%</button><Btn icon={<ZoomIn size={17} />} label="Zoom in" on={() => setZoom((z) => Math.min(8, z * 1.25))} /><Btn icon={<Maximize size={16} />} label="Fit" on={reset} />
          <Btn icon={<RotateCcw size={16} />} label="Rotate left" on={() => setRot((r) => r - 90)} /><Btn icon={<RotateCw size={16} />} label="Rotate right" on={() => setRot((r) => r + 90)} /><Btn icon={slide ? <Pause size={16} /> : <Play size={16} />} label="Slideshow" on={() => setSlide(!slide)} active={slide} />
          <Btn icon={<Pencil size={16} />} label="Edit in Paint" on={() => st().launch("paint", { fileId: n.id })} /><Btn icon={<Wallpaper size={16} />} label="Set as desktop background" on={() => setAsWallpaper(n.id)} /><Btn icon={<Download size={16} />} label="Download" on={() => exportNode(n, nodeSrc)} /><Btn icon={<Info size={16} />} label="Info" on={() => setInfo(!info)} active={info} /><Btn icon={<Trash2 size={16} />} label="Delete" on={del} /></div>
        <div className="flex-1 min-h-0 flex"><div ref={box} className="flex-1 relative overflow-hidden bg-black/90 flex items-center justify-center select-none" onWheel={(e) => setZoom((z) => Math.max(0.2, Math.min(8, z * (e.deltaY < 0 ? 1.1 : 0.9))))} onPointerDown={drag} onDoubleClick={() => (zoom === 1 ? setZoom(2) : reset())} style={{ cursor: zoom > 1 ? "grab" : "default", touchAction: "none" }}>
          <img src={nodeSrc(n)} alt={n.name} draggable={false} className="max-w-full max-h-full object-contain transition-transform duration-150" style={{ transform: `translate(${pan.x}px, ${pan.y}px) rotate(${rot}deg) scale(${zoom})` }} />
          <button aria-label="Previous photo" className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-14 rounded-md bg-black/40 hover:bg-black/60 text-white flex items-center justify-center" onClick={(e) => { e.stopPropagation(); go(-1); }} onPointerDown={(e) => e.stopPropagation()}><ChevronLeft size={22} /></button>
          <button aria-label="Next photo" className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-14 rounded-md bg-black/40 hover:bg-black/60 text-white flex items-center justify-center" onClick={(e) => { e.stopPropagation(); go(1); }} onPointerDown={(e) => e.stopPropagation()}><ChevronRight size={22} /></button></div>
          {info && <div className="w-56 shrink-0 border-l border-stroke p-4 text-sm overflow-y-auto scroll"><div className="font-semibold mb-3">Info</div>{[["Name", n.name], ["Location", pathOf(nodes, n.parent!)], ["Size", fmtSize(n.size)], ["Modified", new Date(n.modified).toLocaleString()], ["Type", n.mime || "image"]].map(([a, b]) => <div key={a} className="mb-2"><div className="text-xs text-fg2">{a}</div><div className="break-all selectable">{b}</div></div>)}</div>}</div></>)}
    </div>
  );
}
