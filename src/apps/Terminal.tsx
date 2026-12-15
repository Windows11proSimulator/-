import { useEffect, useRef, useState } from "react";
import type { AppProps } from "../os/types";
import { useFS, kids, pathOf, resolvePath, isText, fmtSize, kindOf, totalBytes } from "../os/fs";
import { useOS } from "../os/store";
import { useSettings } from "../os/settings";
import { APPS } from "../os/registry";

interface Line { k: "in" | "out" | "err" | "info"; t: string }
const BANNER: Line[] = [
  { k: "out", t: "Microsoft Windows [Version 10.0.22631.4602]" }, { k: "out", t: "(c) Microsoft Corporation. All rights reserved." }, { k: "info", t: "» SIMULATED command prompt: commands run only inside this browser simulation and its virtual filesystem — never on your real computer. Type HELP." }, { k: "out", t: "" },
];
const ALIAS: Record<string, string> = { ls: "dir", cat: "type", clear: "cls", rm: "del", mv: "move", cp: "copy", md: "mkdir", rd: "rmdir", erase: "del", chdir: "cd", rename: "ren", cd_: "cd", ni: "touch", sl: "cd", gci: "dir", pwd: "cd" };
const HELP: [string, string][] = [["HELP", "Provides help information for the simulated commands."], ["CLS", "Clears the screen."], ["DIR", "Displays a list of files and subdirectories."], ["CD", "Displays or changes the current directory."], ["MKDIR", "Creates a directory."], ["RMDIR", "Removes (recycles) a directory."], ["ECHO", "Displays messages; supports > and >> redirection into files."], ["TYPE", "Displays the contents of a text file."], ["COPY / MOVE / REN", "Copies, moves or renames files."], ["DEL", "Deletes (recycles) files."], ["TOUCH", "Creates an empty file."], ["TREE", "Graphically displays the folder structure."], ["DATE / TIME", "Displays the date / time."], ["WHOAMI / HOSTNAME", "Displays user / computer name."], ["VER", "Displays the Windows version."], ["IPCONFIG / PING", "Simulated network information."], ["SYSTEMINFO", "Displays simulated machine information."], ["TASKLIST / TASKKILL", "Lists or ends simulated running apps (/IM name)."], ["START <app>", "Starts a simulated app (notepad, calc, paint, explorer, settings…)."], ["NOTEPAD <file>", "Opens a file in Notepad."], ["EXIT", "Closes this window."]];

export default function Terminal({ winId }: AppProps) {
  const fs = useFS.getState; const os = useOS.getState; const pcName = useSettings.getState().pcName; const user = useSettings.getState().userName;
  const [lines, setLines] = useState<Line[]>(BANNER); const [cwd, setCwd] = useState("user"); const [val, setVal] = useState(""); const [hist, setHist] = useState<string[]>([]); const [hi, setHi] = useState(-1); const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null); const inp = useRef<HTMLInputElement>(null); const cwdRef = useRef(cwd); cwdRef.current = cwd;
  const prompt = (id = cwd) => `${pathOf(fs().nodes, id)}>`;
  useEffect(() => { box.current?.scrollTo(0, box.current.scrollHeight); }, [lines, busy]);
  const out = (t: string, k: Line["k"] = "out") => setLines((l) => [...l, ...t.split("\n").map((x) => ({ k, t: x }))]);
  const err = (t: string) => out(t, "err");
  const find = (p: string) => resolvePath(fs().nodes, p, cwdRef.current);

  const run = async (raw: string) => {
    const full = raw.trim(); if (!full) return; const m = /^("[^"]*"|\S+)\s*(.*)$/.exec(full)!; let cmd = m[1].toLowerCase().replace(/^"|"$/g, ""); const rest = m[2].trim(); cmd = ALIAS[cmd] || cmd; const nodes = fs().nodes; const arg = rest.replace(/^"|"$/g, "");
    switch (cmd) {
      case "help": out("These are SIMULATED commands (not real Windows commands):\n" + HELP.map(([a, b]) => `${a.padEnd(22)}${b}`).join("\n")); break;
      case "cls": setLines([]); break;
      case "ver": out("\nMicrosoft Windows [Version 10.0.22631.4602]\n"); break;
      case "date": out(`The current date is: ${new Date().toLocaleDateString([], { weekday: "short", year: "numeric", month: "2-digit", day: "2-digit" })}`); break;
      case "time": out(`The current time is: ${new Date().toLocaleTimeString([], { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" })}.${String(new Date().getMilliseconds()).slice(0, 2)}`); break;
      case "whoami": out(`${pcName.toLowerCase()}\\${user.toLowerCase()}`); break;
      case "hostname": out(pcName); break;
      case "echo": {
        const re = /^(.*?)\s*(>>|>)\s*(.+)$/.exec(rest);
        if (re) { const [, text, op, target] = re; const dir = cwdRef.current; const name = target.trim().replace(/^"|"$/g, ""); const ex = kids(nodes, dir).find((k) => k.name.toLowerCase() === name.toLowerCase() && k.type === "file");
          if (ex) fs().write(ex.id, op === ">>" ? (ex.content ? ex.content + "\n" : "") + text : text); else fs().create(dir, name, "file", { content: text, mime: "text/plain" }); }
        else out(rest || "ECHO is on."); break; }
      case "dir": {
        const id = arg ? find(arg) : cwdRef.current; const n = id && nodes[id]; if (!n || n.type !== "folder") return err("File Not Found"); const list = kids(nodes, id!).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "folder" ? -1 : 1));
        const f = (t: number) => new Date(t).toLocaleString([], { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", "");
        out(` Volume in drive C is Local Disk\n Volume Serial Number is 6A2F-90C1\n\n Directory of ${pathOf(nodes, id!)}\n`);
        out([{ name: ".", d: true, t: n.modified, s: 0 }, { name: "..", d: true, t: n.modified, s: 0 }, ...list.map((k) => ({ name: k.name, d: k.type === "folder", t: k.modified, s: k.size }))].map((k) => `${f(k.t).padEnd(22)}${k.d ? "<DIR>".padEnd(15) : fmtSize(k.s).replace(/ /g, "").padStart(14) + " "}${k.name}`).join("\n"));
        const files = list.filter((k) => k.type !== "folder"); out(`${String(files.length).padStart(16)} File(s) ${files.reduce((a, k) => a + k.size, 0).toLocaleString().padStart(14)} bytes\n${String(list.length - files.length + 2).padStart(16)} Dir(s)  ${(118e9 - totalBytes(nodes)).toLocaleString().padStart(14)} bytes free`); break; }
      case "cd": { if (!arg || rest.toLowerCase() === "pwd") { out(pathOf(nodes, cwdRef.current)); break; } const a = arg.replace(/^\/d\s+/i, ""); const id = a === "\\" ? "c" : find(a); if (id && nodes[id]?.type === "folder" && id !== "root") setCwd(id); else err("The system cannot find the path specified."); break; }
      case "mkdir": { if (!arg) return err("The syntax of the command is incorrect."); if (kids(nodes, cwdRef.current).some((k) => k.name.toLowerCase() === arg.toLowerCase())) return err(`A subdirectory or file ${arg} already exists.`); fs().create(cwdRef.current, arg, "folder"); break; }
      case "touch": { if (!arg) return err("The syntax of the command is incorrect."); if (!kids(nodes, cwdRef.current).some((k) => k.name.toLowerCase() === arg.toLowerCase())) fs().create(cwdRef.current, arg, "file", { content: "", mime: "text/plain" }); break; }
      case "rmdir": { const id = find(arg); if (!id || nodes[id]?.type !== "folder") return err("The system cannot find the file specified."); if (["c", "user", "users", "desktop", "documents", "downloads", "pictures", "music", "videos", "windows", "root", "recycle"].includes(id)) return err("Access is denied."); fs().trash([id]); out("(moved to the simulated Recycle Bin)", "info"); break; }
      case "del": { const id = find(arg); if (!id || nodes[id]?.type === "folder") return err("Could Not Find " + pathOf(nodes, cwdRef.current) + "\\" + arg); fs().trash([id]); out("(moved to the simulated Recycle Bin)", "info"); break; }
      case "type": { const id = find(arg); const n = id && nodes[id]; if (!n) return err("The system cannot find the file specified."); if (n.type !== "file" || !isText(n)) return err("Access is denied (not a text file)."); out(n.content || ""); break; }
      case "copy": case "move": case "ren": {
        const [a, b] = rest.match(/"[^"]+"|\S+/g)?.map((x) => x.replace(/^"|"$/g, "")) || []; if (!a || !b) return err("The syntax of the command is incorrect."); const s = find(a); if (!s || !nodes[s]) return err("The system cannot find the file specified.");
        if (cmd === "ren") { fs().rename(s, b); out("        1 file(s) renamed."); break; } const dest = find(b); if (dest && nodes[dest]?.type === "folder") { cmd === "copy" ? fs().copy([s], dest) : fs().move([s], dest); } else { const dir = cwdRef.current; if (cmd === "copy") { const [nid] = fs().copy([s], dir); fs().rename(nid, b); } else { fs().rename(s, b); } } out(`        1 file(s) ${cmd === "copy" ? "copied" : "moved"}.`); break; }
      case "tree": { const id = arg ? find(arg) : cwdRef.current; if (!id) return err("Invalid path"); const walk = (i: string, pre: string): string[] => { const ks = kids(useFS.getState().nodes, i).filter((k) => k.type === "folder").sort((a, b) => a.name.localeCompare(b.name)); return ks.flatMap((k, n) => [`${pre}${n === ks.length - 1 ? "└───" : "├───"}${k.name}`, ...walk(k.id, pre + (n === ks.length - 1 ? "    " : "│   "))]); }; out(`Folder PATH listing\n${pathOf(nodes, id)}\n` + (walk(id, "").join("\n") || "No subfolders exist")); break; }
      case "ipconfig": out("\nWindows IP Configuration (simulated)\n\nWireless LAN adapter Wi-Fi:\n\n   Connection-specific DNS Suffix  . : home.lan\n   IPv4 Address. . . . . . . . . . . : 192.168.1.42\n   Subnet Mask . . . . . . . . . . . : 255.255.255.0\n   Default Gateway . . . . . . . . . : 192.168.1.1"); break;
      case "ping": { const h = arg || "localhost"; setBusy(true); out(`\nPinging ${h} with 32 bytes of data (simulated):`); for (let i = 0; i < 4; i++) { await new Promise((r) => setTimeout(r, 450)); out(`Reply from ${h === "localhost" ? "127.0.0.1" : "93.184.216.34"}: bytes=32 time=${8 + Math.round(Math.random() * 12)}ms TTL=117`); } out(`\nPing statistics for ${h}:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)`); setBusy(false); break; }
      case "systeminfo": out(`Host Name:        ${pcName}\nOS Name:          Microsoft Windows 11 Pro (web simulation)\nOS Version:       10.0.22631 Build 22631\nSystem Type:      x64-based PC\nProcessor(s):     1 Processor(s) Installed (virtual)\nTotal Physical Memory: ${(navigator as any).deviceMemory || 8},000 MB\nSystem Boot Time: ${new Date(performance.timeOrigin).toLocaleString()}`); break;
      case "tasklist": { const ws = Object.values(os().windows); out("Image Name                     PID Session Name   Mem Usage\n========================= ======== ============ ============\nSystem                           4 Services         1,024 K\nexplorer.exe                  1432 Console         82,340 K\n" + ws.map((w, i) => `${(APPS[w.appId]?.id || w.appId).padEnd(25)} ${String(3000 + i * 12).padStart(8)} Console      ${(24000 + i * 3100).toLocaleString().padStart(9)} K`).join("\n")); break; }
      case "taskkill": { const mm = /\/im\s+(\S+)/i.exec(rest); const t = mm?.[1].replace(/\.exe$/i, "").toLowerCase(); const ws = Object.values(os().windows).filter((w) => w.appId === t || APPS[w.appId]?.name.toLowerCase() === t); if (!t) return err("ERROR: Invalid syntax. Use: taskkill /IM <name>"); if (!ws.length) return err(`ERROR: The process "${t}" not found.`); ws.forEach((w) => os().forceClose(w.id)); out(`SUCCESS: Sent termination signal to "${t}".`); break; }
      case "start": case "explorer": case "notepad": {
        const target = cmd === "start" ? arg.toLowerCase() : cmd; const map: Record<string, string> = { calc: "calc", calculator: "calc", paint: "paint", mspaint: "paint", notepad: "notepad", explorer: "explorer", ".": "explorer", settings: "settings", taskmgr: "taskmgr", edge: "edge", msedge: "edge", terminal: "terminal", cmd: "terminal", photos: "photos", clock: "clock", calendar: "calendar", store: "store" };
        if (cmd === "notepad" && arg) { const id = find(arg); if (id && nodes[id]?.type === "file") return void os().launch("notepad", { fileId: id }); os().launch("notepad"); break; }
        if (cmd === "explorer" && arg) { const id = find(arg); if (id) return void os().launch("explorer", { loc: id }); }
        const app = map[target] || (APPS[target] ? target : ""); if (!app) return err(`The system cannot find the file ${arg || ""}.`); os().launch(app); break; }
      case "title": os().setTitle(winId, arg || "Terminal"); break;
      case "exit": os().closeWin(winId); break;
      case "set": out(`USERNAME=${user}\nCOMPUTERNAME=${pcName}\nOS=Windows_NT (simulated)\nUSERPROFILE=C:\\Users\\User`); break;
      default: err(`'${cmd}' is not recognized as an internal or external command,\noperable program or batch file. (This is a simulated shell — type HELP.)`);
    }
  };
  const submit = async () => { const c = val; setLines((l) => [...l, { k: "in", t: prompt() + c }]); setVal(""); if (c.trim()) { setHist((h) => [c, ...h].slice(0, 100)); } setHi(-1); await run(c); };
  const complete = () => {
    const nodes = fs().nodes; const parts = val.split(" "); const last = parts[parts.length - 1]; const first = parts.length === 1; const names = first ? Object.keys(ALIAS).concat(["help", "cls", "dir", "cd", "mkdir", "rmdir", "echo", "type", "copy", "move", "ren", "del", "touch", "tree", "date", "time", "whoami", "hostname", "ver", "ipconfig", "ping", "systeminfo", "tasklist", "taskkill", "start", "notepad", "explorer", "exit"]) : kids(nodes, cwdRef.current).map((k) => (/\s/.test(k.name) ? `"${k.name}"` : k.name));
    const hits = names.filter((n) => n.toLowerCase().startsWith(last.toLowerCase())); if (hits.length === 1) { parts[parts.length - 1] = hits[0]; setVal(parts.join(" ")); } else if (hits.length > 1) out(hits.join("   "), "info");
  };
  const key = (e: React.KeyboardEvent) => {
    if (busy) { e.preventDefault(); return; }
    if (e.key === "Enter") submit(); else if (e.key === "ArrowUp") { e.preventDefault(); const n = Math.min(hist.length - 1, hi + 1); if (hist[n] !== undefined) { setHi(n); setVal(hist[n]); } } else if (e.key === "ArrowDown") { e.preventDefault(); const n = hi - 1; setHi(n); setVal(n < 0 ? "" : hist[n]); } else if (e.key === "Tab") { e.preventDefault(); complete(); } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); setLines([]); } else if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) { out(prompt() + val + "^C"); setVal(""); }
  };
  return (
    <div className="h-full flex flex-col text-[#cccccc]" style={{ background: "rgba(12,12,12,.94)", fontFamily: "var(--font-mono)" }} onClick={() => { if (!window.getSelection()?.toString()) inp.current?.focus(); }}>
      <div className="flex items-end h-8 px-2 gap-1 shrink-0" style={{ background: "rgba(32,32,32,.95)" }}><div className="h-7 px-3 rounded-t-md flex items-center text-xs gap-2" style={{ background: "rgba(12,12,12,.94)" }}><span className="text-[#4aa8ff]">&gt;_</span>Command Prompt</div></div>
      <div ref={box} className="flex-1 overflow-y-auto scroll p-3 text-[13px] leading-[1.35] selectable">
        {lines.map((l, i) => <div key={i} className="whitespace-pre-wrap break-words" style={{ color: l.k === "err" ? "#f27b7b" : l.k === "info" ? "#6fc3df" : l.k === "in" ? "#f2f2f2" : undefined, minHeight: "1.35em" }}>{l.t}</div>)}
        {!busy && <div className="flex"><span className="whitespace-pre text-[#f2f2f2]">{prompt()}</span><input ref={inp} autoFocus value={val} onChange={(e) => setVal(e.target.value)} onKeyDown={key} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label="Terminal input" className="flex-1 min-w-0 bg-transparent outline-none text-[#f2f2f2] caret-white" style={{ fontFamily: "inherit" }} /></div>}
      </div>
    </div>
  );
}
void kindOf;
