import { useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent, KeyboardEvent as RKE, MouseEvent as RME } from "react";
import { Settings as Cog, Palette, RefreshCw, ClipboardPaste, FolderPlus, FileText, Terminal as Term, Scissors, Copy, Trash2, Pencil, Info, FolderOpen, Image as Img, ArrowDownUp, LayoutGrid, Eraser } from "lucide-react";
import { useFS, kids, dnd, isImage, kindOf } from "../os/fs";
import type { FSNode } from "../os/fs";
import { useOS, useViewport, useIsMobile } from "../os/store";
import { useSettings } from "../os/settings";
import { NodeIcon } from "../os/icons";
import { TASKBAR_H } from "../os/snap";
import { useWallpaperCss } from "../os/hooks";
import { openNode, newItem, copyIds, paste, deleteIds, showProps, setAsWallpaper } from "../os/actions";
import { showMenu } from "../os/ui";
import type { MenuItem } from "../os/types";

const SIZES = { small: { cw: 76, ch: 80, icon: 32 }, medium: { cw: 88, ch: 100, icon: 48 }, large: { cw: 108, ch: 126, icon: 72 } };
const PAD = 8;

export function Desktop() {
  const nodes = useFS((s) => s.nodes); const ready = useFS((s) => s.ready);
  const { iconSize, showDesktopIcons, autoArrange, sortBy, update_ } = useSettings();
  const { w: vw, h: vh } = useViewport(); const mobile = useIsMobile(); const css = useWallpaperCss("desktop");
  const clip = useOS((s) => s.clip); const renameReq = useOS((s) => s.renameReq); const requestRename = useOS((s) => s.requestRename); const phase = useOS((s) => s.phase);
  const sz = SIZES[iconSize]; const rows = Math.max(1, Math.floor((vh - TASKBAR_H - PAD * 2) / sz.ch)); const cols = Math.max(1, Math.floor((vw - PAD * 2) / sz.cw));
  const items = useMemo(() => kids(nodes, "desktop"), [nodes]);
  const [sel, setSel] = useState<Set<string>>(new Set()); const [renaming, setRenaming] = useState<string | null>(null); const [flash, setFlash] = useState(false);
  const [band, setBand] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const root = useRef<HTMLDivElement>(null); const lp = useRef<any>(null);

  const sorted = (list: FSNode[], by: string | null) => {
    const rank = (n: FSNode) => (n.id.startsWith("sc-") ? 0 : n.type === "folder" ? 1 : 2);
    const k: Record<string, (a: FSNode, b: FSNode) => number> = {
      name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }), size: (a, b) => a.size - b.size,
      type: (a, b) => kindOf(a).localeCompare(kindOf(b)) || a.name.localeCompare(b.name), date: (a, b) => b.modified - a.modified,
    };
    return [...list].sort((a, b) => rank(a) - rank(b) || (k[by || "name"] || k.name)(a, b));
  };
  const cell = (i: number) => ({ c: Math.floor(i / rows), r: i % rows });

  // give un-positioned items (new files, restored items, etc.) a free grid cell
  useEffect(() => {
    if (!ready || phase === "boot") return;
    const missing = items.filter((n) => !n.pos); if (!missing.length) return;
    const taken = new Set(items.filter((n) => n.pos).map((n) => `${n.pos!.c},${n.pos!.r}`)); const upd: Record<string, { c: number; r: number }> = {};
    let i = 0; for (const n of missing) { let p; do { p = cell(i++); } while (taken.has(`${p.c},${p.r}`)); taken.add(`${p.c},${p.r}`); upd[n.id] = p; }
    useFS.getState().setPositions(upd);
  }, [items, rows, ready, phase]); // eslint-disable-line

  const positions = useMemo(() => {
    const m: Record<string, { c: number; r: number }> = {};
    if (autoArrange) sorted(items, sortBy).forEach((n, i) => (m[n.id] = cell(i)));
    else items.forEach((n) => { if (n.pos) m[n.id] = { c: Math.min(n.pos.c, cols - 1), r: Math.min(n.pos.r, rows - 1) }; });
    return m;
  }, [items, autoArrange, sortBy, rows, cols]); // eslint-disable-line

  useEffect(() => { if (renameReq && items.some((i) => i.id === renameReq)) { setRenaming(renameReq); setSel(new Set([renameReq])); requestRename(null); } }, [renameReq, items, requestRename]);

  const doSort = (by: "name" | "size" | "type" | "date") => {
    const m: Record<string, { c: number; r: number }> = {}; sorted(items, by).forEach((n, i) => (m[n.id] = cell(i)));
    useFS.getState().setPositions(m); update_({ sortBy: by });
  };
  const refresh = () => { setFlash(true); setTimeout(() => setFlash(false), 120); };
  const ids = () => [...sel];

  const bgMenu = (): MenuItem[] => [
    { label: "View", icon: <LayoutGrid size={14} />, sub: [
      { label: "Large icons", checked: iconSize === "large", onClick: () => update_({ iconSize: "large" }) }, { label: "Medium icons", checked: iconSize === "medium", onClick: () => update_({ iconSize: "medium" }) },
      { label: "Small icons", checked: iconSize === "small", onClick: () => update_({ iconSize: "small" }) }, { sep: true },
      { label: "Auto arrange icons", checked: autoArrange, onClick: () => update_({ autoArrange: !autoArrange }) }, { label: "Show desktop icons", checked: showDesktopIcons, onClick: () => update_({ showDesktopIcons: !showDesktopIcons }) }] },
    { label: "Sort by", icon: <ArrowDownUp size={14} />, sub: (["name", "size", "type", "date"] as const).map((k) => ({ label: { name: "Name", size: "Size", type: "Item type", date: "Date modified" }[k], checked: sortBy === k, onClick: () => doSort(k) })) },
    { label: "Refresh", icon: <RefreshCw size={14} />, onClick: refresh }, { sep: true },
    { label: "Paste", icon: <ClipboardPaste size={14} />, disabled: !clip, shortcut: "Ctrl+V", onClick: () => paste("desktop") }, { sep: true },
    { label: "New", icon: <FolderPlus size={14} />, sub: [{ label: "Folder", icon: <FolderPlus size={14} />, onClick: () => newItem("desktop", "folder") }, { label: "Text Document", icon: <FileText size={14} />, onClick: () => newItem("desktop", "text") }] }, { sep: true },
    { label: "Display settings", icon: <Cog size={14} />, onClick: () => useOS.getState().openSettings("system/display") },
    { label: "Personalize", icon: <Palette size={14} />, onClick: () => useOS.getState().openSettings("personalization/background") },
    { label: "Open in Terminal", icon: <Term size={14} />, onClick: () => useOS.getState().launch("terminal") },
  ];
  const itemMenu = (n: FSNode): MenuItem[] => {
    const group = sel.has(n.id) ? ids() : [n.id]; const bin = n.id === "sc-recycle";
    const base: MenuItem[] = [{ label: "Open", icon: <FolderOpen size={14} />, onClick: () => openNode(n) }];
    if (isImage(n)) base.push({ label: "Set as desktop background", icon: <Img size={14} />, onClick: () => setAsWallpaper(n.id) });
    if (bin) base.push({ label: "Empty Recycle Bin", icon: <Eraser size={14} />, onClick: () => useOS.getState().msg({ title: "Delete Multiple Items", icon: "warn", message: "Are you sure you want to permanently delete all items in the Recycle Bin?", buttons: [{ label: "Yes", primary: true, onClick: () => useFS.getState().emptyTrash() }, { label: "No" }] }) });
    return [...base, { sep: true },
      { label: "Cut", icon: <Scissors size={14} />, shortcut: "Ctrl+X", disabled: n.id.startsWith("sc-"), onClick: () => copyIds(group, "cut") }, { label: "Copy", icon: <Copy size={14} />, shortcut: "Ctrl+C", disabled: n.id.startsWith("sc-"), onClick: () => copyIds(group, "copy") },
      { label: "Rename", icon: <Pencil size={14} />, shortcut: "F2", disabled: n.id.startsWith("sc-") && n.id !== "sc-edge" ? true : false, onClick: () => setRenaming(n.id) },
      { label: "Delete", icon: <Trash2 size={14} />, shortcut: "Del", disabled: n.id.startsWith("sc-"), onClick: () => deleteIds(group) }, { sep: true },
      { label: "Properties", icon: <Info size={14} />, shortcut: "Alt+Enter", onClick: () => showProps(group) }];
  };

  const onKey = (e: RKE) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.key === "F2" && sel.size === 1) { setRenaming([...sel][0]); e.preventDefault(); }
    else if (e.key === "Delete" && sel.size) { deleteIds(ids().filter((i) => !i.startsWith("sc-"))); e.preventDefault(); }
    else if (e.key === "Enter" && sel.size) { items.filter((n) => sel.has(n.id)).forEach(openNode); }
    else if (ctrl && e.key.toLowerCase() === "a") { setSel(new Set(items.map((i) => i.id))); e.preventDefault(); }
    else if (ctrl && e.key.toLowerCase() === "c") copyIds(ids(), "copy");
    else if (ctrl && e.key.toLowerCase() === "x") copyIds(ids(), "cut");
    else if (ctrl && e.key.toLowerCase() === "v") paste("desktop");
    else if (e.key === "Escape") setSel(new Set());
  };

  // drag & drop -----------------------------------------------------------
  const dropCell = (e: DragEvent) => { const r = root.current!.getBoundingClientRect(); return { c: Math.max(0, Math.min(cols - 1, Math.floor((e.clientX - r.left - PAD) / sz.cw))), r: Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - r.top - PAD) / sz.ch))) }; };
  const onDropBg = (e: DragEvent) => {
    e.preventDefault(); const fs = useFS.getState(); const moving = dnd.ids.filter((i) => fs.nodes[i]); if (!moving.length) return; dnd.ids = [];
    const target = dropCell(e); const occupied = new Set(items.filter((n) => !moving.includes(n.id) && positions[n.id]).map((n) => `${positions[n.id].c},${positions[n.id].r}`));
    const free = (p: { c: number; r: number }) => { let q = p; let k = 0; while (occupied.has(`${q.c},${q.r}`) && k++ < 400) { q = { c: q.c + (q.r + 1 >= rows ? 1 : 0), r: (q.r + 1) % rows }; } occupied.add(`${q.c},${q.r}`); return q; };
    const fromDesk = moving.filter((i) => fs.nodes[i].parent === "desktop"); const others = moving.filter((i) => fs.nodes[i].parent !== "desktop");
    if (autoArrange && fromDesk.length) return;
    const anchor = positions[fromDesk[0]] || target; const upd: Record<string, { c: number; r: number }> = {};
    fromDesk.forEach((i, idx) => { const o = positions[i] || anchor; upd[i] = free({ c: Math.max(0, Math.min(cols - 1, o.c + target.c - anchor.c)), r: Math.max(0, Math.min(rows - 1, o.r + target.r - anchor.r)) }); void idx; });
    if (others.length) { if (e.ctrlKey) fs.copy(others, "desktop"); else fs.move(others, "desktop"); }
    fs.setPositions(upd);
    if (others.length) setTimeout(() => { const n2 = useFS.getState().nodes; const un = kids(n2, "desktop").filter((n) => !n.pos); let t = target; const u2: Record<string, { c: number; r: number }> = {}; un.forEach((n) => { t = free(t); u2[n.id] = t; }); useFS.getState().setPositions(u2); }, 0);
  };
  const onDropItem = (e: DragEvent, n: FSNode) => {
    const fs = useFS.getState(); const moving = dnd.ids.filter((i) => i !== n.id && fs.nodes[i]);
    if (n.id === "sc-recycle") { e.preventDefault(); e.stopPropagation(); fs.trash(moving); dnd.ids = []; return; }
    if (n.type !== "folder" || !moving.length) return; e.preventDefault(); e.stopPropagation(); dnd.ids = [];
    if (e.ctrlKey) fs.copy(moving, n.id); else fs.move(moving, n.id);
  };

  // rubber band -------------------------------------------------------
  const startBand = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-id]") || e.button !== 0) return;
    root.current?.focus(); useOS.getState().closeMenu(); useOS.getState().setPanel(null);
    const r = root.current!.getBoundingClientRect(); const sx = e.clientX - r.left, sy = e.clientY - r.top; const base = e.ctrlKey ? new Set(sel) : new Set<string>(); setSel(base); let moved = false;
    const mv = (ev: PointerEvent) => {
      const x = ev.clientX - r.left, y = ev.clientY - r.top; if (!moved && Math.hypot(x - sx, y - sy) < 4) return; moved = true;
      const b = { x: Math.min(x, sx), y: Math.min(y, sy), w: Math.abs(x - sx), h: Math.abs(y - sy) }; setBand(b);
      const s = new Set(base); root.current!.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => { const q = el.getBoundingClientRect(); const ix = q.left - r.left, iy = q.top - r.top; if (ix < b.x + b.w && ix + q.width > b.x && iy < b.y + b.h && iy + q.height > b.y) s.add(el.dataset.id!); }); setSel(s);
    };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); setBand(null); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };

  const onPD = (e: React.PointerEvent) => {
    if (e.pointerType !== "touch") return; const { clientX, clientY, target } = e; clearTimeout(lp.current);
    lp.current = setTimeout(() => target.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX, clientY })), 650);
  };
  const cancelLp = () => clearTimeout(lp.current);

  const iconClick = (e: RME, n: FSNode) => {
    e.stopPropagation(); root.current?.focus();
    if (e.ctrlKey || e.metaKey) setSel((s) => { const t = new Set(s); t.has(n.id) ? t.delete(n.id) : t.add(n.id); return t; });
    else { setSel(new Set([n.id])); if (mobile) openNode(n); else if (sel.size === 1 && sel.has(n.id) && !renaming && (e.detail === 1) && Date.now() - lastClick.current > 700 && Date.now() - lastClick.current < 1800 && lastId.current === n.id && n.id !== "sc-recycle" && !n.id.startsWith("sc-")) setRenaming(n.id); }
    lastClick.current = Date.now(); lastId.current = n.id;
  };
  const lastClick = useRef(0); const lastId = useRef("");

  return (
    <div ref={root} tabIndex={0} className="absolute inset-0 overflow-hidden outline-none" style={{ zIndex: 1 }} onKeyDown={onKey}
      onPointerDown={(e) => { startBand(e); onPD(e); }} onPointerUp={cancelLp} onPointerMove={(e) => { if (e.pointerType === "touch" && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) cancelLp(); }} onPointerCancel={cancelLp}
      onContextMenu={(e) => { if ((e.target as HTMLElement).closest("[data-id]")) return; setSel(new Set()); showMenu(e, bgMenu()); }}
      onDragOver={(e) => { e.preventDefault(); }} onDrop={onDropBg}>
      <div className="absolute inset-0" style={{ background: css }} />
      {showDesktopIcons && (
        <div className="absolute inset-0" style={{ opacity: flash ? 0 : 1, transition: "opacity .08s" }}>
          {items.map((n) => {
            const p = positions[n.id]; if (!p) return null; const isSel = sel.has(n.id); const cut = clip?.mode === "cut" && clip.ids.includes(n.id);
            return (
              <div key={n.id} data-id={n.id} draggable={renaming !== n.id} onDragStart={(e) => { dnd.ids = sel.has(n.id) ? ids() : [n.id]; if (!sel.has(n.id)) setSel(new Set([n.id])); e.dataTransfer.setData("text/plain", n.name); e.dataTransfer.effectAllowed = "copyMove"; }}
                onDragEnd={() => (dnd.ids = [])} onDragOver={(e) => { if (n.type === "folder" || n.id === "sc-recycle") e.preventDefault(); }} onDrop={(e) => onDropItem(e, n)}
                onClick={(e) => iconClick(e, n)} onDoubleClick={(e) => { e.stopPropagation(); if (!mobile) openNode(n); }}
                onContextMenu={(e) => { if (!sel.has(n.id)) setSel(new Set([n.id])); showMenu(e, itemMenu(n)); }}
                className={`absolute flex flex-col items-center rounded-[4px] cursor-default border ${isSel ? "bg-[rgba(76,160,255,.30)] border-[rgba(120,190,255,.55)]" : "border-transparent hover:bg-white/10"}`}
                style={{ left: PAD + p.c * sz.cw, top: PAD + p.r * sz.ch, width: sz.cw, height: sz.ch, padding: "6px 2px 2px", opacity: cut ? 0.5 : 1, transition: "left .12s, top .12s" }}>
                <div className="icon-shadow pointer-events-none"><NodeIcon node={n} size={sz.icon} thumb /></div>
                {renaming === n.id ? <RenameInput node={n} onDone={() => setRenaming(null)} /> :
                  <div className="desk-label text-white text-[12px] leading-[14px] text-center mt-1 truncate2 w-full px-0.5 pointer-events-none" style={{ textShadow: "0 1px 3px rgba(0,0,0,.9)" }}>{n.name}</div>}
              </div>);
          })}
        </div>)}
      {band && <div className="selbox" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
    </div>
  );
}

function RenameInput({ node, onDone }: { node: FSNode; onDone: () => void }) {
  const [v, setV] = useState(node.name); const ref = useRef<HTMLTextAreaElement>(null); const done = useRef(false);
  useEffect(() => { const el = ref.current!; el.focus(); const dot = node.type === "file" ? node.name.lastIndexOf(".") : -1; el.setSelectionRange(0, dot > 0 ? dot : node.name.length); }, [node]);
  const commit = () => { if (done.current) return; done.current = true; if (v.trim() && v !== node.name) useFS.getState().rename(node.id, v); onDone(); };
  return <textarea ref={ref} value={v} rows={2} onChange={(e) => setV(e.target.value)} onBlur={commit} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
    onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); commit(); } if (e.key === "Escape") { done.current = true; onDone(); } }}
    className="w-full text-[12px] leading-[14px] text-center bg-white text-black border border-[var(--accent)] outline-none resize-none mt-1 rounded-[2px] selectable" style={{ height: 32 }} />;
}
