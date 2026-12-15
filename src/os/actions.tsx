import { useFS, isImage, isText, exportNode, kids, descendants } from "./fs";
import type { FSNode } from "./fs";
import { nodeSrc } from "./assets";
import { useOS } from "./store";
import { useSettings } from "./settings";

/** Open a filesystem node with its associated simulated application. */
export function openNode(n: FSNode) {
  const os = useOS.getState();
  if (n.type === "folder") { os.launch("explorer", { loc: n.id }); return; }
  if (n.type === "shortcut") { if (n.target) os.launch(n.target, n.args); return; }
  useFS.getState().touch(n.id);
  if (isImage(n)) { os.launch("photos", { fileId: n.id }); return; }
  if (isText(n)) { os.launch("notepad", { fileId: n.id }); return; }
  os.msg({ title: "Open file", icon: "warn", message: `Windows can't open "${n.name}" because no simulated app is associated with this file type. You can download it to open it on your real computer.`,
    buttons: [{ label: "Download", primary: true, onClick: () => exportNode(n, nodeSrc) }, { label: "Open in Notepad", onClick: () => os.launch("notepad", { fileId: n.id }) }, { label: "Cancel" }] });
}

export function newItem(parent: string, kind: "folder" | "text"): string {
  const fs = useFS.getState();
  const id = kind === "folder" ? fs.create(parent, "New folder", "folder") : fs.create(parent, "New Text Document.txt", "file", { content: "", mime: "text/plain" });
  useOS.getState().requestRename(id);
  return id;
}
export function copyIds(ids: string[], mode: "copy" | "cut") { if (ids.length) useOS.getState().setClip({ ids, mode }); }
export function paste(parent: string): string[] {
  const os = useOS.getState(); const fs = useFS.getState(); const c = os.clip; if (!c || parent === "recycle") return [];
  const valid = c.ids.filter((i) => fs.nodes[i]);
  if (c.mode === "copy") return fs.copy(valid, parent);
  fs.move(valid, parent); os.setClip(null); return valid;
}
export function deleteIds(ids: string[]) {
  const fs = useFS.getState(); const os = useOS.getState();
  const nodes = ids.map((i) => fs.nodes[i]).filter(Boolean); if (!nodes.length) return;
  if (nodes.every((n) => n.parent === "recycle")) {
    os.msg({ title: "Delete", icon: "warn", message: `Are you sure you want to permanently delete ${nodes.length === 1 ? `"${nodes[0].name}"` : `these ${nodes.length} items`}?`, buttons: [{ label: "Delete", primary: true, onClick: () => fs.deleteForever(ids) }, { label: "Cancel" }] });
    return;
  }
  fs.trash(ids);
}
export function showProps(ids: string[]) { if (ids.length) useOS.getState().launch("props", { ids }); }
export function setAsWallpaper(id: string) { useSettings.getState().update_({ wallpaper: `fs:${id}` }); useOS.getState().notify({ appId: "settings", title: "Background changed", body: "Your desktop background has been updated." }); }
export function folderStats(nodes: Record<string, FSNode>, id: string) { const d = descendants(nodes, id); return { files: d.filter((x) => x.type !== "folder").length, folders: d.filter((x) => x.type === "folder").length, size: d.reduce((a, x) => a + (x.type === "file" ? x.size : 0), 0) }; }
export const countKids = (nodes: Record<string, FSNode>, id: string) => kids(nodes, id).length;
