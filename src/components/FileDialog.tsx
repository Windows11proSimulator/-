import { useMemo, useState } from "react";
import { ArrowUp, X } from "lucide-react";
import { useFS, kids, pathOf, isImage, isText, fmtSize, kindOf } from "../os/fs";
import { NodeIcon } from "../os/icons";

export interface DialogResult { id?: string; parent: string; name: string }
interface Props { mode: "open" | "save"; accept?: "text" | "image" | "any"; defaultName?: string; startFolder?: string; title?: string; onCancel: () => void; onPick: (r: DialogResult) => void }

export function FileDialog({ mode, accept = "any", defaultName = "", startFolder = "documents", title, onCancel, onPick }: Props) {
  const nodes = useFS((s) => s.nodes); const [loc, setLoc] = useState(nodes[startFolder] ? startFolder : "user"); const [name, setName] = useState(defaultName); const [sel, setSel] = useState<string | null>(null); const [confirm, setConfirm] = useState<DialogResult | null>(null);
  const list = useMemo(() => kids(nodes, loc).filter((n) => n.type === "folder" || (n.type === "file" && (accept === "any" || (accept === "image" ? isImage(n) : isText(n) || mode === "save")))).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "folder" ? -1 : 1)), [nodes, loc, accept, mode]);
  const here = nodes[loc]; const quick = ["desktop", "documents", "downloads", "pictures", "music", "videos", "c"];
  const finish = (r: DialogResult) => onPick(r);
  const submit = () => {
    if (mode === "open") { const n = sel ? nodes[sel] : null; if (n?.type === "folder") { setLoc(n.id); setSel(null); } else if (n) finish({ id: n.id, parent: n.parent!, name: n.name }); return; }
    let nm = name.trim(); if (!nm) return; if (accept === "text" && !/\.[a-z0-9]+$/i.test(nm)) nm += ".txt"; if (accept === "image" && !/\.(png|jpe?g|webp)$/i.test(nm)) nm += ".png";
    const exists = kids(nodes, loc).find((k) => k.name.toLowerCase() === nm.toLowerCase() && k.type === "file");
    const r = { id: exists?.id, parent: loc, name: nm };
    if (exists && !confirm) { setConfirm(r); return; } finish(r);
  };
  return (
    <div className="absolute inset-0 z-40 bg-black/30 flex items-center justify-center p-3" onPointerDown={(e) => e.stopPropagation()}>
      <div className="bg-mica text-fg rounded-lg border border-stroke2 shadow-2xl flex flex-col w-full max-w-[640px] h-full max-h-[440px] overflow-hidden" style={{ boxShadow: "var(--shadow-pop)" }}>
        <div className="flex items-center justify-between px-4 h-10 text-sm shrink-0"><span>{title || (mode === "open" ? "Open" : "Save As")}</span><button onClick={onCancel} aria-label="Close" className="w-8 h-8 hover:bg-hov rounded flex items-center justify-center"><X size={16} /></button></div>
        <div className="flex items-center gap-2 px-3 pb-2 shrink-0"><button className="btn btn-ghost !px-2" aria-label="Up" disabled={!here?.parent || here.parent === "root"} onClick={() => { setLoc(here!.parent!); setSel(null); }}><ArrowUp size={16} /></button>
          <div className="input !min-h-8 flex-1 flex items-center truncate">{pathOf(nodes, loc)}</div></div>
        <div className="flex flex-1 min-h-0 border-t border-stroke">
          <div className="w-36 shrink-0 border-r border-stroke p-1.5 overflow-y-auto scroll hidden sm:block">{quick.map((q) => nodes[q] && <button key={q} onClick={() => { setLoc(q); setSel(null); }} className={`w-full flex items-center gap-2 px-2 h-8 rounded text-[13px] hover:bg-hov ${loc === q ? "bg-hov" : ""}`}><NodeIcon node={nodes[q]} size={16} /><span className="truncate">{q === "c" ? "Local Disk (C:)" : nodes[q].name}</span></button>)}</div>
          <div className="flex-1 overflow-y-auto scroll">
            <div className="grid grid-cols-[1fr_90px_110px] px-3 py-1 text-xs text-fg2 border-b border-stroke sticky top-0 bg-mica"><span>Name</span><span>Size</span><span>Type</span></div>
            {list.length === 0 && <div className="text-center text-fg3 text-sm py-10">This folder is empty.</div>}
            {list.map((n) => (
              <div key={n.id} onClick={() => { setSel(n.id); if (n.type === "file") setName(n.name); }} onDoubleClick={() => { if (n.type === "folder") { setLoc(n.id); setSel(null); } else if (mode === "open") finish({ id: n.id, parent: n.parent!, name: n.name }); else { setName(n.name); } }}
                className={`grid grid-cols-[1fr_90px_110px] px-3 h-8 items-center text-[13px] cursor-default ${sel === n.id ? "tile-sel" : "hover:bg-hov"}`}><span className="flex items-center gap-2 truncate"><NodeIcon node={n} size={18} />{n.name}</span><span className="text-fg2 text-xs">{n.type === "file" ? fmtSize(n.size) : ""}</span><span className="text-fg2 text-xs truncate">{kindOf(n)}</span></div>))}
          </div>
        </div>
        <div className="p-3 border-t border-stroke flex flex-col gap-2 shrink-0" style={{ background: "var(--hover)" }}>
          {confirm && <div className="text-sm text-[#d13438]">“{confirm.name}” already exists. Replace it? <button className="underline ml-2" onClick={() => finish(confirm)}>Yes, replace</button> <button className="underline ml-2" onClick={() => setConfirm(null)}>No</button></div>}
          <div className="flex items-center gap-2"><span className="text-[13px] w-20 shrink-0">File name:</span><input className="input" value={mode === "open" && sel ? nodes[sel]?.name || "" : name} readOnly={mode === "open"} onChange={(e) => { setName(e.target.value); setConfirm(null); }} onKeyDown={(e) => e.key === "Enter" && submit()} autoFocus={mode === "save"} />
            <button className="btn btn-accent min-w-[80px]" onClick={submit} disabled={mode === "open" ? !sel : !name.trim()}>{mode === "open" ? "Open" : "Save"}</button><button className="btn min-w-[80px]" onClick={onCancel}>Cancel</button></div>
        </div>
      </div>
    </div>
  );
}
