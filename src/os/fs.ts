import { create } from "zustand";
import { ASSETS_SIZE } from "./seedText";

/* ------------------------------------------------------------------ *
 *  Simulated filesystem. Everything lives inside the browser's
 *  IndexedDB — these are NOT files on the user's real computer.
 * ------------------------------------------------------------------ */

export type NodeType = "folder" | "file" | "shortcut";
export interface FSNode {
  id: string; parent: string | null; name: string; type: NodeType;
  content?: string; mime?: string; size: number; created: number; modified: number; opened?: number;
  pos?: { c: number; r: number }; target?: string; args?: Record<string, any>; trashedFrom?: string;
}

/** ids currently being dragged (HTML5 DnD can't expose data during dragover) */
export const dnd = { ids: [] as string[] };

const DB_NAME = "win11sim-fs", STORE = "nodes";
let dbp: Promise<IDBDatabase> | null = null;
function openDB(): Promise<IDBDatabase> {
  if (!dbp) dbp = new Promise((res, rej) => {
    if (typeof indexedDB === "undefined") return rej(new Error("IndexedDB unavailable"));
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore(STORE, { keyPath: "id" }); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function idbAll(): Promise<FSNode[]> {
  const db = await openDB();
  return new Promise((res, rej) => { const q = db.transaction(STORE).objectStore(STORE).getAll(); q.onsuccess = () => res(q.result as FSNode[]); q.onerror = () => rej(q.error); });
}
async function idbWrite(put: FSNode[], del: string[]) {
  const db = await openDB();
  return new Promise<void>((res, rej) => {
    const tx = db.transaction(STORE, "readwrite"); const s = tx.objectStore(STORE);
    put.forEach((n) => s.put(n)); del.forEach((i) => s.delete(i));
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });
}
async function idbClear() { const db = await openDB(); return new Promise<void>((res) => { const tx = db.transaction(STORE, "readwrite"); tx.objectStore(STORE).clear(); tx.oncomplete = () => res(); }); }

const now = () => Date.now();
export const uid = () => Math.random().toString(36).slice(2, 9) + now().toString(36).slice(-4);

/* ------------------------------ seed ------------------------------ */
import { WELCOME, GETTING_STARTED, SHOPPING } from "./seedText";
function seed(): FSNode[] {
  const t = now(); const out: FSNode[] = [];
  const f = (id: string, parent: string | null, name: string) => out.push({ id, parent, name, type: "folder", size: 0, created: t, modified: t });
  const file = (id: string, parent: string, name: string, content: string, mime = "text/plain", size?: number) =>
    out.push({ id, parent, name, type: "file", content, mime, size: size ?? content.length, created: t - 86400000, modified: t - 3600000 });
  f("root", null, "This PC"); f("c", "root", "Local Disk (C:)"); f("recycle", null, "Recycle Bin");
  f("windows", "c", "Windows"); f("system32", "windows", "System32"); f("progfiles", "c", "Program Files"); f("progfiles86", "c", "Program Files (x86)");
  f("users", "c", "Users"); f("user", "users", "User");
  ["desktop:Desktop", "documents:Documents", "downloads:Downloads", "pictures:Pictures", "music:Music", "videos:Videos"].forEach((s) => { const [i, n] = s.split(":"); f(i, "user", n); });
  out.push({ id: "sc-thispc", parent: "desktop", name: "This PC", type: "shortcut", size: 0, created: t, modified: t, target: "explorer", args: { loc: "root" }, pos: { c: 0, r: 0 } });
  out.push({ id: "sc-recycle", parent: "desktop", name: "Recycle Bin", type: "shortcut", size: 0, created: t, modified: t, target: "explorer", args: { loc: "recycle" }, pos: { c: 0, r: 1 } });
  out.push({ id: "sc-edge", parent: "desktop", name: "Microsoft Edge", type: "shortcut", size: 0, created: t, modified: t, target: "edge", pos: { c: 0, r: 2 } });
  file("welcome", "desktop", "Welcome.txt", WELCOME);
  file("getting-started", "documents", "Getting started.txt", GETTING_STARTED);
  file("shopping", "documents", "Shopping list.txt", SHOPPING);
  file("pic1", "pictures", "Lake sunrise.jpg", "asset:lake", "image/jpeg", ASSETS_SIZE.lake);
  file("pic2", "pictures", "Aurora.jpg", "asset:aurora", "image/jpeg", ASSETS_SIZE.aurora);
  file("pic3", "pictures", "Silk.jpg", "asset:silk", "image/jpeg", ASSETS_SIZE.silk);
  file("hosts", "system32", "hosts.txt", "# Simulated file — this is not your real hosts file.\n127.0.0.1 localhost\n");
  return out;
}

/* ---------------------------- helpers ---------------------------- */
export const isImgName = (n: string) => /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(n);
export const isTextName = (n: string) => /\.(txt|md|json|csv|log|js|ts|tsx|jsx|css|html?|xml|ini|bat|cmd|ps1|yml|yaml|c|cpp|py|java)$/i.test(n);
export const ext = (n: string) => { const i = n.lastIndexOf("."); return i > 0 ? n.slice(i + 1).toLowerCase() : ""; };
export const isImage = (n: FSNode) => n.type === "file" && (!!n.mime?.startsWith("image/") || isImgName(n.name));
export const isText = (n: FSNode) => n.type === "file" && !isImage(n) && (!n.content?.startsWith("data:") && !!(n.mime?.startsWith("text/") || isTextName(n.name) || !n.mime || n.mime === "application/json"));
export function kindOf(n: FSNode): string {
  if (n.type === "folder") return n.id === "c" ? "Local Disk" : "File folder";
  if (n.type === "shortcut") return "Shortcut";
  const e = ext(n.name);
  if (e === "txt") return "Text Document";
  if (isImage(n)) return `${e.toUpperCase()} File`;
  return e ? `${e.toUpperCase()} File` : "File";
}
export function fmtSize(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${Math.max(1, Math.round(b / 1024)).toLocaleString()} KB`;
  if (b < 1073741824) return `${(b / 1048576).toFixed(1)} MB`;
  return `${(b / 1073741824).toFixed(2)} GB`;
}
export const kids = (nodes: Record<string, FSNode>, id: string | null) => Object.values(nodes).filter((n) => n.parent === id);
export function descendants(nodes: Record<string, FSNode>, id: string): FSNode[] {
  const out: FSNode[] = []; const stack = [id];
  while (stack.length) { const p = stack.pop()!; for (const k of kids(nodes, p)) { out.push(k); if (k.type === "folder") stack.push(k.id); } }
  return out;
}
export function isUnder(nodes: Record<string, FSNode>, id: string, anc: string): boolean {
  let cur: FSNode | undefined = nodes[id]; let guard = 0;
  while (cur && guard++ < 64) { if (cur.id === anc) return true; cur = cur.parent ? nodes[cur.parent] : undefined; }
  return false;
}
export function pathOf(nodes: Record<string, FSNode>, id: string): string {
  if (id === "root") return "This PC";
  if (id === "recycle") return "Recycle Bin";
  const parts: string[] = []; let cur = nodes[id]; let g = 0;
  while (cur && g++ < 64) { if (cur.id === "c") { parts.unshift("C:"); break; } if (cur.id === "root") break; parts.unshift(cur.name); cur = cur.parent ? nodes[cur.parent] : (undefined as any); }
  const p = parts.join("\\"); return p === "C:" ? "C:\\" : p;
}
export function resolvePath(nodes: Record<string, FSNode>, path: string, cwd = "user"): string | null {
  let p = path.trim().replace(/^"|"$/g, "").replace(/\//g, "\\");
  if (!p) return cwd;
  let cur: string;
  if (/^[a-z]:/i.test(p)) { if (p[0].toLowerCase() !== "c") return null; cur = "c"; p = p.slice(2); }
  else if (p.startsWith("\\")) { cur = "c"; }
  else if (/^this pc$/i.test(p)) return "root";
  else if (/^recycle bin$/i.test(p)) return "recycle";
  else cur = cwd;
  for (const seg of p.split("\\").filter(Boolean)) {
    if (seg === ".") continue;
    if (seg === "..") { const par = nodes[cur]?.parent; cur = par && par !== "root" ? par : cur; continue; }
    const next = kids(nodes, cur).find((k) => k.name.toLowerCase() === seg.toLowerCase());
    if (!next) return null; cur = next.id;
  }
  return cur;
}
export function uniqueName(nodes: Record<string, FSNode>, parent: string, name: string, skipId?: string) {
  const sib = new Set(kids(nodes, parent).filter((n) => n.id !== skipId).map((n) => n.name.toLowerCase()));
  if (!sib.has(name.toLowerCase())) return name;
  const dot = name.lastIndexOf("."); const base = dot > 0 ? name.slice(0, dot) : name; const e = dot > 0 ? name.slice(dot) : "";
  for (let i = 2; ; i++) { const c = `${base} (${i})${e}`; if (!sib.has(c.toLowerCase())) return c; }
}
export function searchNodes(nodes: Record<string, FSNode>, root: string, q: string): FSNode[] {
  const s = q.toLowerCase(); return descendants(nodes, root).filter((n) => n.name.toLowerCase().includes(s));
}
export function totalBytes(nodes: Record<string, FSNode>) { return Object.values(nodes).reduce((a, n) => a + (n.type === "file" ? n.size : 0), 0); }
const byteLen = (s: string) => (s.startsWith("data:") ? Math.round(s.length * 0.75) : new Blob([s]).size);

/* ----------------------------- store ----------------------------- */
interface FSState {
  nodes: Record<string, FSNode>; ready: boolean;
  init(): Promise<void>;
  create(parent: string, name: string, type: NodeType, extra?: Partial<FSNode>): string;
  rename(id: string, name: string): string;
  trash(ids: string[]): void; restore(ids: string[]): void; deleteForever(ids: string[]): void; emptyTrash(): void;
  move(ids: string[], parent: string): void; copy(ids: string[], parent: string): string[];
  write(id: string, content: string, mime?: string): void; touch(id: string): void;
  setPos(id: string, pos: { c: number; r: number }): void; setPositions(m: Record<string, { c: number; r: number }>): void;
  importFiles(parent: string, files: FileList | File[]): Promise<string[]>;
  resetAll(): Promise<void>; replaceAll(list: FSNode[]): Promise<void>;
}
function commit(put: FSNode[], del: string[] = []) {
  const nodes = { ...useFS.getState().nodes };
  put.forEach((n) => (nodes[n.id] = n)); del.forEach((i) => delete nodes[i]);
  useFS.setState({ nodes });
  idbWrite(put, del).catch(() => {});
}

export const useFS = create<FSState>((set, get) => ({
  nodes: {}, ready: false,
  async init() {
    let list: FSNode[] = [];
    try { list = await idbAll(); } catch { /* private mode — memory only */ }
    if (!list.length) { list = seed(); idbWrite(list, []).catch(() => {}); }
    const nodes: Record<string, FSNode> = {}; list.forEach((n) => (nodes[n.id] = n));
    // self-heal required system folders
    set({ nodes, ready: true });
  },
  create(parent, name, type, extra = {}) {
    const { nodes } = get(); const id = uid(); const t = now();
    const n: FSNode = { id, parent, name: uniqueName(nodes, parent, name), type, size: 0, created: t, modified: t, ...extra };
    if (n.content) n.size = byteLen(n.content);
    commit([n]); return id;
  },
  rename(id, name) {
    const { nodes } = get(); const n = nodes[id]; name = name.trim().replace(/[\\/:*?"<>|]/g, "");
    if (!n || !name || ["root", "c", "recycle", "user", "users"].includes(id)) return n?.name || "";
    const final = uniqueName(nodes, n.parent!, name, id);
    commit([{ ...n, name: final, modified: now() }]); return final;
  },
  trash(ids) {
    const { nodes } = get(); const upd: FSNode[] = [];
    ids.forEach((id) => { const n = nodes[id]; if (n && n.parent && n.parent !== "recycle" && !["root", "c", "recycle", "user", "users", "desktop", "documents", "downloads", "pictures", "music", "videos", "windows", "progfiles"].includes(id)) upd.push({ ...n, trashedFrom: n.parent, parent: "recycle", pos: undefined }); });
    if (upd.length) commit(upd);
  },
  restore(ids) {
    const { nodes } = get(); const upd: FSNode[] = [];
    ids.forEach((id) => { const n = nodes[id]; if (!n) return; const to = n.trashedFrom && nodes[n.trashedFrom] ? n.trashedFrom : "desktop"; upd.push({ ...n, parent: to, trashedFrom: undefined, name: uniqueName(nodes, to, n.name, id), pos: undefined }); });
    if (upd.length) commit(upd);
  },
  deleteForever(ids) {
    const { nodes } = get(); const del = new Set<string>();
    ids.forEach((id) => { if (nodes[id]) { del.add(id); descendants(nodes, id).forEach((d) => del.add(d.id)); } });
    commit([], [...del]);
  },
  emptyTrash() { get().deleteForever(kids(get().nodes, "recycle").map((n) => n.id)); },
  move(ids, parent) {
    const { nodes } = get(); const upd: FSNode[] = [];
    ids.forEach((id) => { const n = nodes[id]; if (!n || n.parent === parent || id === parent || isUnder(nodes, parent, id) || ["root", "c", "recycle"].includes(id)) return; upd.push({ ...n, parent, name: uniqueName(nodes, parent, n.name), trashedFrom: undefined, pos: undefined, modified: now() }); });
    if (upd.length) commit(upd);
  },
  copy(ids, parent) {
    const { nodes } = get(); const put: FSNode[] = []; const created: string[] = [];
    const t = now();
    const dup = (n: FSNode, to: string, top: boolean) => {
      const id = uid(); let name = n.name;
      if (top) { const same = kids(nodes, to).some((k) => k.name.toLowerCase() === n.name.toLowerCase()) || put.some((p) => p.parent === to && p.name.toLowerCase() === n.name.toLowerCase());
        if (same) { const d = n.name.lastIndexOf("."); const base = d > 0 && n.type === "file" ? n.name.slice(0, d) : n.name; const e = d > 0 && n.type === "file" ? n.name.slice(d) : ""; let cand = `${base} - Copy${e}`; for (let i = 2; kids(nodes, to).some((k) => k.name === cand) || put.some((p) => p.parent === to && p.name === cand); i++) cand = `${base} - Copy (${i})${e}`; name = cand; } }
      put.push({ ...n, id, parent: to, name, created: t, modified: t, pos: undefined, trashedFrom: undefined, opened: undefined });
      if (top) created.push(id);
      if (n.type === "folder") kids(nodes, n.id).forEach((k) => dup(k, id, false));
    };
    ids.forEach((id) => { const n = nodes[id]; if (n && !isUnder(nodes, parent, id) && !["root", "c", "recycle"].includes(id)) dup(n, parent, true); });
    if (put.length) commit(put); return created;
  },
  write(id, content, mime) {
    const n = get().nodes[id]; if (!n) return;
    commit([{ ...n, content, mime: mime || n.mime, size: byteLen(content), modified: now() }]);
  },
  touch(id) { const n = get().nodes[id]; if (n) commit([{ ...n, opened: now() }]); },
  setPos(id, pos) { const n = get().nodes[id]; if (n) commit([{ ...n, pos }]); },
  setPositions(m) { const nodes = get().nodes; const upd = Object.entries(m).filter(([id]) => nodes[id]).map(([id, pos]) => ({ ...nodes[id], pos })); if (upd.length) commit(upd); },
  async importFiles(parent, files) {
    const ids: string[] = [];
    for (const f of Array.from(files)) {
      const asText = f.type.startsWith("text/") || isTextName(f.name) || f.type === "application/json";
      const content = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); asText ? r.readAsText(f) : r.readAsDataURL(f); });
      ids.push(get().create(parent, f.name, "file", { content, mime: f.type || (asText ? "text/plain" : "application/octet-stream"), size: f.size }));
    }
    return ids;
  },
  async resetAll() { try { await idbClear(); } catch { /* noop */ } const list = seed(); idbWrite(list, []).catch(() => {}); const nodes: Record<string, FSNode> = {}; list.forEach((n) => (nodes[n.id] = n)); set({ nodes }); },
  async replaceAll(list) { try { await idbClear(); } catch { /* noop */ } idbWrite(list, []).catch(() => {}); const nodes: Record<string, FSNode> = {}; list.forEach((n) => (nodes[n.id] = n)); set({ nodes }); },
}));

/* ---------------- import / export (user-initiated only) ---------------- */
export function download(name: string, blob: Blob) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export async function exportNode(n: FSNode, srcResolver: (n: FSNode) => string) {
  if (n.type !== "file") return;
  const c = n.content || "";
  if (c.startsWith("data:") || c.startsWith("asset:")) { const blob = await (await fetch(c.startsWith("asset:") ? srcResolver(n) : c)).blob(); download(n.name, blob); }
  else download(n.name, new Blob([c], { type: n.mime || "text/plain" }));
}
export function exportAll() {
  const nodes = Object.values(useFS.getState().nodes);
  download(`win11-sim-backup-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({ app: "win11-sim", version: 1, nodes })], { type: "application/json" }));
}
export async function importBackup(file: File): Promise<boolean> {
  try { const j = JSON.parse(await file.text()); if (j.app !== "win11-sim" || !Array.isArray(j.nodes)) return false; await useFS.getState().replaceAll(j.nodes); return true; } catch { return false; }
}
