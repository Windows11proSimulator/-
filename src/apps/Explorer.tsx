import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DragEvent, MouseEvent as RME } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, ChevronRight, Clipboard, Copy, Download, FilePlus, FolderPlus, Info, LayoutGrid, List, Menu as MenuI, MoreHorizontal, Pencil, Plus, RefreshCw, Scissors, Search, Trash2, Undo2, Upload, X, Home, Eraser, Rows3, SortAsc, Image as ImgI } from "lucide-react";
import type { AppProps, MenuItem } from "../os/types";
import { useFS, kids, kindOf, fmtSize, pathOf, resolvePath, searchNodes, dnd, isImage, exportNode, exportAll, importBackup, totalBytes, isUnder } from "../os/fs";
import type { FSNode } from "../os/fs";
import { nodeSrc } from "../os/assets";
import { useOS, useIsMobile } from "../os/store";
import { NodeIcon, AppIcon } from "../os/icons";
import { showMenu } from "../os/ui";
import { openNode, newItem, copyIds, paste, deleteIds, showProps, setAsWallpaper } from "../os/actions";

type View = "large" | "medium" | "small" | "list" | "details" | "tiles";
type SortKey = "name" | "modified" | "type" | "size";
const QUICK = ["desktop", "downloads", "documents", "pictures", "music", "videos"];
const LIBS = ["desktop", "documents", "downloads", "music", "pictures", "videos"];
const when = (t: number) => new Date(t).toLocaleString([], { year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "2-digit" });

const Cmd = ({ icon, label, on, disabled, text }: { icon: React.ReactNode; label: string; on: (e: RME) => void; disabled?: boolean; text?: string }) => <button aria-label={label} title={label} disabled={disabled} onClick={on} className="h-8 min-w-8 px-1.5 rounded-[4px] flex items-center justify-center gap-1.5 text-[13px] hover:bg-hov active:bg-prs disabled:opacity-35 disabled:pointer-events-none shrink-0">{icon}{text}</button>;
const Sep = () => <span className="w-px h-5 bg-stroke mx-1 shrink-0" />;

export default function Explorer({ winId, props }: AppProps) {
  const nodes = useFS((s) => s.nodes); const clip = useOS((s) => s.clip); const renameReq = useOS((s) => s.renameReq); const mobile = useIsMobile(); const st = useOS.getState;
  const [hist, setHist] = useState<string[]>([props?.loc || "home"]); const [hi, setHi] = useState(0); const loc = hist[hi];
  const [view, setView] = useState<View>("details"); const [sort, setSort] = useState<{ k: SortKey; asc: boolean }>({ k: "name", asc: true });
  const [sel, setSel] = useState<Set<string>>(new Set(props?.select ? [props.select] : [])); const [renaming, setRenaming] = useState<string | null>(null); const [q, setQ] = useState("");
  const [addrEdit, setAddrEdit] = useState(false); const [addr, setAddr] = useState(""); const [side, setSide] = useState(!mobile); const [expanded, setExpanded] = useState<Set<string>>(new Set(["root", "c", "users", "user"]));
  const [band, setBand] = useState<{ x: number; y: number; w: number; h: number } | null>(null); const [dropOn, setDropOn] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null); const body = useRef<HTMLDivElement>(null); const anchor = useRef<string | null>(null); const fileIn = useRef<HTMLInputElement>(null); const bakIn = useRef<HTMLInputElement>(null);
  const special = loc === "home" || loc === "root"; const isBin = loc === "recycle"; const canWrite = !special && !isBin;

  const go = useCallback((to: string) => { if (to === loc) return; setHist((h) => [...h.slice(0, hi + 1), to]); setHi((i) => i + 1); setSel(new Set()); setQ(""); setRenaming(null); }, [hi, loc]);
  const back = () => { if (hi > 0) { setHi(hi - 1); setSel(new Set()); setQ(""); } };
  const fwd = () => { if (hi < hist.length - 1) { setHi(hi + 1); setSel(new Set()); setQ(""); } };
  const upTo = () => { const n = nodes[loc]; if (loc === "home") return; if (loc === "root") return go("home"); if (loc === "recycle") return go("root"); if (n?.parent) go(n.parent); };
  const exists = nodes[loc] || special; useEffect(() => { if (!exists) go("home"); }, [exists]); // eslint-disable-line

  const locName = loc === "home" ? "Home" : loc === "root" ? "This PC" : nodes[loc]?.name || "Explorer";
  useEffect(() => { st().setTitle(winId, locName); }, [locName, winId]); // eslint-disable-line

  const items = useMemo(() => {
    if (special) return [] as FSNode[];
    let list = q.trim() ? searchNodes(nodes, loc, q.trim()) : kids(nodes, loc);
    const dir = sort.asc ? 1 : -1;
    list = [...list].sort((a, b) => { const fa = a.type === "folder" ? 0 : 1, fb = b.type === "folder" ? 0 : 1; if (fa !== fb && !(sort.k === "size" || sort.k === "modified") ) return fa - fb; if (fa !== fb) return fa - fb;
      const r = sort.k === "name" ? a.name.localeCompare(b.name, undefined, { numeric: true }) : sort.k === "modified" ? a.modified - b.modified : sort.k === "type" ? kindOf(a).localeCompare(kindOf(b)) || a.name.localeCompare(b.name) : a.size - b.size; return r * dir; });
    return list;
  }, [nodes, loc, q, sort, special]);
  const recent = useMemo(() => (loc === "home" ? Object.values(nodes).filter((n) => n.type === "file" && isUnder(nodes, n.id, "user")).sort((a, b) => (b.opened ?? b.modified) - (a.opened ?? a.modified)).slice(0, 8) : []), [nodes, loc]);
  const order = loc === "home" ? [...QUICK.map((i) => nodes[i]).filter(Boolean), ...recent] : items;

  useEffect(() => { if (renameReq && items.some((i) => i.id === renameReq)) { setRenaming(renameReq); setSel(new Set([renameReq])); st().requestRename(null); } }, [renameReq, items]); // eslint-disable-line
  const selNodes = order.filter((n) => sel.has(n.id)); const ids = [...sel];
  const open = (n: FSNode) => { if (n.type === "folder") go(n.id); else openNode(n); };
  const select = (e: RME, n: FSNode) => {
    e.stopPropagation(); root.current?.focus();
    if (e.shiftKey && anchor.current) { const a = order.findIndex((x) => x.id === anchor.current), b = order.findIndex((x) => x.id === n.id); const [s, t] = a < b ? [a, b] : [b, a]; setSel(new Set(order.slice(s, t + 1).map((x) => x.id))); }
    else if (e.ctrlKey || e.metaKey) { setSel((s) => { const t = new Set(s); t.has(n.id) ? t.delete(n.id) : t.add(n.id); return t; }); anchor.current = n.id; }
    else { setSel(new Set([n.id])); anchor.current = n.id; if (mobile && n.type !== "folder") { /* single tap selects only */ } else if (mobile) open(n); }
  };
  const doRename = () => { if (sel.size === 1) setRenaming(ids[0]); };
  const doDelete = () => { if (ids.length) { deleteIds(ids); setSel(new Set()); } };
  const doPaste = () => { if (canWrite) { const c = paste(loc); if (c.length) setSel(new Set(c)); } };
  const pasteTo = (id: string) => { paste(id); };
  const importInto = loc === "home" || loc === "root" ? "documents" : loc;
  const doImport = async (files: FileList | File[]) => { if (isBin || !files.length) return; const r = await useFS.getState().importFiles(importInto, files); st().notify({ appId: "explorer", title: "Files imported", body: `${r.length} file${r.length === 1 ? "" : "s"} copied into the simulated ${nodes[importInto]?.name || "folder"} (stored in this browser only).` }); if (importInto !== loc) go(importInto); setSel(new Set(r)); };

  const bgMenu = (): MenuItem[] => [
    { label: "View", icon: <LayoutGrid size={14} />, sub: viewItems() }, { label: "Sort by", icon: <SortAsc size={14} />, sub: sortItems() }, { label: "Refresh", icon: <RefreshCw size={14} />, onClick: () => setSel(new Set(sel)) }, { sep: true },
    { label: "Paste", icon: <Clipboard size={14} />, shortcut: "Ctrl+V", disabled: !clip || !canWrite, onClick: doPaste }, { sep: true },
    { label: "New", icon: <Plus size={14} />, disabled: !canWrite, sub: [{ label: "Folder", icon: <FolderPlus size={14} />, onClick: () => newItem(loc, "folder") }, { label: "Text Document", icon: <FilePlus size={14} />, onClick: () => newItem(loc, "text") }] },
    { label: "Import files…", icon: <Upload size={14} />, disabled: isBin, onClick: () => fileIn.current?.click() },
    ...(isBin ? [{ label: "Empty Recycle Bin", icon: <Eraser size={14} />, onClick: emptyBin }] : []),
    { sep: true }, { label: "Properties", icon: <Info size={14} />, disabled: special, onClick: () => showProps([loc]) },
  ];
  const itemMenu = (n: FSNode): MenuItem[] => {
    const group = sel.has(n.id) ? ids : [n.id]; const single = group.length === 1;
    if (isBin || n.parent === "recycle") return [{ label: "Restore", icon: <Undo2 size={14} />, onClick: () => useFS.getState().restore(group) }, { sep: true }, { label: "Cut", icon: <Scissors size={14} />, onClick: () => copyIds(group, "cut") }, { label: "Delete permanently", icon: <Trash2 size={14} />, onClick: () => deleteIds(group) }, { sep: true }, { label: "Properties", icon: <Info size={14} />, onClick: () => showProps(group) }];
    return [
      { label: "Open", icon: <ArrowRight size={14} />, onClick: () => open(n) },
      ...(n.type === "folder" && single ? [{ label: "Open in new window", icon: <Plus size={14} />, onClick: () => st().launch("explorer", { loc: n.id }) }] : []),
      ...(n.type === "file" && single && !isImage(n) ? [{ label: "Open with Notepad", icon: <AppIcon id="notepad" size={14} />, onClick: () => st().launch("notepad", { fileId: n.id }) }] : []),
      ...(isImage(n) && single ? [{ label: "Set as desktop background", icon: <ImgI size={14} />, onClick: () => setAsWallpaper(n.id) }] : []),
      ...(n.type === "file" && single ? [{ label: "Download (export)", icon: <Download size={14} />, onClick: () => exportNode(n, nodeSrc) }] : []), { sep: true },
      { label: "Cut", icon: <Scissors size={14} />, shortcut: "Ctrl+X", onClick: () => copyIds(group, "cut") }, { label: "Copy", icon: <Copy size={14} />, shortcut: "Ctrl+C", onClick: () => copyIds(group, "copy") },
      ...(n.type === "folder" && single ? [{ label: "Paste into folder", icon: <Clipboard size={14} />, disabled: !clip, onClick: () => pasteTo(n.id) }] : []), { sep: true },
      { label: "Rename", icon: <Pencil size={14} />, shortcut: "F2", disabled: !single || ["c", "user", "users"].includes(n.id), onClick: () => setRenaming(n.id) }, { label: "Delete", icon: <Trash2 size={14} />, shortcut: "Del", onClick: () => { deleteIds(group); setSel(new Set()); } }, { sep: true },
      { label: "Properties", icon: <Info size={14} />, shortcut: "Alt+Enter", onClick: () => showProps(group) }];
  };
  const emptyBin = () => st().msg({ title: "Delete Multiple Items", icon: "warn", message: "Are you sure you want to permanently delete all items in the Recycle Bin?", buttons: [{ label: "Yes", primary: true, onClick: () => useFS.getState().emptyTrash() }, { label: "No" }] });
  const viewItems = (): MenuItem[] => ([["large", "Extra large icons"], ["medium", "Medium icons"], ["small", "Small icons"], ["list", "List"], ["details", "Details"], ["tiles", "Tiles"]] as [View, string][]).map(([v, l]) => ({ label: l, checked: view === v, onClick: () => setView(v) }));
  const sortItems = (): MenuItem[] => [...([["name", "Name"], ["modified", "Date modified"], ["type", "Type"], ["size", "Size"]] as [SortKey, string][]).map(([k, l]) => ({ label: l, checked: sort.k === k, onClick: () => setSort({ ...sort, k }) })), { sep: true }, { label: "Ascending", checked: sort.asc, onClick: () => setSort({ ...sort, asc: true }) }, { label: "Descending", checked: !sort.asc, onClick: () => setSort({ ...sort, asc: false }) }];
  const pop = (e: RME, items: MenuItem[]) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); e.stopPropagation(); showMenu({ clientX: r.left, clientY: r.bottom + 2 }, items); };

  const onKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement; if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return; const c = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
    if (e.key === "F2") { doRename(); e.preventDefault(); } else if (e.key === "Delete") { doDelete(); e.preventDefault(); } else if (e.key === "Enter" && e.altKey) { showProps(ids.length ? ids : [loc]); e.preventDefault(); } else if (e.key === "Enter") { selNodes.forEach(open); }
    else if (c && k === "a") { setSel(new Set(order.map((n) => n.id))); e.preventDefault(); } else if (c && k === "c") copyIds(ids, "copy"); else if (c && k === "x") copyIds(ids, "cut"); else if (c && k === "v") doPaste();
    else if (c && e.shiftKey && k === "n") { if (canWrite) newItem(loc, "folder"); e.preventDefault(); } else if (e.key === "Backspace" || (e.altKey && e.key === "ArrowLeft")) { back(); e.preventDefault(); } else if (e.altKey && e.key === "ArrowRight") fwd(); else if (e.altKey && e.key === "ArrowUp") upTo();
    else if (e.key === "F5") setSel(new Set(sel)); else if (c && k === "f") { (root.current?.querySelector("#ex-search") as HTMLInputElement)?.focus(); e.preventDefault(); }
    else if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key) && order.length) { e.preventDefault(); const cur = order.findIndex((n) => n.id === anchor.current); const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1; const nx = order[Math.max(0, Math.min(order.length - 1, cur < 0 ? 0 : cur + step))]; setSel(new Set([nx.id])); anchor.current = nx.id; }
    else if (e.key === "Escape") setSel(new Set());
  };

  // rubber-band selection
  const startBand = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-id]") || e.button !== 0) return; root.current?.focus(); const box = body.current!; const r = box.getBoundingClientRect(); const base = e.ctrlKey ? new Set(sel) : new Set<string>(); setSel(base); const sx = e.clientX, sy = e.clientY; let moved = false;
    const mv = (ev: PointerEvent) => { if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; moved = true; const b = { l: Math.min(sx, ev.clientX), t: Math.min(sy, ev.clientY), r: Math.max(sx, ev.clientX), b: Math.max(sy, ev.clientY) };
      setBand({ x: b.l - r.left + box.scrollLeft, y: b.t - r.top + box.scrollTop, w: b.r - b.l, h: b.b - b.t }); const s = new Set(base);
      box.querySelectorAll<HTMLElement>("[data-id]").forEach((el) => { const q2 = el.getBoundingClientRect(); if (q2.left < b.r && q2.right > b.l && q2.top < b.b && q2.bottom > b.t) s.add(el.dataset.id!); }); setSel(s); };
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); setBand(null); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up);
  };

  // drag & drop
  const dropInto = (e: DragEvent, target: string) => {
    e.preventDefault(); e.stopPropagation(); setDropOn(null); const fs = useFS.getState(); const m = dnd.ids.filter((i) => fs.nodes[i] && i !== target); dnd.ids = [];
    if (e.dataTransfer.files?.length && !m.length) { void doImport(e.dataTransfer.files); return; } if (!m.length) return;
    if (target === "recycle") fs.trash(m); else if (target === "home" || target === "root") return; else if (e.ctrlKey) fs.copy(m, target); else fs.move(m, target);
  };
  const dragProps = (n: FSNode) => ({
    draggable: renaming !== n.id && n.parent !== "recycle", onDragStart: (e: DragEvent) => { dnd.ids = sel.has(n.id) ? ids : [n.id]; if (!sel.has(n.id)) setSel(new Set([n.id])); e.dataTransfer.setData("text/plain", n.name); e.dataTransfer.effectAllowed = "copyMove"; }, onDragEnd: () => { dnd.ids = []; setDropOn(null); },
    onDragOver: (e: DragEvent) => { if (n.type === "folder" && !dnd.ids.includes(n.id)) { e.preventDefault(); e.stopPropagation(); setDropOn(n.id); } }, onDragLeave: () => setDropOn((d) => (d === n.id ? null : d)), onDrop: (e: DragEvent) => { if (n.type === "folder") dropInto(e, n.id); },
  });

  const iconSz = view === "large" ? 96 : view === "medium" ? 48 : 16; const gridW = view === "large" ? 120 : view === "medium" ? 96 : 0;
  const renderItem = (n: FSNode) => {
    const isSel = sel.has(n.id); const cut = clip?.mode === "cut" && clip.ids.includes(n.id); const hot = dropOn === n.id;
    const nameEl = renaming === n.id ? <RenameBox node={n} onDone={() => setRenaming(null)} wide={view === "details" || view === "list" || view === "small" || view === "tiles"} /> : <span className={view === "large" || view === "medium" ? "truncate2 text-center w-full" : "truncate"}>{n.name}</span>;
    const common = { key: n.id, "data-id": n.id, ...dragProps(n), onClick: (e: RME) => select(e, n), onDoubleClick: (e: RME) => { e.stopPropagation(); open(n); }, onContextMenu: (e: RME) => { if (!sel.has(n.id)) { setSel(new Set([n.id])); anchor.current = n.id; } showMenu(e, itemMenu(n)); } };
    const cls = `cursor-default rounded-[4px] ${isSel ? "tile-sel" : "tile-hov"} ${hot ? "ring-2 ring-accent" : ""} ${cut ? "opacity-50" : ""}`;
    if (view === "details") return (
      <div {...(common as any)} className={`${cls} grid items-center h-8 px-2 text-[13px]`} style={{ gridTemplateColumns: "minmax(160px,1fr) 150px 120px 80px" }}>
        <span className="flex items-center gap-2 min-w-0"><NodeIcon node={n} size={18} />{nameEl}{q && <span className="text-[11px] text-fg3 truncate ml-1">{pathOf(nodes, n.parent!)}</span>}</span><span className="text-fg2 text-xs truncate">{when(n.modified)}</span><span className="text-fg2 text-xs truncate">{kindOf(n)}</span><span className="text-fg2 text-xs text-right pr-2">{n.type === "file" ? fmtSize(n.size) : ""}</span></div>);
    if (view === "list" || view === "small") return <div {...(common as any)} className={`${cls} flex items-center gap-2 h-7 px-2 text-[13px]`} style={{ width: 230 }}><NodeIcon node={n} size={16} />{nameEl}</div>;
    if (view === "tiles") return <div {...(common as any)} className={`${cls} flex items-center gap-3 p-2`} style={{ width: 250 }}><NodeIcon node={n} size={44} thumb /><div className="min-w-0 text-[13px]">{nameEl}<div className="text-xs text-fg2 truncate">{kindOf(n)}</div>{n.type === "file" && <div className="text-xs text-fg2">{fmtSize(n.size)}</div>}</div></div>;
    return <div {...(common as any)} className={`${cls} flex flex-col items-center gap-1 p-2 text-[13px]`} style={{ width: gridW }}><NodeIcon node={n} size={iconSz} thumb />{nameEl}</div>;
  };

  // ------- sidebar -------
  const sideRow = ({ id, label, depth = 0, tree = false }: { id: string; label?: string; depth?: number; tree?: boolean }): React.ReactNode => {
    const n = nodes[id]; const active = loc === id; const folders = tree ? kids(nodes, id).filter((k) => k.type === "folder") : []; const ex = expanded.has(id);
    return (
      <div>
        <div className={`flex items-center h-8 rounded-[4px] text-[13px] cursor-default relative ${active ? "bg-hov" : "hover:bg-hov"} ${dropOn === id ? "ring-2 ring-accent" : ""}`} style={{ paddingLeft: 4 + depth * 14 }} onClick={() => go(id)}
          onDragOver={(e) => { if (id !== "root") { e.preventDefault(); setDropOn(id); } }} onDragLeave={() => setDropOn((d) => (d === id ? null : d))} onDrop={(e) => dropInto(e, id)}>
          {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded bg-accent" />}
          <span className="w-5 h-5 flex items-center justify-center shrink-0" onClick={(e) => { if (tree && folders.length) { e.stopPropagation(); setExpanded((s) => { const t = new Set(s); t.has(id) ? t.delete(id) : t.add(id); return t; }); } }}>{tree && folders.length > 0 && <ChevronRight size={12} className={`transition-transform text-fg2 ${ex ? "rotate-90" : ""}`} />}</span>
          {n ? <NodeIcon node={n} size={18} /> : id === "home" ? <Home size={16} className="text-accent mx-0.5" /> : null}<span className="ml-2 truncate">{label || n?.name}</span></div>
        {tree && ex && folders.sort((a, b) => a.name.localeCompare(b.name)).map((f) => <Fragment key={f.id}>{sideRow({ id: f.id, depth: depth + 1, tree: true })}</Fragment>)}
      </div>);
  };
  const crumbs = useMemo(() => { if (loc === "home") return [{ id: "home", label: "Home" }]; if (loc === "root") return [{ id: "root", label: "This PC" }]; if (loc === "recycle") return [{ id: "root", label: "This PC" }, { id: "recycle", label: "Recycle Bin" }]; const a: { id: string; label: string }[] = []; let c: FSNode | undefined = nodes[loc]; let g = 0; while (c && g++ < 20) { a.unshift({ id: c.id, label: c.name }); c = c.parent ? nodes[c.parent] : undefined; } return a; }, [loc, nodes]);
  const submitAddr = () => { const id = resolvePath(nodes, addr, "user"); setAddrEdit(false); if (id && nodes[id]?.type === "folder") go(id); else if (id && nodes[id]) openNode(nodes[id]); else st().msg({ title: "File Explorer", icon: "error", message: `Windows can't find '${addr}'. Check the spelling and try again.` }); };
  const used = totalBytes(nodes); const baseUsed = 118 * 1073741824; const total = 237 * 1073741824;

  return (
    <div ref={root} tabIndex={0} onKeyDown={onKey} className="flex flex-col h-full bg-mica outline-none text-fg"
      onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }} onDrop={(e) => { if (e.dataTransfer.files?.length) { e.preventDefault(); void doImport(e.dataTransfer.files); } }}>
      <input ref={fileIn} type="file" multiple hidden onChange={(e) => { if (e.target.files) void doImport(e.target.files); e.target.value = ""; }} />
      <input ref={bakIn} type="file" accept="application/json" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { const ok = await importBackup(f); st().msg({ title: "Restore backup", icon: ok ? "info" : "error", message: ok ? "Backup restored. Your simulated filesystem was replaced with the backup contents." : "That file isn't a valid backup created by this simulation." }); go("home"); } }} />
      {/* command bar */}
      <div className="flex items-center px-2 h-11 shrink-0 overflow-x-auto gap-0.5 scroll" style={{ scrollbarWidth: "none" }}>
        <Cmd icon={<Plus size={16} />} text="New" label="New" disabled={!canWrite} on={(e) => pop(e, [{ label: "Folder", icon: <FolderPlus size={14} />, shortcut: "Ctrl+Shift+N", onClick: () => newItem(loc, "folder") }, { label: "Text Document", icon: <FilePlus size={14} />, onClick: () => newItem(loc, "text") }])} /><Sep />
        <Cmd icon={<Scissors size={16} />} label="Cut" disabled={!sel.size} on={() => copyIds(ids, "cut")} /><Cmd icon={<Copy size={16} />} label="Copy" disabled={!sel.size} on={() => copyIds(ids, "copy")} /><Cmd icon={<Clipboard size={16} />} label="Paste" disabled={!clip || !canWrite} on={doPaste} />
        <Cmd icon={<Pencil size={16} />} label="Rename" disabled={sel.size !== 1} on={doRename} /><Cmd icon={<Trash2 size={16} />} label="Delete" disabled={!sel.size} on={doDelete} /><Sep />
        <Cmd icon={<SortAsc size={16} />} text="Sort" label="Sort" disabled={special} on={(e) => pop(e, sortItems())} /><Cmd icon={<Rows3 size={16} />} text="View" label="View" on={(e) => pop(e, viewItems())} />
        {isBin && <><Sep /><Cmd icon={<Eraser size={16} />} text="Empty Recycle Bin" label="Empty Recycle Bin" on={emptyBin} /><Cmd icon={<Undo2 size={16} />} text="Restore" label="Restore selected" disabled={!sel.size} on={() => { useFS.getState().restore(ids); setSel(new Set()); }} /></>}
        <Cmd icon={<MoreHorizontal size={16} />} label="See more" on={(e) => pop(e, [
          { label: "Select all", shortcut: "Ctrl+A", onClick: () => setSel(new Set(order.map((n) => n.id))) }, { label: "Select none", onClick: () => setSel(new Set()) }, { label: "Invert selection", onClick: () => setSel(new Set(order.filter((n) => !sel.has(n.id)).map((n) => n.id))) }, { sep: true },
          { label: "Import files from your computer…", icon: <Upload size={14} />, disabled: isBin, onClick: () => fileIn.current?.click() }, { label: "Download selected file", icon: <Download size={14} />, disabled: !(selNodes.length === 1 && selNodes[0].type === "file"), onClick: () => exportNode(selNodes[0], nodeSrc) },
          { label: "Export full backup (.json)", icon: <Download size={14} />, onClick: exportAll }, { label: "Restore from backup…", icon: <Upload size={14} />, onClick: () => bakIn.current?.click() }, { sep: true }, { label: "Properties", icon: <Info size={14} />, disabled: special && !sel.size, onClick: () => showProps(ids.length ? ids : [loc]) }])} />
      </div>
      {/* navigation row */}
      <div className="flex items-center gap-1 px-2 pb-2 shrink-0">
        {mobile && <Cmd icon={<MenuI size={16} />} label="Navigation pane" on={() => setSide(!side)} />}
        <Cmd icon={<ArrowLeft size={16} />} label="Back" disabled={hi === 0} on={back} /><Cmd icon={<ArrowRight size={16} />} label="Forward" disabled={hi >= hist.length - 1} on={fwd} /><Cmd icon={<ArrowUp size={16} />} label="Up" disabled={loc === "home"} on={upTo} /><Cmd icon={<RefreshCw size={15} />} label="Refresh" on={() => setSel(new Set(sel))} />
        <div className="flex-1 min-w-0 h-8 rounded-[4px] border border-stroke bg-ctrl flex items-center px-1 overflow-hidden" onClick={() => { if (!addrEdit) { setAddr(loc === "home" ? "" : loc === "root" ? "This PC" : pathOf(nodes, loc)); setAddrEdit(true); } }}>
          {addrEdit ? <input autoFocus className="w-full bg-transparent outline-none px-2 text-[13px] selectable" value={addr} onChange={(e) => setAddr(e.target.value)} onBlur={() => setAddrEdit(false)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") submitAddr(); if (e.key === "Escape") setAddrEdit(false); }} onFocus={(e) => e.target.select()} /> :
            <div className="flex items-center min-w-0 overflow-hidden">{loc === "home" ? <Home size={14} className="mx-1.5 shrink-0" /> : <NodeIcon node={nodes[loc] || nodes.root} size={16} />}{crumbs.map((c, i) => <span key={c.id + i} className="flex items-center shrink-0 min-w-0"><ChevronRight size={12} className="text-fg3 mx-0.5" /><button className="px-1.5 h-6 rounded hover:bg-hov text-[13px] truncate max-w-[160px]" onClick={(e) => { e.stopPropagation(); go(c.id); }}>{c.label}</button></span>)}</div>}
        </div>
        <div className="relative w-[34%] max-w-[260px] min-w-[110px]"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg2" /><input id="ex-search" className="input !h-8 !pl-8 !pr-7" placeholder={`Search ${locName}`} value={q} disabled={special} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Escape") setQ(""); }} />{q && <button aria-label="Clear search" className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 hover:bg-hov rounded" onClick={() => setQ("")}><X size={12} /></button>}</div>
      </div>
      <div className="flex-1 min-h-0 flex relative">
        {side && (
          <div className={`${mobile ? "absolute z-20 inset-y-0 left-0 shadow-2xl bg-mica" : ""} w-[210px] shrink-0 overflow-y-auto scroll px-1.5 pb-2`}>
            {sideRow({ id: "home", label: "Home" })}
            {/* Home has no node → render manually */}
            <div className="h-px bg-stroke my-1.5 mx-2" />
            {QUICK.map((i) => <Fragment key={i}>{sideRow({ id: i })}</Fragment>)}<div className="h-px bg-stroke my-1.5 mx-2" />
            {sideRow({ id: "root", tree: true, label: "This PC" })}{sideRow({ id: "recycle", label: "Recycle Bin" })}
          </div>)}
        <div ref={body} className="flex-1 min-w-0 relative overflow-auto scroll bg-solid rounded-tl-lg border-t border-l border-stroke" onPointerDown={startBand} onContextMenu={(e) => { if ((e.target as HTMLElement).closest("[data-id]")) return; setSel(new Set()); showMenu(e, bgMenu()); }}
          onDragOver={(e) => { if (canWrite) { e.preventDefault(); } }} onDrop={(e) => { if (canWrite) dropInto(e, loc); }} onClick={() => mobile && side && setSide(false)}>
          {loc === "home" ? (
            <div className="p-4 min-w-[300px]"><div className="text-sm font-semibold mb-2">Quick access</div><div className="flex flex-wrap gap-1">{QUICK.map((i) => nodes[i] && renderItemTile(nodes[i]))}</div>
              <div className="text-sm font-semibold mt-6 mb-2">Recent files</div>{recent.length === 0 ? <div className="text-sm text-fg3">No recent files yet.</div> : recent.map((n) => <div key={n.id} data-id={n.id} className={`flex items-center gap-3 h-9 px-2 text-[13px] cursor-default ${sel.has(n.id) ? "tile-sel" : "tile-hov"} rounded`} onClick={(e) => select(e, n)} onDoubleClick={() => open(n)} onContextMenu={(e) => { setSel(new Set([n.id])); showMenu(e, itemMenu(n)); }}><NodeIcon node={n} size={20} /><span className="flex-1 truncate">{n.name}</span><span className="text-xs text-fg3 hidden sm:inline truncate">{pathOf(nodes, n.parent!)}</span><span className="text-xs text-fg2">{when(n.opened ?? n.modified)}</span></div>)}</div>
          ) : loc === "root" ? (
            <div className="p-4"><div className="text-sm font-semibold mb-2">Folders ({LIBS.length})</div><div className="flex flex-wrap gap-1">{LIBS.map((i) => nodes[i] && renderItemTile(nodes[i]))}</div>
              <div className="text-sm font-semibold mt-6 mb-2">Devices and drives (1)</div>
              <div className={`flex items-center gap-3 p-3 rounded w-[320px] max-w-full cursor-default ${sel.has("c") ? "tile-sel" : "tile-hov"}`} data-id="c" onClick={(e) => select(e, nodes.c)} onDoubleClick={() => go("c")} onContextMenu={(e) => { setSel(new Set(["c"])); showMenu(e, [{ label: "Open", onClick: () => go("c") }, { label: "Properties", onClick: () => showProps(["c"]) }]); }}>
                <AppIcon id="disk" size={48} /><div className="flex-1 min-w-0 text-[13px]">Local Disk (C:)<div className="h-4 mt-1 rounded-[2px] bg-[color-mix(in_srgb,var(--text)_12%,transparent)] overflow-hidden"><div className="h-full bg-accent" style={{ width: `${((baseUsed + used) / total) * 100}%` }} /></div><div className="text-xs text-fg2 mt-1">{fmtSize(total - baseUsed - used)} free of {fmtSize(total)}</div></div></div></div>
          ) : (
            <>
              {view === "details" && items.length > 0 && <div className="grid sticky top-0 z-10 bg-solid border-b border-stroke text-xs text-fg2 h-8 items-center px-2" style={{ gridTemplateColumns: "minmax(160px,1fr) 150px 120px 80px" }}>
                {([["name", "Name"], ["modified", "Date modified"], ["type", "Type"], ["size", "Size"]] as [SortKey, string][]).map(([k, l]) => <button key={k} className={`h-full text-left px-1 hover:bg-hov flex items-center gap-1 ${k === "size" ? "justify-end pr-3" : ""}`} onClick={() => setSort({ k, asc: sort.k === k ? !sort.asc : true })}>{l}{sort.k === k && (sort.asc ? <ArrowUp size={11} /> : <ArrowDown size={11} />)}</button>)}</div>}
              {items.length === 0 ? <div className="h-full min-h-[160px] flex items-center justify-center text-fg3 text-sm">{q ? "No items match your search." : isBin ? "Recycle Bin is empty." : "This folder is empty."}</div> : (
                <div className={view === "details" ? "p-1" : view === "list" ? "p-2 flex flex-col flex-wrap content-start" : "p-2 flex flex-wrap gap-1 content-start"} style={view === "list" ? { height: "100%" } : undefined}>{items.map(renderItem)}</div>)}
            </>)}
          {band && <div className="selbox" style={{ left: band.x, top: band.y, width: band.w, height: band.h }} />}
        </div>
      </div>
      <div className="h-7 shrink-0 flex items-center px-3 text-xs text-fg2 gap-4"><span>{loc === "home" ? `${QUICK.length} folders` : loc === "root" ? "7 items" : `${items.length} item${items.length === 1 ? "" : "s"}`}</span>{sel.size > 0 && <span>{sel.size} item{sel.size > 1 ? "s" : ""} selected{selNodes.length > 0 && selNodes.every((n) => n.type === "file") ? ` ${fmtSize(selNodes.reduce((a, n) => a + n.size, 0))}` : ""}</span>}
        <div className="ml-auto flex gap-1"><button aria-label="Details view" className={`p-1 rounded hover:bg-hov ${view === "details" ? "bg-hov" : ""}`} onClick={() => setView("details")}><List size={14} /></button><button aria-label="Large icons" className={`p-1 rounded hover:bg-hov ${view === "large" || view === "medium" ? "bg-hov" : ""}`} onClick={() => setView("large")}><LayoutGrid size={14} /></button></div></div>
    </div>
  );

  function renderItemTile(n: FSNode) {
    const isSel = sel.has(n.id);
    return <div key={n.id} data-id={n.id} {...(dragProps(n) as any)} className={`flex flex-col items-center gap-1 p-2 w-[104px] text-[13px] rounded cursor-default ${isSel ? "tile-sel" : "tile-hov"} ${dropOn === n.id ? "ring-2 ring-accent" : ""}`} onClick={(e) => select(e, n)} onDoubleClick={() => go(n.id)} onContextMenu={(e) => { setSel(new Set([n.id])); showMenu(e, itemMenu(n)); }}><NodeIcon node={n} size={48} /><span className="truncate w-full text-center">{n.name}</span></div>;
  }
}

function RenameBox({ node, onDone, wide }: { node: FSNode; onDone: () => void; wide: boolean }) {
  const [v, setV] = useState(node.name); const ref = useRef<HTMLInputElement>(null); const done = useRef(false);
  useEffect(() => { const el = ref.current!; el.focus(); const dot = node.type === "file" ? node.name.lastIndexOf(".") : -1; el.setSelectionRange(0, dot > 0 ? dot : node.name.length); }, [node]);
  const commit = () => { if (done.current) return; done.current = true; if (v.trim() && v !== node.name) useFS.getState().rename(node.id, v); onDone(); };
  return <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}
    onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") commit(); if (e.key === "Escape") { done.current = true; onDone(); } }} className={`bg-solid border border-accent rounded-[2px] px-1 outline-none text-[13px] selectable ${wide ? "flex-1 min-w-0" : "w-full text-center"}`} draggable={false} />;
}
