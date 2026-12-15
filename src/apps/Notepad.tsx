import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Replace, Search, X } from "lucide-react";
import type { AppProps } from "../os/types";
import { useFS } from "../os/fs";
import { useOS, guards } from "../os/store";
import { FileDialog } from "../components/FileDialog";
import type { DialogResult } from "../components/FileDialog";

type Menu = null | "file" | "edit" | "format" | "view";

export default function Notepad({ winId, props }: AppProps) {
  const fs = useFS.getState; const os = useOS.getState;
  const [fileId, setFileId] = useState<string | null>(props?.fileId || null);
  const initial = useMemo(() => (props?.fileId ? fs().nodes[props.fileId]?.content ?? "" : ""), []); // eslint-disable-line
  const [text, setText] = useState(initial); const [saved, setSaved] = useState(initial);
  const [wrap, setWrap] = useState(true); const [zoom, setZoom] = useState(100); const [status, setStatus] = useState(true); const [menu, setMenu] = useState<Menu>(null);
  const [find, setFind] = useState<null | "find" | "replace">(null); const [q, setQ] = useState(""); const [rep, setRep] = useState(""); const [matchCase, setMatchCase] = useState(false); const [msg, setMsg] = useState("");
  const [dlg, setDlg] = useState<null | { mode: "open" | "save"; done?: () => void }>(null); const [caret, setCaret] = useState({ ln: 1, col: 1 });
  const ta = useRef<HTMLTextAreaElement>(null);
  const node = useFS((s) => (fileId ? s.nodes[fileId] : null)); const name = node?.name || "Untitled"; const dirty = text !== saved;

  useEffect(() => { os().setTitle(winId, `${dirty ? "*" : ""}${name} - Notepad`); }, [dirty, name, winId]); // eslint-disable-line
  const ref = useRef({ text, saved, name, fileId }); ref.current = { text, saved, name, fileId };
  const doSave = useCallback((done?: () => void) => {
    const r = ref.current; if (r.fileId && fs().nodes[r.fileId]) { fs().write(r.fileId, r.text); setSaved(r.text); done?.(); } else setDlg({ mode: "save", done });
  }, []); // eslint-disable-line
  useEffect(() => { guards.set(winId, { dirty: () => ref.current.text !== ref.current.saved, label: () => ref.current.name, save: (done) => doSave(done) }); return () => { guards.delete(winId); }; }, [winId, doSave]);

  const confirmDiscard = (then: () => void) => { if (!dirty) return then(); os().msg({ title: "Notepad", icon: "question", message: `Do you want to save changes to ${name}?`, buttons: [{ label: "Save", primary: true, onClick: () => doSave(then) }, { label: "Don't save", onClick: then }, { label: "Cancel" }] }); };
  const newDoc = () => confirmDiscard(() => { setFileId(null); setText(""); setSaved(""); });
  const onPick = (r: DialogResult) => {
    const d = dlg!; setDlg(null);
    if (d.mode === "open") { const n = fs().nodes[r.id!]; if (n) { fs().touch(n.id); setFileId(n.id); setText(n.content || ""); setSaved(n.content || ""); } }
    else { let id = r.id; if (id) fs().write(id, text); else id = fs().create(r.parent, r.name, "file", { content: text, mime: "text/plain" }); setFileId(id); setSaved(text); d.done?.(); }
  };
  const updCaret = () => { const el = ta.current; if (!el) return; const before = el.value.slice(0, el.selectionStart); const lines = before.split("\n"); setCaret({ ln: lines.length, col: lines[lines.length - 1].length + 1 }); };
  const exec = (cmd: string) => { ta.current?.focus(); document.execCommand(cmd); };
  const doFind = (fromStart = false, backwards = false) => {
    const el = ta.current; if (!el || !q) return; const hay = matchCase ? el.value : el.value.toLowerCase(); const needle = matchCase ? q : q.toLowerCase();
    let idx = backwards ? hay.lastIndexOf(needle, el.selectionStart - 1) : hay.indexOf(needle, fromStart ? 0 : el.selectionEnd);
    if (idx < 0) idx = backwards ? hay.lastIndexOf(needle) : hay.indexOf(needle);
    if (idx < 0) { setMsg(`Cannot find "${q}"`); return false; } setMsg(""); el.focus(); el.setSelectionRange(idx, idx + q.length); updCaret(); return true;
  };
  const replaceOne = () => { const el = ta.current; if (!el) return; const s = el.value.slice(el.selectionStart, el.selectionEnd); if ((matchCase ? s : s.toLowerCase()) === (matchCase ? q : q.toLowerCase()) && q) { const v = el.value.slice(0, el.selectionStart) + rep + el.value.slice(el.selectionEnd); const pos = el.selectionStart + rep.length; setText(v); setTimeout(() => { el.setSelectionRange(pos, pos); doFind(); }, 0); } else doFind(); };
  const replaceAll = () => { if (!q) return; const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), matchCase ? "g" : "gi"); const n = (text.match(re) || []).length; setText(text.replace(re, () => rep)); setMsg(`Replaced ${n} occurrence${n === 1 ? "" : "s"}`); };
  const insertDate = () => { const el = ta.current!; const d = new Date().toLocaleString(); const v = text.slice(0, el.selectionStart) + d + text.slice(el.selectionEnd); setText(v); };
  const paste = async () => { try { const t = await navigator.clipboard.readText(); const el = ta.current!; setText(text.slice(0, el.selectionStart) + t + text.slice(el.selectionEnd)); } catch { os().msg({ title: "Paste", icon: "info", message: "Your browser blocked clipboard access. Use Ctrl+V instead." }); } };

  const onKey = (e: React.KeyboardEvent) => {
    const c = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
    if (c && k === "s") { e.preventDefault(); e.shiftKey ? setDlg({ mode: "save" }) : doSave(); } else if (c && k === "o") { e.preventDefault(); setDlg({ mode: "open" }); } else if (c && k === "n") { e.preventDefault(); newDoc(); }
    else if (c && k === "f") { e.preventDefault(); setFind("find"); } else if (c && k === "h") { e.preventDefault(); setFind("replace"); } else if (e.key === "F5") { e.preventDefault(); insertDate(); }
    else if (c && (e.key === "+" || e.key === "=")) { e.preventDefault(); setZoom((z) => Math.min(500, z + 10)); } else if (c && e.key === "-") { e.preventDefault(); setZoom((z) => Math.max(20, z - 10)); } else if (c && e.key === "0") { e.preventDefault(); setZoom(100); }
  };
  const M = ({ id, label, items }: { id: Exclude<Menu, null>; label: string; items: ({ l: string; k?: string; on?: () => void; chk?: boolean; sep?: boolean })[] }) => (
    <div className="relative"><button className={`px-3 h-7 text-[13px] rounded hover:bg-hov ${menu === id ? "bg-hov" : ""}`} onClick={() => setMenu(menu === id ? null : id)} onMouseEnter={() => menu && setMenu(id)}>{label}</button>
      {menu === id && <div className="menu absolute left-0 top-8 z-30" style={{ minWidth: 220 }}>{items.map((it, i) => it.sep ? <div key={i} className="menu-sep" /> : <div key={i} className="menu-item" onClick={() => { setMenu(null); it.on?.(); }}><span className="w-4 text-xs">{it.chk ? "✓" : ""}</span><span className="flex-1">{it.l}</span>{it.k && <span className="text-xs text-fg3">{it.k}</span>}</div>)}</div>}</div>
  );
  return (
    <div className="flex flex-col h-full relative bg-solid" onKeyDown={onKey}>
      {menu && <div className="fixed inset-0 z-20" onClick={() => setMenu(null)} />}
      <div className="flex items-center px-1 h-8 bg-mica shrink-0 relative z-30">
        <M id="file" label="File" items={[{ l: "New", k: "Ctrl+N", on: newDoc }, { l: "Open…", k: "Ctrl+O", on: () => setDlg({ mode: "open" }) }, { l: "Save", k: "Ctrl+S", on: () => doSave() }, { l: "Save as…", k: "Ctrl+Shift+S", on: () => setDlg({ mode: "save" }) }, { sep: true, l: "" }, { l: "Exit", on: () => os().closeWin(winId) }]} />
        <M id="edit" label="Edit" items={[{ l: "Undo", k: "Ctrl+Z", on: () => exec("undo") }, { l: "Redo", k: "Ctrl+Y", on: () => exec("redo") }, { sep: true, l: "" }, { l: "Cut", k: "Ctrl+X", on: () => exec("cut") }, { l: "Copy", k: "Ctrl+C", on: () => exec("copy") }, { l: "Paste", k: "Ctrl+V", on: paste }, { sep: true, l: "" }, { l: "Find…", k: "Ctrl+F", on: () => setFind("find") }, { l: "Replace…", k: "Ctrl+H", on: () => setFind("replace") }, { sep: true, l: "" }, { l: "Select all", k: "Ctrl+A", on: () => { ta.current?.focus(); ta.current?.select(); } }, { l: "Time/Date", k: "F5", on: insertDate }]} />
        <M id="format" label="Format" items={[{ l: "Word wrap", chk: wrap, on: () => setWrap(!wrap) }, { l: "Larger text", on: () => setZoom((z) => Math.min(500, z + 10)) }, { l: "Smaller text", on: () => setZoom((z) => Math.max(20, z - 10)) }]} />
        <M id="view" label="View" items={[{ l: "Zoom in", k: "Ctrl++", on: () => setZoom((z) => Math.min(500, z + 10)) }, { l: "Zoom out", k: "Ctrl+-", on: () => setZoom((z) => Math.max(20, z - 10)) }, { l: "Restore default zoom", k: "Ctrl+0", on: () => setZoom(100) }, { sep: true, l: "" }, { l: "Status bar", chk: status, on: () => setStatus(!status) }]} />
      </div>
      {find && (
        <div className="bg-mica border-y border-stroke px-3 py-2 flex flex-col gap-1.5 text-[13px] shrink-0">
          <div className="flex items-center gap-2"><Search size={14} className="text-fg2" /><input autoFocus className="input !min-h-7 max-w-[260px]" placeholder="Find" value={q} onChange={(e) => { setQ(e.target.value); setMsg(""); }} onKeyDown={(e) => e.key === "Enter" && doFind(false, e.shiftKey)} />
            <button className="btn !min-h-7" onClick={() => doFind(false, true)}>Prev</button><button className="btn !min-h-7" onClick={() => doFind()}>Next</button>
            <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} />Match case</label>
            <button className="btn btn-ghost !min-h-7 !px-2 ml-auto" onClick={() => setFind(find === "find" ? "replace" : "find")} title="Toggle replace"><Replace size={14} /></button><button className="btn btn-ghost !min-h-7 !px-2" onClick={() => setFind(null)} aria-label="Close find"><X size={14} /></button></div>
          {find === "replace" && <div className="flex items-center gap-2"><Replace size={14} className="text-fg2" /><input className="input !min-h-7 max-w-[260px]" placeholder="Replace with" value={rep} onChange={(e) => setRep(e.target.value)} /><button className="btn !min-h-7" onClick={replaceOne}>Replace</button><button className="btn !min-h-7" onClick={replaceAll}>Replace all</button></div>}
          {msg && <div className="text-xs text-fg2">{msg}</div>}
        </div>)}
      <textarea ref={ta} value={text} onChange={(e) => { setText(e.target.value); updCaret(); }} onKeyUp={updCaret} onClick={updCaret} onSelect={updCaret} spellCheck={false}
        className="flex-1 min-h-0 w-full resize-none outline-none bg-transparent p-3 font-mono text-fg selectable scroll" style={{ fontSize: (14 * zoom) / 100, whiteSpace: wrap ? "pre-wrap" : "pre", overflowWrap: wrap ? "anywhere" : "normal", overflowX: wrap ? "hidden" : "auto" }} placeholder="Start typing…" />
      {status && <div className="h-6 shrink-0 bg-mica border-t border-stroke flex items-center gap-4 px-3 text-[11px] text-fg2"><span>Ln {caret.ln}, Col {caret.col}</span><span>{text.length} characters</span><span className="ml-auto hidden sm:inline">{zoom}%</span><span className="hidden sm:inline">Windows (CRLF)</span><span>UTF-8</span></div>}
      {dlg && <FileDialog mode={dlg.mode} accept="text" defaultName={name === "Untitled" ? "Untitled.txt" : name} onCancel={() => setDlg(null)} onPick={onPick} />}
    </div>
  );
}
