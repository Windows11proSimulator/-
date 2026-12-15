import type { AppProps } from "../os/types";
import { useFS, kindOf, fmtSize, pathOf } from "../os/fs";
import { NodeIcon } from "../os/icons";
import { useOS } from "../os/store";
import { folderStats } from "../os/actions";

export default function Properties({ winId, props }: AppProps) {
  const nodes = useFS((s) => s.nodes); const ids: string[] = props?.ids || []; const list = ids.map((i) => nodes[i]).filter(Boolean); const first = list[0]; const close = () => useOS.getState().closeWin(winId);
  if (!first) return <div className="p-6 text-sm text-fg2">This item no longer exists.</div>;
  const st = first.type === "folder" ? folderStats(nodes, first.id) : null; const total = list.reduce((a, n) => a + (n.type === "folder" ? folderStats(nodes, n.id).size : n.size), 0);
  const fmt = (t?: number) => (t ? new Date(t).toLocaleString() : "—");
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="grid grid-cols-[110px_1fr] gap-2 py-1.5 text-[13px] border-b border-stroke"><span className="text-fg2">{k}</span><span className="break-all selectable">{v}</span></div>;
  return (
    <div className="flex flex-col h-full bg-mica">
      <div className="flex-1 overflow-y-auto scroll p-5">
        <div className="flex items-center gap-4 pb-4 border-b border-stroke"><NodeIcon node={first} size={48} thumb /><div className="font-semibold break-all">{list.length > 1 ? `${list.length} items` : first.name}</div></div>
        {list.length === 1 ? (<>
          <Row k="Type of item:" v={kindOf(first)} /><Row k="Location:" v={first.id === "root" ? "—" : pathOf(nodes, first.parent || "root")} />
          <Row k="Size:" v={`${fmtSize(total)} (${total.toLocaleString()} bytes)`} />{st && <Row k="Contains:" v={`${st.files} Files, ${st.folders} Folders`} />}
          <Row k="Created:" v={fmt(first.created)} /><Row k="Modified:" v={fmt(first.modified)} /><Row k="Last opened:" v={fmt(first.opened)} />
          {first.type === "shortcut" && <Row k="Target:" v={first.target} />}
          <div className="text-[11px] text-fg3 mt-4">This item is stored in your browser's IndexedDB — it is not a file on your real computer.</div></>) : (<><Row k="Types:" v="Multiple types" /><Row k="Total size:" v={fmtSize(total)} /></>)}
      </div>
      <div className="p-3 flex justify-end gap-2 border-t border-stroke" style={{ background: "var(--hover)" }}><button className="btn btn-accent min-w-[80px]" onClick={close}>OK</button><button className="btn min-w-[80px]" onClick={close}>Cancel</button></div>
    </div>
  );
}
