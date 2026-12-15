import type { ReactNode } from "react";
import { useFS, isImage, ext } from "./fs";
import type { FSNode } from "./fs";
import { nodeSrc } from "./assets";

const Svg = ({ size = 32, children }: { size?: number; children: ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" style={{ flexShrink: 0 }}>{children}</svg>
);
const G = ({ id, a, b, v = true }: { id: string; a: string; b: string; v?: boolean }) => (
  <linearGradient id={id} x1="0" y1="0" x2={v ? "0" : "1"} y2={v ? "1" : "1"}><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
);

/** Global gradient definitions — rendered first in the DOM (never display:none) so every icon can reference them even if
 *  an earlier duplicate lives inside a hidden window. */
export function IconDefs() {
  const L = (id: string, a: string, b: string) => <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>;
  return (
    <svg width="0" height="0" aria-hidden style={{ position: "absolute", pointerEvents: "none" }}><defs>
      {L("fb", "#e6a21a", "#c9800a")}{L("ff", "#ffe28f", "#fbbf24")}{L("e1", "#35b6f2", "#0a4fa3")}{L("s1", "#4aa8ff", "#0b57c9")}{L("g1", "#9aa7b4", "#5d6b78")}{L("n1", "#3b9bff", "#1566d6")}{L("c1", "#4a5866", "#2a333d")}
      {L("p1", "#5cc8ff", "#1d6fe0")}{L("k1", "#3c8bf0", "#0b4fb3")}{L("t1", "#2f4256", "#16222e")}{L("m1", "#4cc2ff", "#0b5fd0")}{L("d1", "#d9dee3", "#aab3bc")}
      <linearGradient id="e2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#3ee08a" /><stop offset="1" stopColor="#17b3d1" /></linearGradient>
      <linearGradient id="wl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4cc2ff" /><stop offset="1" stopColor="#0067c0" /></linearGradient>
    </defs></svg>
  );
}

export function WinLogo({ size = 20, color }: { size?: number; color?: string }) {
  const f = color || "url(#wl)";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
      <defs><linearGradient id="wl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4cc2ff" /><stop offset="1" stopColor="#0067c0" /></linearGradient></defs>
      <rect x="2" y="2" width="9.5" height="9.5" rx="1.2" fill={f} /><rect x="12.5" y="2" width="9.5" height="9.5" rx="1.2" fill={f} />
      <rect x="2" y="12.5" width="9.5" height="9.5" rx="1.2" fill={f} /><rect x="12.5" y="12.5" width="9.5" height="9.5" rx="1.2" fill={f} />
    </svg>
  );
}

function Folder({ size, badge, blue }: { size: number; badge?: string; blue?: boolean }) {
  return (
    <Svg size={size}>
      <defs><G id="fb" a="#e6a21a" b="#c9800a" /><G id="ff" a="#ffe28f" b="#fbbf24" /></defs>
      <path d="M4 11a3 3 0 0 1 3-3h10.2a3 3 0 0 1 2.1.9L23 12h18a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="url(#fb)" />
      <path d="M4 18a3 3 0 0 1 3-3h34a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="url(#ff)" />
      {blue && <path d="M4 30h40v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#2b88f0" />}
      {badge === "downloads" && <path d="M24 21v13m-6-6 6 6 6-6" stroke="#1a9b4b" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
      {badge === "documents" && <path d="M17 20h14v16H17z M20 25h8 M20 29h8" stroke="#fff" fill="#fff" strokeWidth="1.5" opacity=".9" />}
      {badge === "pictures" && <g><rect x="15" y="21" width="18" height="14" rx="2" fill="#4aa3ff" /><path d="M15 33l5-6 4 4 3-3 6 5v2a2 2 0 0 1-2 2H17a2 2 0 0 1-2-2z" fill="#1d7a4a" /></g>}
      {badge === "music" && <path d="M28 20v12a3 3 0 1 1-2-2.8V23l-6 1.5V34a3 3 0 1 1-2-2.8V22z" fill="#e0457b" />}
      {badge === "videos" && <g><rect x="15" y="21" width="18" height="14" rx="2.5" fill="#8a5ad6" /><path d="M22 25l6 3-6 3z" fill="#fff" /></g>}
      {badge === "desktop" && <g><rect x="15" y="21" width="18" height="13" rx="2" fill="#2b88f0" /><rect x="19" y="36" width="10" height="1.8" fill="#2b88f0" /></g>}
    </Svg>
  );
}

const ICONS: Record<string, (s: number) => ReactNode> = {
  folder: (s) => <Folder size={s} />,
  explorer: (s) => <Folder size={s} blue />,
  edge: (s) => (
    <Svg size={s}><defs><G id="e1" a="#35b6f2" b="#0a4fa3" /><linearGradient id="e2" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#3ee08a" /><stop offset="1" stopColor="#17b3d1" /></linearGradient></defs>
      <circle cx="24" cy="24" r="20" fill="url(#e1)" />
      <path d="M4.3 27.5C6 38 14 44 24 44c8 0 15-4 18.6-11-5.6 4.4-13 5-18.5 1.8-5-3-6-8-3.3-11.3z" fill="url(#e2)" />
      <path d="M13 22c.8-6 5.3-9.5 11-9.5 6.5 0 10.6 4.4 10.6 10.5H13z" fill="#0a3f8a" opacity=".45" />
      <path d="M13 24h22c0-6-4-11-11-11-6 0-10 4.2-11 11z" fill="#9ae0ff" opacity=".35" /></Svg>
  ),
  store: (s) => (
    <Svg size={s}><defs><G id="s1" a="#4aa8ff" b="#0b57c9" /></defs>
      <path d="M16 17v-2a8 8 0 0 1 16 0v2" stroke="#d9e4f0" strokeWidth="3" /><rect x="6" y="15" width="36" height="28" rx="4.5" fill="url(#s1)" />
      <rect x="16.5" y="22.5" width="7" height="7" fill="#f25022" /><rect x="24.5" y="22.5" width="7" height="7" fill="#7fba00" /><rect x="16.5" y="30.5" width="7" height="7" fill="#00a4ef" /><rect x="24.5" y="30.5" width="7" height="7" fill="#ffb900" /></Svg>
  ),
  settings: (s) => (
    <Svg size={s}><defs><G id="g1" a="#9aa7b4" b="#5d6b78" /></defs>
      <g transform="translate(24 24)"><g fill="url(#g1)">{[0, 45, 90, 135].map((a) => <rect key={a} x="-4.2" y="-21" width="8.4" height="42" rx="2.2" transform={`rotate(${a})`} />)}<circle r="15.5" /></g><circle r="7.2" fill="#26323d" /><circle r="7.2" fill="none" stroke="#fff" strokeOpacity=".25" /></g></Svg>
  ),
  notepad: (s) => (
    <Svg size={s}><defs><G id="n1" a="#3b9bff" b="#1566d6" /></defs>
      <rect x="9" y="5" width="30" height="38" rx="4" fill="#f4f8ff" stroke="#b9cce6" /><path d="M9 9a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v6H9z" fill="url(#n1)" />
      {[13, 20, 27].map((x) => <circle key={x} cx={x + 4} cy="8" r="1.6" fill="#fff" />)}
      <path d="M14 22h20M14 28h20M14 34h12" stroke="#8aa4c8" strokeWidth="2" strokeLinecap="round" /></Svg>
  ),
  calc: (s) => (
    <Svg size={s}><defs><G id="c1" a="#4a5866" b="#2a333d" /></defs>
      <rect x="7" y="4" width="34" height="40" rx="5" fill="url(#c1)" /><rect x="11" y="8" width="26" height="9" rx="2" fill="#d4ecff" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={r + "" + c} x={11 + c * 9} y={21 + r * 7.5} width="8" height="6" rx="1.5" fill={c === 2 ? "#4aa8ff" : "#8b99a8"} />))}
      <rect x="11" y="36.5" width="17" height="4.5" rx="1.5" fill="#8b99a8" /><rect x="29" y="36.5" width="8" height="4.5" rx="1.5" fill="#2ec27e" /></Svg>
  ),
  paint: (s) => (
    <Svg size={s}><path d="M24 4C12.4 4 4 12.7 4 23.5 4 34.7 12.6 43 22.5 43c3.4 0 4.6-2 3.2-4.4-1.4-2.3-.3-4.6 2.6-4.6H35c5.4 0 9-3.4 9-8.6C44 11.7 35.6 4 24 4z" fill="#f4f4f4" stroke="#c8c8c8" />
      <circle cx="14" cy="21" r="3.4" fill="#e5383b" /><circle cx="21" cy="12.5" r="3.4" fill="#ffc300" /><circle cx="31.5" cy="13.5" r="3.4" fill="#2db84d" /><circle cx="37" cy="23" r="3.4" fill="#2f80ed" /><circle cx="15" cy="31" r="3.4" fill="#a855f7" /></Svg>
  ),
  photos: (s) => (
    <Svg size={s}><defs><G id="p1" a="#5cc8ff" b="#1d6fe0" /></defs><rect x="5" y="7" width="38" height="34" rx="5" fill="url(#p1)" /><circle cx="33" cy="17" r="4.2" fill="#fff3b0" />
      <path d="M5 35l11-13 8 9 5-5 14 13v1a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z" fill="#2a9d6a" /><path d="M5 38l9-8 8 7 7-6 14 9v1a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#146c43" opacity=".85" /></Svg>
  ),
  clock: (s) => (
    <Svg size={s}><defs><G id="k1" a="#3c8bf0" b="#0b4fb3" /></defs><circle cx="24" cy="24" r="20" fill="url(#k1)" /><circle cx="24" cy="24" r="15.5" fill="#fff" />
      <path d="M24 12.5V24l7 4.5" stroke="#1a3d73" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><circle cx="24" cy="24" r="1.8" fill="#e5383b" /></Svg>
  ),
  calendar: (s) => (
    <Svg size={s}><rect x="6" y="6" width="36" height="37" rx="5" fill="#fff" stroke="#cfd6df" /><path d="M6 11a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v6H6z" fill="#d13438" />
      <text x="24" y="37" textAnchor="middle" fontSize="19" fontWeight="600" fill="#222" fontFamily="Segoe UI, system-ui, sans-serif">{new Date().getDate()}</text></Svg>
  ),
  terminal: (s) => (
    <Svg size={s}><rect x="4" y="7" width="40" height="34" rx="5" fill="#1d1d1f" stroke="#555" /><path d="M4 12a5 5 0 0 1 5-5h30a5 5 0 0 1 5 5v2H4z" fill="#3a3a3d" />
      <path d="M12 22l6 5-6 5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /><path d="M22 33h10" stroke="#4aa8ff" strokeWidth="2.6" strokeLinecap="round" /></Svg>
  ),
  taskmgr: (s) => (
    <Svg size={s}><defs><G id="t1" a="#2f4256" b="#16222e" /></defs><rect x="5" y="6" width="38" height="36" rx="5" fill="url(#t1)" />
      <path d="M9 34l7-10 6 5 7-13 5 8 4-3" stroke="#3ddc84" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M9 38h30" stroke="#5c7288" strokeWidth="1.5" /></Svg>
  ),
  minesweeper: (s) => (
    <Svg size={s}><rect x="5" y="5" width="38" height="38" rx="5" fill="#c9cdd2" stroke="#8a9096" /><circle cx="24" cy="24" r="9" fill="#222" />
      {[0, 45, 90, 135].map((a) => <rect key={a} x="22.8" y="10" width="2.4" height="28" rx="1" fill="#222" transform={`rotate(${a} 24 24)`} />)}<circle cx="21" cy="21" r="2.6" fill="#fff" /></Svg>
  ),
  snake: (s) => (
    <Svg size={s}><rect x="4" y="4" width="40" height="40" rx="7" fill="#2e7d32" />
      <path d="M12 34h10a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h14" stroke="#b9f6ca" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="34" cy="18" r="1.4" fill="#222" /><circle cx="14" cy="14" r="3" fill="#ff5252" /></Svg>
  ),
  g2048: (s) => (
    <Svg size={s}><rect x="4" y="4" width="40" height="40" rx="7" fill="#f2b179" /><text x="24" y="30" textAnchor="middle" fontSize="15" fontWeight="800" fill="#fff" fontFamily="Segoe UI, system-ui, sans-serif">2048</text></Svg>
  ),
  stickynotes: (s) => (
    <Svg size={s}><path d="M7 7h34v24l-10 10H7z" fill="#ffe66d" /><path d="M31 41V33a2 2 0 0 1 2-2h8z" fill="#e8c84a" /><path d="M13 16h22M13 22h22M13 28h12" stroke="#b79a1f" strokeWidth="2" strokeLinecap="round" /></Svg>
  ),
  thispc: (s) => (
    <Svg size={s}><defs><G id="m1" a="#4cc2ff" b="#0b5fd0" /></defs><rect x="4" y="7" width="40" height="27" rx="3" fill="#2b3945" /><rect x="6.5" y="9.5" width="35" height="22" rx="1.5" fill="url(#m1)" />
      <path d="M6.5 25c8-6 16-6 35-2v8.500H6.500z" fill="#fff" opacity=".18" /><path d="M20 41h8M24 34v7" stroke="#8a97a3" strokeWidth="3" strokeLinecap="round" /></Svg>
  ),
  disk: (s) => (
    <Svg size={s}><defs><G id="d1" a="#d9dee3" b="#aab3bc" /></defs><rect x="4" y="14" width="40" height="20" rx="4" fill="url(#d1)" stroke="#8d97a1" /><rect x="9" y="21" width="22" height="4" rx="2" fill="#6b7682" opacity=".5" /><circle cx="37" cy="26" r="2" fill="#2ec27e" /></Svg>
  ),
  recycle: (s) => (
    <Svg size={s}><path d="M11 14h26l-2.500 27a3 3 0 0 1-3 2.700H16.500a3 3 0 0 1-3-2.700z" fill="#cfe3f5" stroke="#7fa6cc" strokeWidth="1.5" /><rect x="8" y="9" width="32" height="5" rx="2.500" fill="#a9c8e6" stroke="#7fa6cc" /><path d="M19 7h10" stroke="#7fa6cc" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 21l-4 6h3v4h2v-4h3z" fill="#2ea0ff" opacity=".9" /></Svg>
  ),
  recycleFull: (s) => (
    <Svg size={s}><path d="M11 14h26l-2.500 27a3 3 0 0 1-3 2.700H16.500a3 3 0 0 1-3-2.700z" fill="#cfe3f5" stroke="#7fa6cc" strokeWidth="1.5" /><path d="M14 13l4-5 6 4 6-6 5 7z" fill="#f5f5f5" stroke="#b5b5b5" /><rect x="8" y="12" width="32" height="5" rx="2.500" fill="#a9c8e6" stroke="#7fa6cc" /></Svg>
  ),
  run: (s) => (
    <Svg size={s}><rect x="4" y="9" width="40" height="30" rx="4" fill="#eef3f9" stroke="#9fb3c8" /><path d="M4 13a4 4 0 0 1 4-4h32a4 4 0 0 1 4 4v3H4z" fill="#2b88f0" /><path d="M12 24l6 4-6 4M22 33h12" stroke="#2b3945" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></Svg>
  ),
  file: (s) => (
    <Svg size={s}><path d="M10 4h19l10 10v28a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff" stroke="#b5bcc6" /><path d="M29 4v8a2 2 0 0 0 2 2h8z" fill="#dfe5ec" stroke="#b5bcc6" strokeLinejoin="round" /></Svg>
  ),
  text: (s) => (
    <Svg size={s}><path d="M10 4h19l10 10v28a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff" stroke="#b5bcc6" /><path d="M29 4v8a2 2 0 0 0 2 2h8z" fill="#dfe5ec" stroke="#b5bcc6" strokeLinejoin="round" /><path d="M14 22h20M14 27h20M14 32h20M14 37h12" stroke="#7f95b0" strokeWidth="1.800" strokeLinecap="round" /></Svg>
  ),
  image: (s) => (
    <Svg size={s}><rect x="5" y="9" width="38" height="30" rx="3" fill="#fff" stroke="#b5bcc6" /><rect x="8" y="12" width="32" height="24" rx="1.500" fill="#7cc4ff" /><circle cx="32" cy="19" r="3" fill="#fff6b0" /><path d="M8 33l9-10 7 7 5-5 11 10v1H8z" fill="#2a9d6a" /></Svg>
  ),
  user: (s) => (
    <Svg size={s}><circle cx="24" cy="24" r="22" fill="#6b7a8c" /><circle cx="24" cy="19" r="7.500" fill="#e8edf3" /><path d="M9 38c2-7 8-10 15-10s13 3 15 10a22 22 0 0 1-30 0z" fill="#e8edf3" /></Svg>
  ),
};

ICONS.system = ICONS.settings;
export function AppIcon({ id, size = 32 }: { id: string; size?: number }) {
  return <>{(ICONS[id] || ICONS.file)(size)}</>;
}
const BADGES: Record<string, string> = { desktop: "desktop", documents: "documents", downloads: "downloads", pictures: "pictures", music: "music", videos: "videos" };
function Bin({ size }: { size: number }) { const full = useFS((s) => Object.values(s.nodes).some((n) => n.parent === "recycle")); return <AppIcon id={full ? "recycleFull" : "recycle"} size={size} />; }

export function NodeIcon({ node, size = 32, thumb }: { node: FSNode; size?: number; thumb?: boolean }) {
  if (node.type === "folder") {
    if (node.id === "root") return <AppIcon id="thispc" size={size} />;
    if (node.id === "c") return <AppIcon id="disk" size={size} />;
    if (node.id === "recycle") return <Bin size={size} />;
    return <Folder size={size} badge={BADGES[node.id]} />;
  }
  if (node.type === "shortcut") {
    const t = node.target || "file";
    let icon: ReactNode;
    if (t === "explorer" && node.args?.loc === "root") return <AppIcon id="thispc" size={size} />;
    if (t === "explorer" && node.args?.loc === "recycle") return <Bin size={size} />;
    icon = <AppIcon id={t} size={size} />;
    if (["explorer", "edge", "store", "settings"].includes(t) && node.id.startsWith("sc-")) return <>{icon}</>;
    return (
      <span style={{ position: "relative", width: size, height: size, display: "inline-block", flexShrink: 0 }}>
        {icon}
        <svg width={size * 0.36} height={size * 0.36} viewBox="0 0 16 16" style={{ position: "absolute", left: 1, bottom: 1 }}><rect width="16" height="16" rx="3" fill="#fff" stroke="#bbb" /><path d="M5 11l6-6M6 5h5v5" stroke="#1a6fd6" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    );
  }
  if (isImage(node)) {
    if (thumb) { const src = nodeSrc(node); if (src) return <span style={{ width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><img src={src} alt="" draggable={false} loading="lazy" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "cover", borderRadius: 2, boxShadow: "0 0 0 1px rgba(0,0,0,.2), 0 1px 4px rgba(0,0,0,.25)", background: "#fff", width: size * 0.92, height: size * 0.78 }} /></span>; }
    return <AppIcon id="image" size={size} />;
  }
  const e = ext(node.name);
  return <AppIcon id={["txt", "md", "json", "log", "csv"].includes(e) ? "text" : "file"} size={size} />;
}

export function Avatar({ avatar, size = 40, name }: { avatar: string; size?: number; name?: string }) {
  const GR = ["#0078d4,#5ec2ff", "#744da9,#e08bff", "#e3008c,#ff9bc9", "#107c10,#7fe07f", "#ca5010,#ffc27a", "#2d3a4a,#8aa0b8"];
  if (avatar.startsWith("data:")) return <img src={avatar} alt="" draggable={false} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />;
  const [a, b] = GR[Number(avatar.split(":")[1]) % GR.length || 0].split(",");
  return (
    <span style={{ width: size, height: size, borderRadius: "50%", background: `linear-gradient(135deg, ${a}, ${b})`, display: "inline-flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden", flexShrink: 0 }} title={name}>
      <svg width={size * 0.82} height={size * 0.82} viewBox="0 0 48 48"><circle cx="24" cy="18" r="8" fill="#fff" opacity=".92" /><path d="M6 48c1-11 8-17 18-17s17 6 18 17z" fill="#fff" opacity=".92" /></svg>
    </span>
  );
}
