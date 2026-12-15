import { useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Image as ImgI, Pin, Search, ShieldCheck, Trash2, Upload, ArrowUp, ArrowDown } from "lucide-react";
import type { ReactNode } from "react";
import { useSettings, ACCENTS, CITIES, fmtTime } from "../../os/settings";
import { useOS } from "../../os/store";
import { useFS, kids, isImage } from "../../os/fs";
import { nodeSrc, WALLPAPERS } from "../../os/assets";
import { APPS, appList } from "../../os/registry";
import { AppIcon, Avatar } from "../../os/icons";
import { useNow } from "../../os/hooks";
import { Slider, Toggle, timeAgo } from "../../os/ui";
import { Group, Row, Sel, Tog, Bar, Note } from "./ui";

const st = () => useOS.getState();
type Page = () => ReactNode;

const Thumb = ({ css, on, onClick, label }: { css: string; on: boolean; onClick: () => void; label?: string }) => (
  <button onClick={onClick} title={label} aria-label={label} className={`relative rounded-md overflow-hidden border-2 transition-all ${on ? "border-accent" : "border-transparent hover:border-stroke2"}`} style={{ width: 150, height: 90, background: css }}>{on && <span className="absolute top-1 right-1 w-5 h-5 rounded-full bg-accent text-[var(--accent-fg)] flex items-center justify-center"><Check size={12} /></span>}</button>
);

const Background: Page = () => {
  const s = useSettings(); const { update_: u } = s; const nodes = useFS((f) => f.nodes); const file = useRef<HTMLInputElement>(null); const pics = kids(nodes, "pictures").filter(isImage);
  const wpCss = (id: string) => (id.startsWith("fs:") ? `url("${nodeSrc(nodes[id.slice(3)])}") center/cover` : WALLPAPERS.find((w) => w.id === id)?.css || "");
  return (<>
    <div className="card p-4 mb-4 flex justify-center"><div className="rounded-lg overflow-hidden border border-stroke2 shadow-lg" style={{ width: 300, height: 170, background: wpCss(s.wallpaper) }}><div className="h-full flex items-end"><div className="w-full h-3 taskbar-bg flex justify-center gap-1 items-center">{[0, 1, 2, 3].map((i) => <span key={i} className="w-1.5 h-1.5 rounded-sm bg-fg3" />)}</div></div></div></div>
    <Group title="Personalize your background"><Row title="Choose a photo" desc="Browse your computer — the image is copied into the simulated Pictures folder"><button className="btn" onClick={() => file.current?.click()}><Upload size={14} />Browse photos</button></Row></Group>
    <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; const [id] = await useFS.getState().importFiles("pictures", [f]); u({ wallpaper: `fs:${id}` }); st().notify({ appId: "settings", title: "Background changed", body: `${f.name} is now your desktop background.` }); }} />
    <Group title="Windows wallpapers"><div className="flex flex-wrap gap-3 p-1">{WALLPAPERS.map((w) => <Thumb key={w.id} css={w.css} label={w.name} on={s.wallpaper === w.id} onClick={() => u({ wallpaper: w.id, ...(w.dark !== undefined && false ? {} : {}) })} />)}</div></Group>
    {pics.length > 0 && <Group title="Recent images (from Pictures)"><div className="flex flex-wrap gap-3 p-1">{pics.map((p) => <Thumb key={p.id} css={wpCss(`fs:${p.id}`)} label={p.name} on={s.wallpaper === `fs:${p.id}`} onClick={() => u({ wallpaper: `fs:${p.id}` })} />)}</div></Group>}
    <Group title="Desktop icons"><Row title="Icon size"><Sel value={s.iconSize} onChange={(v) => u({ iconSize: v as any })} options={[["small", "Small"], ["medium", "Medium"], ["large", "Large"]]} /></Row><Row title="Show desktop icons"><Tog on={s.showDesktopIcons} onChange={(v) => u({ showDesktopIcons: v })} /></Row><Row title="Auto arrange icons"><Tog on={s.autoArrange} onChange={(v) => u({ autoArrange: v })} /></Row></Group>
  </>);
};

const Colors: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<><Group>
    <Row title="Choose your mode" desc="Change the colours that appear in Windows and your apps"><Sel value={s.theme} onChange={(v) => u({ theme: v as any })} options={[["light", "Light"], ["dark", "Dark"]]} /></Row>
    <Row title="Transparency effects" desc="Windows and surfaces appear translucent"><Tog on={s.transparency} onChange={(v) => u({ transparency: v })} /></Row></Group>
    <Group title="Accent colour"><div className="card p-4"><div className="flex flex-wrap gap-2">{ACCENTS.map((c) => <button key={c} aria-label={c} onClick={() => u({ accent: c })} className={`w-9 h-9 rounded-md flex items-center justify-center border-2 ${s.accent === c ? "border-fg" : "border-transparent hover:border-stroke2"}`} style={{ background: c }}>{s.accent === c && <Check size={16} color="#fff" />}</button>)}</div>
      <div className="flex items-center gap-3 mt-4 text-sm">Custom colour<input type="color" value={s.accent} onChange={(e) => u({ accent: e.target.value })} className="w-10 h-8 rounded cursor-pointer bg-transparent" /><span className="text-fg2 font-mono text-xs">{s.accent}</span></div></div></Group></>);
};

const THEMES = [{ n: "Windows (light)", theme: "light", wallpaper: "bloom-light", accent: "#0067c0" }, { n: "Windows (dark)", theme: "dark", wallpaper: "bloom-dark", accent: "#0067c0" }, { n: "Captured Motion", theme: "light", wallpaper: "lake", accent: "#038387" }, { n: "Sunrise", theme: "dark", wallpaper: "silk", accent: "#e3008c" }, { n: "Flow (dark)", theme: "dark", wallpaper: "aurora", accent: "#744da9" }];
const Themes: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<><Group title="Select a theme to apply"><div className="flex flex-wrap gap-4 p-1">{THEMES.map((t) => { const on = s.theme === t.theme && s.wallpaper === t.wallpaper && s.accent === t.accent; return (
    <button key={t.n} onClick={() => u({ theme: t.theme as any, wallpaper: t.wallpaper, accent: t.accent, lockWallpaper: t.wallpaper === "bloom-light" ? "bloom-dark" : t.wallpaper })} className={`text-left rounded-lg p-1.5 border-2 ${on ? "border-accent" : "border-transparent hover:bg-hov"}`}><div className="rounded-md overflow-hidden relative" style={{ width: 170, height: 100, background: WALLPAPERS.find((w) => w.id === t.wallpaper)?.css }}><div className="absolute left-3 top-3 w-20 h-12 rounded-md" style={{ background: t.theme === "dark" ? "#202020" : "#f3f3f3", border: "1px solid rgba(0,0,0,.2)" }}><div className="h-2.5 w-full rounded-t-md" style={{ background: t.accent }} /></div></div><div className="text-[13px] mt-1.5 px-1">{t.n}</div></button>); })}</div></Group>
    <Group title="Related settings"><Row title="Contrast themes" desc="Colour themes for low vision, light sensitivity"><Tog on={s.highContrast} onChange={(v) => u({ highContrast: v })} /></Row></Group></>);
};

const LockP: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<><div className="card p-4 mb-4 flex justify-center"><div className="rounded-lg overflow-hidden border border-stroke2 relative text-white text-center" style={{ width: 300, height: 170, background: WALLPAPERS.find((w) => w.id === s.lockWallpaper)?.css || WALLPAPERS[1].css }}><div className="pt-6 text-4xl font-light drop-shadow">{fmtTime(new Date(), s.hour24).replace(/\s?[AP]M/i, "")}</div><div className="text-xs drop-shadow">{new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div></div></div>
    <Group title="Personalize your lock screen"><div className="flex flex-wrap gap-3 p-1">{WALLPAPERS.slice(0, 7).map((w) => <Thumb key={w.id} css={w.css} label={w.name} on={s.lockWallpaper === w.id} onClick={() => u({ lockWallpaper: w.id })} />)}</div></Group>
    <Group><Row title="Lock now" desc="Preview your lock screen"><button className="btn" onClick={() => st().lock()}>Lock</button></Row></Group></>);
};

const StartP: Page = () => {
  const s = useSettings(); const { update_: u } = s; const avail = appList().filter((a) => (a.system || s.installed.includes(a.id)) && !s.startPinned.includes(a.id));
  const move = (i: number, d: number) => { const a = [...s.startPinned]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; u({ startPinned: a }); };
  return (<><Group title="Pinned apps on Start">{s.startPinned.filter((a) => APPS[a]).map((a, i) => <Row key={a} icon={<AppIcon id={a} size={22} />} title={APPS[a].name}><button className="btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={14} /></button><button className="btn" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown size={14} /></button><button className="btn" onClick={() => u({ startPinned: s.startPinned.filter((x) => x !== a) })}>Unpin</button></Row>)}</Group>
    {avail.length > 0 && <Group title="Add to Start">{avail.map((a) => <Row key={a.id} icon={<AppIcon id={a.id} size={22} />} title={a.name}><button className="btn" onClick={() => u({ startPinned: [...s.startPinned, a.id] })}><Pin size={14} />Pin</button></Row>)}</Group>}</>);
};

const TaskbarP: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<><Group title="Taskbar items">
    <Row title="Search"><Sel value={s.showSearch} onChange={(v) => u({ showSearch: v as any })} options={[["hidden", "Hide"], ["icon", "Search icon only"], ["box", "Search box"]]} /></Row>
    <Row title="Task view" desc="Show the Task View button"><Tog on={s.showTaskView} onChange={(v) => u({ showTaskView: v })} /></Row><Row title="Widgets" desc="Show the weather and widgets button"><Tog on={s.showWidgets} onChange={(v) => u({ showWidgets: v })} /></Row></Group>
    <Group title="Taskbar behaviours"><Row title="Taskbar alignment"><Sel value={s.taskbarAlign} onChange={(v) => u({ taskbarAlign: v as any })} options={[["center", "Center"], ["left", "Left"]]} /></Row>
      <Row title="Automatically hide the taskbar" desc="Move the pointer to the bottom edge to show it"><Tog on={s.taskbarAutoHide} onChange={(v) => u({ taskbarAutoHide: v })} /></Row></Group>
    <Group title="Pinned apps">{s.taskbarPinned.filter((a) => APPS[a]).map((a) => <Row key={a} icon={<AppIcon id={a} size={22} />} title={APPS[a].name}><button className="btn" onClick={() => u({ taskbarPinned: s.taskbarPinned.filter((x) => x !== a) })}>Unpin</button></Row>)}
      {appList().filter((a) => (a.system || s.installed.includes(a.id)) && !s.taskbarPinned.includes(a.id)).slice(0, 5).map((a) => <Row key={a.id} icon={<AppIcon id={a.id} size={22} />} title={a.name} desc="Not pinned"><button className="btn" onClick={() => u({ taskbarPinned: [...s.taskbarPinned, a.id] })}><Pin size={14} />Pin</button></Row>)}</Group></>);
};

/* ---------------------------- apps ---------------------------- */
const Installed: Page = () => {
  const s = useSettings(); const [q, setQ] = useState(""); const list = appList().filter((a) => (a.system || s.installed.includes(a.id)) && a.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name));
  const un = (id: string) => st().msg({ title: "Uninstall", icon: "question", message: `Uninstall ${APPS[id].name}? You can reinstall it from the Microsoft Store.`, buttons: [{ label: "Uninstall", primary: true, onClick: () => { s.update_({ installed: s.installed.filter((x) => x !== id), startPinned: s.startPinned.filter((x) => x !== id), taskbarPinned: s.taskbarPinned.filter((x) => x !== id) }); st().closeApp(id); st().notify({ appId: "store", title: "App uninstalled", body: `${APPS[id].name} was removed.` }); } }, { label: "Cancel" }] });
  return (<><div className="relative mb-4"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg2" /><input className="input !pl-9" placeholder="Search apps" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <Group title={`${list.length} apps`}>{list.map((a) => <Row key={a.id} icon={<AppIcon id={a.id} size={26} />} title={a.name} desc={`${a.publisher} · ${a.size}`}>{a.system ? <span className="text-xs text-fg3">System component</span> : <button className="btn" onClick={() => un(a.id)}><Trash2 size={14} />Uninstall</button>}</Row>)}</Group></>);
};
const Defaults: Page = () => {
  const s = useSettings(); const opts: Record<string, string[]> = { Browser: ["edge"], "Text files": ["notepad"], Photos: ["photos", "paint"], "Music player": ["none"], "PDF files": ["edge"] };
  return (<><Note>Default app choices are saved, but this simulation only includes one handler for most file types.</Note><Group title="Default apps">{Object.entries(s.defaults).map(([k, v]) => <Row key={k} title={k}><Sel value={v} onChange={(x) => s.update_({ defaults: { ...s.defaults, [k]: x } })} options={(opts[k] || [v]).map((o) => [o, o === "none" ? "None installed" : APPS[o]?.name || o] as [string, string])} /></Row>)}</Group></>);
};
const Startup: Page = () => {
  const s = useSettings();
  return (<><Note>Startup entries are simulated and do not launch real programs.</Note><Group title="Startup apps">{Object.entries(s.startup).map(([k, v]) => <Row key={k} title={k} desc={v ? "Low impact" : "Not impactful"}><Tog on={v} onChange={(x) => s.update_({ startup: { ...s.startup, [k]: x } })} /></Row>)}</Group></>);
};

/* --------------------------- accounts --------------------------- */
const Info: Page = () => {
  const s = useSettings(); const { update_: u } = s; const file = useRef<HTMLInputElement>(null);
  const pick = (f: File) => { const img = new Image(); const url = URL.createObjectURL(f); img.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 160; const x = c.getContext("2d")!; const m = Math.min(img.width, img.height); x.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 160, 160); u({ avatar: c.toDataURL("image/jpeg", 0.85) }); URL.revokeObjectURL(url); }; img.src = url; };
  return (<><div className="card p-4 mb-4 flex items-center gap-4"><Avatar avatar={s.avatar} size={72} /><div><div className="text-xl font-semibold">{s.userName}</div><div className="text-sm text-fg2">Local account · Administrator</div></div></div>
    <Group title="Adjust your photo"><Row title="Choose an avatar"><div className="flex gap-2 flex-wrap justify-end">{[0, 1, 2, 3, 4, 5].map((i) => <button key={i} aria-label={`Avatar ${i + 1}`} onClick={() => u({ avatar: `grad:${i}` })} className={`rounded-full p-0.5 border-2 ${s.avatar === `grad:${i}` ? "border-accent" : "border-transparent"}`}><Avatar avatar={`grad:${i}`} size={36} /></button>)}</div></Row>
      <Row title="Choose a file" desc="Your photo stays in this browser"><button className="btn" onClick={() => file.current?.click()}><ImgI size={14} />Browse files</button></Row></Group>
    <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pick(f); }} />
    <Group title="Account details"><Row title="Display name"><input className="input !w-56" value={s.userName} maxLength={20} onChange={(e) => u({ userName: e.target.value })} onBlur={() => !s.userName.trim() && u({ userName: "User" })} /></Row><Row title="Email"><input className="input !w-56" value={s.email} onChange={(e) => u({ email: e.target.value })} /></Row></Group></>);
};
const SignIn: Page = () => {
  const s = useSettings(); const [a, setA] = useState(""); const [b, setB] = useState(""); const [msg, setMsg] = useState("");
  return (<><Note>Demo only: the password is saved unencrypted in this browser's local storage. Don't reuse a real password.</Note>
    <Group title="Password"><Row title="Password" desc={s.password ? "A password is set for this account" : "No password set — the sign-in screen accepts an empty password"} stack>
      <div className="flex flex-wrap gap-2"><input type="password" className="input !w-52" placeholder="New password" value={a} onChange={(e) => setA(e.target.value)} /><input type="password" className="input !w-52" placeholder="Confirm password" value={b} onChange={(e) => setB(e.target.value)} />
        <button className="btn btn-accent" disabled={!a} onClick={() => { if (a !== b) return setMsg("Passwords don't match."); s.update_({ password: a }); setA(""); setB(""); setMsg("Password saved. You'll need it the next time you sign in."); }}>Save</button>
        {s.password && <button className="btn" onClick={() => { s.update_({ password: "" }); setMsg("Password removed."); }}>Remove</button>}</div>{msg && <div className="text-xs text-fg2 mt-2">{msg}</div>}</Row></Group>
    <Group><Row title="Lock now" desc="Return to the lock screen"><button className="btn" onClick={() => st().lock()}>Lock</button></Row></Group></>);
};

/* ----------------------- time & language ----------------------- */
const DateTime: Page = () => {
  const s = useSettings(); const { update_: u } = s; const now = useNow(1000); const tzs = [["local", "Local time (browser)"], ...CITIES.map(([n, z]) => [z, `${n} (${z})`] as [string, string])] as [string, string][];
  return (<><div className="card p-5 mb-4"><div className="text-4xl font-light">{fmtTime(now, s.hour24, true, s.timezone)}</div><div className="text-sm text-fg2 mt-1">{now.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: s.timezone === "local" ? undefined : s.timezone })}</div></div>
    <Group><Row title="Time zone"><Sel w={260} value={s.timezone} onChange={(v) => u({ timezone: v })} options={tzs} /></Row><Row title="Use 24-hour clock" desc="Applies to the taskbar, lock screen and apps"><Tog on={s.hour24} onChange={(v) => u({ hour24: v })} /></Row>
      <Row title="Short date format"><Sel value={s.dateFormat} onChange={(v) => u({ dateFormat: v })} options={["M/d/yyyy", "d/M/yyyy", "yyyy-MM-dd", "dd.MM.yyyy"]} /></Row></Group></>);
};
export const LANGS = ["English (United States)", "English (United Kingdom)", "Español (España)", "Français (France)", "Deutsch (Deutschland)", "Italiano (Italia)", "日本語 (日本)", "Português (Brasil)"];
const Lang: Page = () => {
  const s = useSettings();
  return (<><Note>The interface text stays in English in this simulation; the language selection updates the taskbar language indicator and is saved.</Note><Group><Row title="Windows display language"><Sel w={240} value={s.language} onChange={(v) => s.update_({ language: v })} options={LANGS} /></Row><Row title="Regional format" desc="Dates and times follow your browser locale"><span className="text-sm text-fg2">{navigator.language}</span></Row></Group></>);
};
const Typing: Page = () => { const s = useSettings(); return (<Group><Row title="Touch keyboard" desc="Simulated"><span className="text-sm text-fg2">Automatically on touch devices</span></Row><Row title="Show text suggestions while typing on the physical keyboard"><Tog on={s.typingSuggest} onChange={(v) => s.update_({ typingSuggest: v })} /></Row><Row title="Keyboard layout"><span className="text-sm text-fg2">English (US)</span></Row></Group>); };

/* ------------------------- accessibility ------------------------- */
const TextSize: Page = () => {
  const s = useSettings();
  return (<><Group title="Text size"><div className="card p-4"><div className="flex items-center gap-4"><span className="text-xs">Aa</span><div className="flex-1"><Slider min={100} max={150} step={5} value={s.textScale} onChange={(v) => s.update_({ textScale: v })} /></div><span className="text-xl">Aa</span><span className="text-sm w-12 text-right">{s.textScale}%</span></div>
    <div className="mt-3 p-3 rounded bg-solid border border-stroke">Sample text — the quick brown fox jumps over the lazy dog.</div></div></Group>
    <Group title="Visual effects"><Row title="Animation effects" desc="Show animations in Windows"><Tog on={!s.reduceMotion} onChange={(v) => s.update_({ reduceMotion: !v })} /></Row><Row title="Mouse pointer size" desc="Use a larger pointer"><Tog on={s.cursorBig} onChange={(v) => s.update_({ cursorBig: v })} /></Row></Group></>);
};
const Contrast: Page = () => { const s = useSettings(); return (<Group><Row title="Contrast themes" desc="Black background with bright cyan accents and high-contrast text"><Tog on={s.highContrast} onChange={(v) => s.update_({ highContrast: v })} /></Row></Group>); };
const Magnifier: Page = () => { const s = useSettings(); return (<><Note>Magnifier zooms the whole simulated screen around your pointer. Turn it off here or from Quick Settings › Accessibility.</Note><Group><Row title="Magnifier" desc="Zoom in on the screen"><Tog on={s.magnifier} onChange={(v) => s.update_({ magnifier: v })} /></Row><Row title="Zoom level"><Sel value={String(s.magZoom)} onChange={(v) => s.update_({ magZoom: Number(v) })} options={[["1.5", "150%"], ["2", "200%"], ["3", "300%"], ["4", "400%"]]} /></Row></Group></>); };
const Shortcuts: Page = () => {
  const rows: [string, string, string][] = [["File Explorer", "Win + E", "Alt + Shift + E"], ["Settings", "Win + I", "Alt + Shift + S"], ["Show desktop", "Win + D", "Alt + Shift + D"], ["Lock", "Win + L", "Alt + Shift + L"], ["Run dialog", "Win + R", "Alt + Shift + R"], ["Task View", "Win + Tab", "Alt + Shift + V"], ["Switch windows", "Alt + Tab", "Alt + Shift + W"], ["Close active window", "Alt + F4", "Alt + Shift + Q"], ["Task Manager", "Ctrl + Shift + Esc", "Alt + Shift + X"], ["Previous / next desktop", "Win + Ctrl + ← →", "Alt + Shift + ← →"], ["New virtual desktop", "Win + Ctrl + D", "Alt + Shift + N"], ["Search / Quick Settings", "Win + S / Win + A", "(click the taskbar)"], ["Maximize / restore window", "Win + ↑ / ↓", "Win + ↑ / ↓"], ["Rename / Delete selected item", "F2 / Delete", "F2 / Delete"]];
  return (<><Note>Browsers and your real operating system reserve Win-key combinations, Alt+Tab and Alt+F4, so the page often never receives them. Where the page does receive the original key, it is handled; otherwise use the Alt+Shift alternatives.</Note>
    <div className="card overflow-hidden"><div className="grid grid-cols-3 px-4 py-2 text-xs text-fg2 border-b border-stroke"><span>Action</span><span>Windows shortcut</span><span>Works in the browser</span></div>{rows.map(([a, b, c]) => <div key={a} className="grid grid-cols-3 px-4 py-2 text-[13px] border-b border-stroke last:border-0"><span>{a}</span><kbd className="text-fg2 font-mono text-xs">{b}</kbd><kbd className="font-mono text-xs">{c}</kbd></div>)}</div></>);
};

/* ----------------------------- privacy ----------------------------- */
const Perms: Page = () => {
  const s = useSettings(); const L: [string, string, string][] = [["location", "Location", "Let apps access your location"], ["camera", "Camera", "Let apps use your camera"], ["microphone", "Microphone", "Let apps use your microphone"], ["speech", "Speech", "Online speech recognition"], ["diagnostics", "Diagnostics & feedback", "Send optional diagnostic data"], ["ads", "Advertising ID", "Let apps show personalised ads"], ["activity", "Activity history", "Keep a history of what you do on this device"]];
  return (<><Note>Permission switches only simulate Windows privacy controls — the website never requests real camera, microphone or location access from them.</Note><Group>{L.map(([k, t, d]) => <Row key={k} title={t} desc={d}><Tog on={!!s.privacy[k]} onChange={(v) => s.update_({ privacy: { ...s.privacy, [k]: v } })} /></Row>)}</Group></>);
};
const Security: Page = () => {
  const s = useSettings(); const [scan, setScan] = useState(-1); const [last, setLast] = useState<number | null>(null);
  useEffect(() => { if (scan < 0) return; if (scan >= 100) { setLast(Date.now()); setScan(-1); st().notify({ appId: "settings", title: "Windows Security", body: "Quick scan finished. No threats found." }); return; } const t = setTimeout(() => setScan(scan + 5), 150); return () => clearTimeout(t); }, [scan]);
  const ok = (t: string, d: string) => <Row icon={<CheckCircle2 size={20} className="text-[#2ea84b]" />} title={t} desc={d} />;
  return (<><div className="card p-4 mb-4 flex items-center gap-4"><ShieldCheck size={40} className="text-[#2ea84b]" /><div><div className="text-lg font-semibold">You're protected</div><div className="text-sm text-fg2">Simulated Windows Security — no real scanning takes place.</div></div></div>
    <Group>{ok("Virus & threat protection", last ? `Last scan: ${timeAgo(last)} — no threats found` : "No current threats")}{ok("Account protection", s.password ? "Password protected" : "Set a password for extra protection")}{ok("Firewall & network protection", s.privacy.firewall === false ? "Firewall is off" : "Firewall is on")}{ok("Device security", "Standard hardware security (simulated)")}</Group>
    <Group title="Actions"><Row title="Quick scan" desc={scan >= 0 ? `Scanning… ${scan}%` : "Check folders on your device where threats are commonly found"}>{scan >= 0 ? <div className="w-40"><Bar pct={scan} /></div> : <button className="btn btn-accent" onClick={() => setScan(0)}>Quick scan</button>}</Row>
      <Row title="Microsoft Defender Firewall"><Tog on={s.privacy.firewall !== false} onChange={(v) => s.update_({ privacy: { ...s.privacy, firewall: v } })} /></Row><Row title="Real-time protection"><Tog on={s.privacy.realtime !== false} onChange={(v) => s.update_({ privacy: { ...s.privacy, realtime: v } })} /></Row></Group></>);
};

/* ------------------------------ update ------------------------------ */
const KB = "2025-02 Cumulative Update for Windows 11 Version 23H2 (KB5051987)";
export const UpdateP: Page = () => {
  const s = useSettings(); const u = s.update_; const [ph, setPh] = useState<"idle" | "checking" | "found" | "downloading" | "installing" | "restart" | "uptodate">("idle"); const [pct, setPct] = useState(0);
  const pending = !s.update.history.some((h) => h.name === KB);
  useEffect(() => {
    if (ph === "checking") { const t = setTimeout(() => { u({ update: { ...s.update, last: Date.now() } }); setPh(pending ? "found" : "uptodate"); }, 2200); return () => clearTimeout(t); }
    if (ph === "downloading" || ph === "installing") { const t = setInterval(() => setPct((p) => { const n = p + 4; if (n >= 100) { clearInterval(t); if (ph === "downloading") { setPh("installing"); return 0; } setPh("restart"); u({ update: { ...useSettings.getState().update, history: [{ name: KB, status: "Successfully installed", at: Date.now() }, ...useSettings.getState().update.history] } }); st().notify({ appId: "settings", title: "Windows Update", body: "Updates were installed. Restart to finish (simulated)." }); return 100; } return n; }), 160); return () => clearInterval(t); }
  }, [ph]); // eslint-disable-line
  return (<>
    <div className="card p-5 mb-4 flex items-center gap-4"><div className="flex-1"><div className="text-xl font-semibold">{ph === "uptodate" || (!pending && ph === "idle") ? "You're up to date" : ph === "found" ? "Updates available" : ph === "restart" ? "Restart required" : ph === "checking" ? "Checking for updates…" : ph === "idle" ? (s.update.last ? "Updates available" : "Check for updates") : "Installing updates…"}</div>
      <div className="text-sm text-fg2 mt-1">{s.update.last ? `Last checked: ${new Date(s.update.last).toLocaleString()}` : "Updates are simulated — nothing is downloaded."}</div></div>
      {ph === "restart" ? <button className="btn btn-accent" onClick={() => st().power("restart")}>Restart now</button> : ph === "found" ? <button className="btn btn-accent" onClick={() => { setPct(0); setPh("downloading"); }}>Download & install</button> : ph === "checking" ? <div className="spinner spinner-dark" /> : (ph === "downloading" || ph === "installing") ? null : <button className="btn btn-accent" disabled={s.update.paused} onClick={() => setPh("checking")}>Check for updates</button>}</div>
    {(ph === "found" || ph === "downloading" || ph === "installing" || ph === "restart") && <Group title="Available updates"><Row title={KB} desc={ph === "downloading" ? `Downloading — ${pct}%` : ph === "installing" ? `Installing — ${pct}%` : ph === "restart" ? "Pending restart" : "Ready to download"}>{(ph === "downloading" || ph === "installing") && <div className="w-40"><Bar pct={pct} /></div>}{ph === "restart" && <CheckCircle2 className="text-[#2ea84b]" size={18} />}</Row></Group>}
    <Group title="More options"><Row title="Pause updates" desc={s.update.paused ? "Updates are paused for 7 days" : "Pause updates for 1 week"}><Tog on={s.update.paused} onChange={(v) => u({ update: { ...s.update, paused: v } })} /></Row>
      <Row title="Update history" desc={`${s.update.history.length} updates installed`} chev onClick={() => st().openSettings("update/history")} /></Group></>);
};
const History: Page = () => { const s = useSettings(); return (<Group title="Quality updates">{s.update.history.map((h, i) => <Row key={i} title={h.name} desc={`${h.status} · ${new Date(h.at).toLocaleDateString()}`} icon={<CheckCircle2 size={18} className="text-[#2ea84b]" />} />)}</Group>); };

export const P2: Record<string, Page> = {
  "personalization/background": Background, "personalization/colors": Colors, "personalization/themes": Themes, "personalization/lockscreen": LockP, "personalization/start": StartP, "personalization/taskbar": TaskbarP,
  "apps/installed": Installed, "apps/defaults": Defaults, "apps/startup": Startup, "accounts/info": Info, "accounts/signin": SignIn,
  "time/datetime": DateTime, "time/language": Lang, "time/keyboard": Typing, "access/text": TextSize, "access/contrast": Contrast, "access/magnifier": Magnifier, "access/shortcuts": Shortcuts,
  "privacy/permissions": Perms, "privacy/security": Security, update: UpdateP, "update/history": History,
};
export { Toggle };
