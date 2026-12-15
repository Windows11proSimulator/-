import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useOS } from "../os/store";
import { useFS, resolvePath } from "../os/fs";
import { AppIcon } from "../os/icons";
import { openNode } from "../os/actions";

const CMDS: Record<string, (rest: string) => boolean | void> = {};
const st = () => useOS.getState();
const reg = (names: string[], fn: (rest: string) => any) => names.forEach((n) => (CMDS[n] = fn));
reg(["explorer", "explorer.exe", "files"], () => st().launch("explorer"));
reg(["notepad", "notepad.exe"], () => st().launch("notepad"));
reg(["calc", "calc.exe", "calculator"], () => st().launch("calc"));
reg(["paint", "mspaint", "mspaint.exe"], () => st().launch("paint"));
reg(["settings", "ms-settings:", "ms-settings", "control", "control.exe"], () => st().openSettings());
reg(["taskmgr", "taskmgr.exe", "taskmanager"], () => st().launch("taskmgr"));
reg(["terminal", "cmd", "cmd.exe", "powershell", "pwsh", "wt", "wt.exe", "powershell.exe"], () => st().launch("terminal"));
reg(["msedge", "msedge.exe", "edge", "browser", "iexplore"], () => st().launch("edge"));
reg(["photos", "ms-photos:"], () => st().launch("photos"));
reg(["clock", "ms-clock:", "timedate.cpl"], () => st().launch("clock"));
reg(["calendar", "outlookcal:"], () => st().launch("calendar"));
reg(["store", "ms-windows-store:", "msstore:"], () => st().launch("store"));
reg(["winver", "winver.exe", "msinfo32"], () => st().openSettings("system/about"));
reg(["cleanmgr", "cleanmgr.exe"], () => st().openSettings("system/storage"));
reg(["desk.cpl", "display"], () => st().openSettings("system/display"));
reg(["ncpa.cpl", "network"], () => st().openSettings("network/wifi"));
reg(["appwiz.cpl"], () => st().openSettings("apps/installed"));
reg(["shell:desktop", "desktop"], () => st().launch("explorer", { loc: "desktop" }));
reg(["shell:downloads"], () => st().launch("explorer", { loc: "downloads" }));
reg(["shell:recyclebinfolder"], () => st().launch("explorer", { loc: "recycle" }));
reg(["minesweeper"], () => st().launch("minesweeper")); reg(["snake"], () => st().launch("snake")); reg(["2048"], () => st().launch("g2048")); reg(["stickynotes"], () => st().launch("stickynotes"));
reg(["shutdown", "shutdown /s", "shutdown /s /t 0"], () => st().power("shutdown")); reg(["shutdown /r", "shutdown /r /t 0"], () => st().power("restart")); reg(["logoff", "shutdown /l"], () => st().signOut()); reg(["lock", "rundll32.exe user32.dll,lockworkstation"], () => st().lock());

export function RunDialog() {
  const [v, setV] = useState(""); const [hist, setHist] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem("win11sim-run") || "[]"); } catch { return []; } });
  const close = () => st().setRun(false);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const run = () => {
    const raw = v.trim(); if (!raw) return; const key = raw.toLowerCase();
    const remember = () => { const h = [raw, ...hist.filter((x) => x !== raw)].slice(0, 10); setHist(h); localStorage.setItem("win11sim-run", JSON.stringify(h)); };
    const [head, ...rest] = key.split(/\s+/); const fn = CMDS[key] || CMDS[head];
    close();
    if (fn) { remember(); fn(rest.join(" ")); return; }
    const nodes = useFS.getState().nodes; const id = resolvePath(nodes, raw, "user");
    if (id && (/^[a-z]:|\\|\//i.test(raw) || id !== "user")) { remember(); const n = nodes[id]; if (!n) return; if (n.type === "folder") st().launch("explorer", { loc: n.id }); else openNode(n); return; }
    if (/^(https?:\/\/|edge:\/\/|www\.)/i.test(raw) || /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(raw)) { remember(); st().launch("edge", { url: /^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}` }); return; }
    st().msg({ title: raw, icon: "error", message: `Windows cannot find '${raw}'. Make sure you typed the name correctly, and then try again. (Only simulated programs are available. Try: explorer, notepad, calc, paint, settings, taskmgr, terminal.)`, buttons: [{ label: "OK", primary: true, onClick: () => st().setRun(true) }] });
  };
  return (
    <motion.div className="fixed left-3 bottom-[60px] w-[430px] max-w-[calc(100vw-24px)] acrylic pop rounded-lg overflow-hidden text-fg" style={{ zIndex: 20000, background: "var(--menu)" }} data-panel initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.15 }}>
      <div className="flex items-center gap-2 px-3 h-8 text-xs"><AppIcon id="run" size={14} />Run</div>
      <div className="px-5 pt-3 pb-4 flex gap-4"><AppIcon id="run" size={36} /><div className="text-[13px]">Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</div></div>
      <div className="px-5 pb-5 flex items-center gap-3 text-[13px]"><label htmlFor="run-in" className="w-10">Open:</label>
        <input id="run-in" autoFocus list="run-hist" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run()} className="input" placeholder="e.g. notepad" autoComplete="off" spellCheck={false} />
        <datalist id="run-hist">{hist.map((h) => <option key={h} value={h} />)}</datalist></div>
      <div className="px-4 py-3 flex justify-end gap-2" style={{ background: "var(--hover)" }}>
        <button className="btn btn-accent min-w-[80px]" onClick={run}>OK</button><button className="btn min-w-[80px]" onClick={close}>Cancel</button>
        <button className="btn min-w-[80px]" onClick={() => { close(); st().launch("explorer"); }}>Browse…</button></div>
    </motion.div>
  );
}
