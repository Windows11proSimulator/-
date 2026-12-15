import { useEffect, useState } from "react";
import { Bluetooth, Check, Copy, Keyboard as KbI, Loader2, Mouse, Plus, Printer, Star, Trash2, Wifi, Lock, Speaker } from "lucide-react";
import type { ReactNode } from "react";
import { useSettings } from "../../os/settings";
import { useOS } from "../../os/store";
import { useFS, fmtSize, totalBytes, kids } from "../../os/fs";
import { folderStats } from "../../os/actions";
import { Slider, Spinner } from "../../os/ui";
import { beep } from "../../os/sound";
import { useBattery } from "../../os/hooks";
import { Group, Row, Sel, Tog, Bar, Note } from "./ui";

const st = () => useOS.getState();
type Page = () => ReactNode;

const Display: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<>
    <Group title="Brightness & colour">
      <Row title="Brightness" desc="Adjust the brightness of the simulated built-in display (dims the whole screen)"><div className="w-56"><Slider value={s.brightness} min={10} onChange={(v) => u({ brightness: v })} /></div></Row>
      <Row title="Night light" desc="Use warmer colours to help block blue light"><Tog on={s.nightLight} onChange={(v) => u({ nightLight: v })} /></Row></Group>
    <Group title="Scale & layout">
      <Row title="Scale" desc="Change the size of text, apps and other items"><Sel value={String(s.textScale)} onChange={(v) => u({ textScale: Number(v) })} options={[["100", "100% (Recommended)"], ["110", "110%"], ["125", "125%"], ["150", "150%"]]} /></Row>
      <Row title="Display resolution" desc="Your browser viewport (changes when you resize the window)"><span className="text-sm text-fg2">{window.innerWidth} × {window.innerHeight}</span></Row>
      <Row title="Display orientation"><span className="text-sm text-fg2">{window.innerWidth >= window.innerHeight ? "Landscape" : "Portrait"}</span></Row>
      <Row title="Identify displays" desc="Show a notification on each display"><button className="btn" onClick={() => st().notify({ appId: "settings", title: "Display 1", body: "This is your only (simulated) display." })}>Identify</button></Row></Group>
  </>);
};

const Sound: Page = () => {
  const s = useSettings(); const { update_: u } = s; const [mix, setMix] = useState<Record<string, number>>({ "System sounds": 80, "Microsoft Edge": 100, Clock: 70 });
  return (<>
    <Group title="Output">
      <Row icon={<Speaker size={18} />} title="Choose where to play sound" desc="Selected device"><Sel value={s.audioOut} onChange={(v) => u({ audioOut: v })} options={["Speakers (Realtek Audio)", "Headphones (Bluetooth)", "HDMI Output (Display)"].filter((o) => !o.includes("Bluetooth") || s.bluetooth)} w={230} /></Row>
      <Row title="Master volume"><div className="w-56 flex items-center gap-3"><span className="text-xs w-8 text-right">{s.muted ? 0 : s.volume}</span><div className="flex-1" onPointerUp={() => beep("click")}><Slider value={s.muted ? 0 : s.volume} onChange={(v) => u({ volume: v, muted: false })} /></div></div></Row>
      <Row title="Mute"><Tog on={s.muted} onChange={(v) => u({ muted: v })} /></Row>
      <Row title="Test your sound" desc="Plays a short chime at the current volume"><button className="btn" onClick={() => beep("notify")}>Test</button></Row></Group>
    <Group title="Volume mixer">{Object.entries(mix).map(([k, v]) => <Row key={k} title={k}><div className="w-56"><Slider value={v} onChange={(x) => setMix({ ...mix, [k]: x })} /></div></Row>)}</Group>
    <Group title="Input"><Row title="Choose a device for speaking or recording" desc="Simulated — no real microphone access is requested"><Sel value="Microphone Array (Simulated)" onChange={() => {}} options={["Microphone Array (Simulated)"]} w={230} /></Row></Group>
  </>);
};

const NotifP: Page = () => {
  const s = useSettings(); const { update_: u } = s; const apps = ["explorer", "calendar", "clock", "store", "settings", "notepad", "paint"];
  return (<>
    <Group>
      <Row title="Notifications" desc="Get notifications from apps and other senders"><Tog on={s.notifications} onChange={(v) => u({ notifications: v })} /></Row>
      <Row title="Do not disturb" desc="Notifications go straight to the notification centre"><Tog on={s.dnd} onChange={(v) => u({ dnd: v })} /></Row>
      <Row title="Allow notification sounds"><Tog on={s.notifSounds} onChange={(v) => u({ notifSounds: v })} /></Row>
      <Row title="Send a test notification"><button className="btn" onClick={() => st().notify({ appId: "settings", title: "Test notification", body: "This is what a notification looks like." })}>Send</button></Row></Group>
    <Group title="Notifications from apps and other senders">{apps.map((a) => <Row key={a} title={a[0].toUpperCase() + a.slice(1)}><Tog on={s.notifApps[a] !== false} onChange={(v) => u({ notifApps: { ...s.notifApps, [a]: v } })} /></Row>)}</Group>
  </>);
};

const Power: Page = () => {
  const s = useSettings(); const { update_: u } = s; const { level, charging } = useBattery();
  return (<>
    <Group title="Battery"><Row title={`${Math.round(level * 100)}%`} desc={charging ? "Plugged in, charging" : "On battery (value from your browser if available, otherwise simulated)"}><div className="w-48"><Bar pct={level * 100} color={level < 0.2 ? "#d13438" : "#2ea84b"} /></div></Row>
      <Row title="Battery saver" desc="Extends battery life by dimming the screen a little"><Tog on={s.batterySaver} onChange={(v) => u({ batterySaver: v })} /></Row></Group>
    <Group title="Power">
      <Row title="Power mode"><Sel value={s.powerMode} onChange={(v) => u({ powerMode: v })} options={["Best power efficiency", "Balanced", "Best performance"]} /></Row>
      <Row title="Screen turns off after" desc="Simulated setting"><Sel value={String(s.screenOff)} onChange={(v) => u({ screenOff: Number(v) })} options={[["5", "5 minutes"], ["10", "10 minutes"], ["30", "30 minutes"], ["0", "Never"]]} /></Row>
      <Row title="Sleep after" desc="Simulated setting"><Sel value={String(s.sleepAfter)} onChange={(v) => u({ sleepAfter: Number(v) })} options={[["15", "15 minutes"], ["30", "30 minutes"], ["60", "1 hour"], ["0", "Never"]]} /></Row>
      <Row title="Show startup animation" desc="Play the boot animation when the simulated PC starts"><Tog on={s.bootAnim} onChange={(v) => u({ bootAnim: v })} /></Row></Group>
    <Group title="Power actions"><Row title="Sleep, restart or shut down"><div className="flex gap-2"><button className="btn" onClick={() => st().power("sleep")}>Sleep</button><button className="btn" onClick={() => st().power("restart")}>Restart</button><button className="btn" onClick={() => st().power("shutdown")}>Shut down</button></div></Row></Group>
  </>);
};

const Storage: Page = () => {
  const nodes = useFS((f) => f.nodes); const total = 237 * 1073741824; const sys = 41.2 * 1073741824; const apps = 24.6 * 1073741824; const tmp = 3.1 * 1073741824; const mine = totalBytes(nodes);
  const bin = kids(nodes, "recycle").reduce((a, n) => a + (n.type === "folder" ? folderStats(nodes, n.id).size : n.size), 0);
  const used = sys + apps + tmp + mine; const folderSize = (id: string) => folderStats(nodes, id).size;
  const cats: [string, number, string][] = [["System & reserved", sys, "#7a8794"], ["Apps & features", apps, "#0f7cd8"], ["Temporary files", tmp, "#e8a317"], ["Your files (simulated filesystem)", mine, "#2ea84b"]];
  return (<>
    <Group title="Local Disk (C:)"><div className="card p-4"><div className="flex justify-between text-sm mb-2"><span>{fmtSize(used)} used</span><span className="text-fg2">{fmtSize(total - used)} free of {fmtSize(total)}</span></div>
      <div className="flex h-3 rounded-full overflow-hidden bg-[color-mix(in_srgb,var(--text)_12%,transparent)]">{cats.map(([n, v, c]) => <div key={n} title={n} style={{ width: `${(v / total) * 100}%`, background: c }} />)}</div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-xs text-fg2">{cats.map(([n, v, c]) => <span key={n} className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: c }} />{n}: {fmtSize(v)}</span>)}</div></div></Group>
    <Group title="Your files">{["documents", "pictures", "desktop", "downloads", "music", "videos"].map((i) => <Row key={i} title={nodes[i]?.name}><span className="text-sm text-fg2">{fmtSize(folderSize(i))}</span><button className="btn" onClick={() => st().launch("explorer", { loc: i })}>Open</button></Row>)}</Group>
    <Group title="Cleanup"><Row title="Recycle Bin" desc={`${kids(nodes, "recycle").length} items · ${fmtSize(bin)}`}><button className="btn" disabled={!kids(nodes, "recycle").length} onClick={() => { useFS.getState().emptyTrash(); st().notify({ appId: "settings", title: "Storage", body: "Recycle Bin emptied." }); }}>Empty</button></Row>
      <Row title="Reset simulated filesystem" desc="Deletes everything you created and restores the default folders and sample files"><button className="btn" onClick={() => st().msg({ title: "Reset filesystem", icon: "warn", message: "This will permanently delete all files and folders you created in this simulation. Continue?", buttons: [{ label: "Reset", primary: true, onClick: () => void useFS.getState().resetAll() }, { label: "Cancel" }] })}>Reset…</button></Row></Group>
  </>);
};

const Multitask: Page = () => {
  const s = useSettings(); const { update_: u } = s; const os = useOS(); 
  return (<>
    <Group title="Snap windows"><Row title="Snap windows" desc="Drag windows to screen edges/corners to snap them into place"><Tog on={s.snapAssist} onChange={(v) => u({ snapAssist: v })} /></Row>
      <Row title="Show snap layouts when I hover over a window's maximize button" desc="Hover the maximize button to arrange windows into layouts"><Tog on={s.snapLayouts} onChange={(v) => u({ snapLayouts: v })} /></Row></Group>
    <Group title="Desktops"><Row title="Alt + Tab" desc="Show tabs from apps when snapping or pressing Alt + Tab"><Sel value={s.altTabTabs} onChange={(v) => u({ altTabTabs: v })} options={[["20", "Open windows and 20 most recent tabs"], ["5", "Open windows and 5 most recent tabs"], ["0", "Open windows only"]]} w={260} /></Row>
      {os.desktops.map((d) => <Row key={d.id} title={d.name} desc={d.id === os.currentDesktop ? "Current desktop" : `${Object.values(os.windows).filter((w) => w.desktop === d.id).length} windows`}>
        <button className="btn" onClick={() => os.switchDesktop(d.id)}>Switch</button>
        <button className="btn" onClick={() => { const n = prompt("Rename desktop", d.name); if (n) os.renameDesktop(d.id, n); }}>Rename</button>
        <button className="btn" disabled={os.desktops.length < 2} onClick={() => os.removeDesktop(d.id)}>Remove</button></Row>)}
      <Row title="Add a virtual desktop"><button className="btn" onClick={() => os.addDesktop()}><Plus size={14} />New desktop</button></Row></Group>
  </>);
};

const About: Page = () => {
  const s = useSettings(); const [name, setName] = useState(s.pcName); const nav = navigator as any; const copy = () => { navigator.clipboard?.writeText(`Device name: ${s.pcName}\nEdition: Windows 11 Pro (simulation)\nVersion: 23H2\nOS build: 22631.4602`).catch(() => {}); st().notify({ appId: "settings", title: "Copied", body: "Device specifications copied to the clipboard." }); };
  const specs: [string, string][] = [["Device name", s.pcName], ["Processor", `Virtual CPU (${nav.hardwareConcurrency || 4} logical processors, simulated)`], ["Installed RAM", `${nav.deviceMemory || 8}.0 GB (browser-reported)`], ["Device ID", "7F3A2C19-0B54-4E8D-A1C6-5D9E2B7F3A10"], ["System type", "64-bit operating system, x64-based processor"], ["Pen and touch", ("ontouchstart" in window ? "Touch support" : "No pen or touch input is available for this display")]];
  const win: [string, string][] = [["Edition", "Windows 11 Pro (web simulation)"], ["Version", "23H2"], ["Installed on", new Date(Date.now() - 90 * 864e5).toLocaleDateString()], ["OS build", "22631.4602"], ["Experience", "Windows Feature Experience Pack 1000.22700.1067.0"]];
  return (<>
    <Note>This is a browser-based simulation of Windows 11. Specifications are simulated, except the logical processor count and memory, which your browser may report.</Note>
    <div className="card p-4 flex items-center gap-4 mb-4"><div className="text-2xl font-semibold">{s.pcName}</div><div className="text-sm text-fg2">Virtual Web PC</div><button className="btn ml-auto" onClick={() => document.getElementById("pcname")?.focus()}>Rename</button></div>
    <Group title="Device specifications"><Row title="Rename this PC" desc="Letters, numbers and hyphens (max 15)"><input id="pcname" className="input !w-48" value={name} maxLength={15} onChange={(e) => setName(e.target.value.replace(/[^A-Za-z0-9-]/g, ""))} /><button className="btn btn-accent" disabled={!name || name === s.pcName} onClick={() => { s.update_({ pcName: name }); st().notify({ appId: "settings", title: "PC renamed", body: `Your PC is now called ${name}.` }); }}>Rename</button></Row>
      {specs.map(([k, v]) => <Row key={k} title={k}><span className="text-sm text-fg2 text-right break-all max-w-[360px]">{v}</span></Row>)}<Row title=" "><button className="btn" onClick={copy}><Copy size={14} />Copy</button></Row></Group>
    <Group title="Windows specifications">{win.map(([k, v]) => <Row key={k} title={k}><span className="text-sm text-fg2">{v}</span></Row>)}</Group>
    <Group title="Your browser"><Row title="User agent"><span className="text-xs text-fg2 break-all max-w-[420px] selectable">{navigator.userAgent}</span></Row></Group>
  </>);
};

/* ------------------------- devices ------------------------- */
const Scan = ({ pool, onAdd, label }: { pool: string[]; onAdd: (n: string) => void; label: string }) => {
  const [scan, setScan] = useState(false); const [found, setFound] = useState<string[]>([]);
  useEffect(() => { if (!scan) return; const t = setTimeout(() => { setScan(false); setFound(pool); }, 2000); return () => clearTimeout(t); }, [scan]); // eslint-disable-line
  return (<Group title={label}><Row title="Add device" desc="Search for nearby devices (simulated)"><button className="btn btn-accent" disabled={scan} onClick={() => { setFound([]); setScan(true); }}>{scan ? <><Loader2 size={14} className="animate-spin" />Scanning…</> : <><Plus size={14} />Add</>}</button></Row>
    {found.map((f) => <Row key={f} title={f} desc="Ready to pair"><button className="btn" onClick={() => { onAdd(f); setFound(found.filter((x) => x !== f)); }}>Pair</button></Row>)}</Group>);
};
const Bt: Page = () => {
  const s = useSettings(); const { update_: u } = s; const pool = ["Surface Pen", "JBL Flip 6", "Xbox Wireless Controller", "Galaxy Buds2"].filter((x) => !(x in s.paired));
  return (<>
    <Group><Row icon={<Bluetooth size={18} />} title="Bluetooth" desc={s.bluetooth ? `Discoverable as "${s.pcName}"` : "Off"}><Tog on={s.bluetooth} onChange={(v) => u({ bluetooth: v, airplane: false })} /></Row></Group>
    <Group title="Your devices">{Object.entries(s.paired).length === 0 && <Row title="No devices paired" />}{Object.entries(s.paired).map(([n, c]) => <Row key={n} title={n} desc={!s.bluetooth ? "Bluetooth is off" : c ? "Connected" : "Paired"}>
      <button className="btn" disabled={!s.bluetooth} onClick={() => { u({ paired: { ...s.paired, [n]: !c } }); st().notify({ appId: "settings", title: c ? "Device disconnected" : "Device connected", body: n }); }}>{c ? "Disconnect" : "Connect"}</button>
      <button className="btn" aria-label={`Remove ${n}`} onClick={() => { const p = { ...s.paired }; delete p[n]; u({ paired: p }); }}><Trash2 size={14} /></button></Row>)}</Group>
    {s.bluetooth && <Scan pool={pool} label="Add a device" onAdd={(n) => { u({ paired: { ...s.paired, [n]: true } }); st().notify({ appId: "settings", title: "Device paired", body: `${n} was paired and connected (simulated).` }); }} />}
  </>);
};
const MouseP: Page = () => {
  const s = useSettings(); const { update_: u } = s; const [log, setLog] = useState("Click or right-click in this box to test your buttons");
  return (<><Group>
    <Row icon={<Mouse size={18} />} title="Primary mouse button" desc="Simulated: swaps the meaning of left/right in the test box"><Sel value={s.swapButtons ? "right" : "left"} onChange={(v) => u({ swapButtons: v === "right" })} options={[["left", "Left"], ["right", "Right"]]} /></Row>
    <Row title="Cursor speed"><div className="w-56"><Slider value={s.mouseSpeed} min={1} max={20} onChange={(v) => u({ mouseSpeed: v })} /></div></Row>
    <Row title="Roll the mouse wheel to scroll"><Sel value={String(s.scrollLines)} onChange={(v) => u({ scrollLines: Number(v) })} options={[["1", "1 line"], ["3", "3 lines"], ["5", "5 lines"], ["10", "10 lines"]]} /></Row>
    <Row title="Larger pointer" desc="Use a bigger mouse cursor over the desktop"><Tog on={s.cursorBig} onChange={(v) => u({ cursorBig: v })} /></Row></Group>
    <Group title="Test area"><div className="card h-28 flex items-center justify-center text-sm text-fg2 selectable" onMouseDown={(e) => { const left = e.button === 0; const prim = s.swapButtons ? !left : left; setLog(`${e.button === 2 ? "Right" : e.button === 1 ? "Middle" : "Left"} button pressed → treated as ${e.button === 1 ? "middle" : prim ? "primary" : "secondary"} click`); }} onContextMenu={(e) => e.preventDefault()}>{log}</div></Group></>);
};
const KeyP: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<><Group><Row icon={<KbI size={18} />} title="Keyboard layout" desc="Only one layout is available in the simulation"><span className="text-sm text-fg2">English (US) QWERTY</span></Row>
    <Row title="Character repeat rate"><div className="w-56"><Slider value={s.keyRepeat} onChange={(v) => u({ keyRepeat: v })} /></div></Row>
    <Row title="Show text suggestions while typing"><Tog on={s.typingSuggest} onChange={(v) => u({ typingSuggest: v })} /></Row>
    <Row title="Sticky Keys" desc="Press shortcut keys one at a time (simulated)"><Tog on={s.stickyKeys} onChange={(v) => u({ stickyKeys: v })} /></Row></Group>
    <Group title="Try it"><input className="input" placeholder="Type here to test your keyboard…" spellCheck={s.typingSuggest} /></Group></>);
};
const Printers: Page = () => {
  const s = useSettings(); const { update_: u } = s; const [def, setDef] = useState(s.printers[0]); const pool = ["HP LaserJet Pro M404", "Canon PIXMA TS3300", "Brother HL-L2350DW"].filter((p) => !s.printers.includes(p));
  return (<><Group title="Printers & scanners">{s.printers.map((p) => <Row key={p} icon={<Printer size={18} />} title={<span className="flex items-center gap-2">{p}{def === p && <Star size={12} className="text-[#e8a317]" fill="#e8a317" />}</span>} desc={def === p ? "Default" : "Ready"}>
    <button className="btn" onClick={() => st().notify({ appId: "settings", title: "Test page sent", body: `A test page was sent to ${p} (simulated — nothing is printed).` })}>Print test page</button>
    <button className="btn" onClick={() => setDef(p)} disabled={def === p}>Set default</button><button className="btn" aria-label="Remove" onClick={() => u({ printers: s.printers.filter((x) => x !== p) })}><Trash2 size={14} /></button></Row>)}</Group>
    <Scan pool={pool} label="Add a printer or scanner" onAdd={(n) => u({ printers: [...s.printers, n] })} /></>);
};

/* ------------------------- network ------------------------- */
const NETS = [{ n: "Home-WiFi-5G", sec: true, str: 4 }, { n: "CoffeeShop_Guest", sec: false, str: 3 }, { n: "Office-Net", sec: true, str: 3 }, { n: "Neighbor_2.4G", sec: true, str: 2 }, { n: "Airport Free WiFi", sec: false, str: 1 }];
const WifiP: Page = () => {
  const s = useSettings(); const { update_: u } = s; const [saved, setSaved] = useState<string[]>(["Home-WiFi-5G"]); const [busy, setBusy] = useState(""); const [ask, setAsk] = useState(""); const [pw, setPw] = useState("");
  const connect = (n: string) => { setBusy(n); setAsk(""); setTimeout(() => { setBusy(""); u({ wifiNetwork: n, wifi: true, airplane: false }); setSaved((x) => [...new Set([...x, n])]); st().notify({ appId: "settings", title: "Connected", body: `You're now connected to ${n}.` }); }, 1500); };
  return (<>
    <Group><Row icon={<Wifi size={18} />} title="Wi-Fi" desc={s.airplane ? "Airplane mode is on" : s.wifi ? `Connected to ${s.wifiNetwork}` : "Off"}><Tog on={s.wifi && !s.airplane} onChange={(v) => u({ wifi: v, airplane: false })} /></Row></Group>
    {s.wifi && !s.airplane && <Group title="Available networks">{NETS.map((x) => { const cur = s.wifiNetwork === x.n; return (<div key={x.n}><Row icon={<Wifi size={16} style={{ opacity: 0.3 + x.str * 0.175 }} />} title={<span className="flex items-center gap-2">{x.n}{x.sec && <Lock size={12} className="text-fg2" />}</span>} desc={cur ? "Connected, secured" : busy === x.n ? "Connecting…" : x.sec ? "Secured" : "Open"}>
      {busy === x.n ? <Spinner size={18} /> : cur ? <button className="btn" onClick={() => u({ wifiNetwork: "" })}>Disconnect</button> : <button className="btn" onClick={() => (x.sec && !saved.includes(x.n) ? (setAsk(x.n), setPw("")) : connect(x.n))}>Connect</button>}</Row>
      {ask === x.n && <div className="card p-3 mt-[3px] flex items-center gap-2"><input autoFocus type="password" className="input" placeholder="Enter the network security key (8+ characters)" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && pw.length >= 8 && connect(x.n)} /><button className="btn btn-accent" disabled={pw.length < 8} onClick={() => connect(x.n)}>Next</button><button className="btn" onClick={() => setAsk("")}>Cancel</button></div>}</div>); })}</Group>}
    <Note>Wi-Fi networks are simulated. Your actual network connection is managed by your real device.</Note>
  </>);
};
const Eth: Page = () => {
  const s = useSettings(); const { update_: u } = s;
  return (<Group><Row title="Ethernet" desc={s.ethernetOn ? "Connected · Unidentified network" : "Not connected"}><Tog on={s.ethernetOn} onChange={(v) => u({ ethernetOn: v })} /></Row>
    <Row title="IP assignment" desc="Automatic (DHCP) or manual"><Sel value={s.staticIp ? "manual" : "auto"} onChange={(v) => u({ staticIp: v === "manual" })} options={[["auto", "Automatic (DHCP)"], ["manual", "Manual"]]} /></Row>
    <Row title="IPv4 address"><span className="text-sm text-fg2">{s.ethernetOn ? (s.staticIp ? "192.168.1.100 (static)" : "192.168.1.42") : "—"}</span></Row><Row title="Metered connection" desc="Some apps might work differently to reduce data usage"><Tog on={s.metered} onChange={(v) => u({ metered: v })} /></Row></Group>);
};
const NetProps: Page = () => {
  const s = useSettings(); const rows: [string, string][] = [["SSID", s.wifiNetwork || "Not connected"], ["Protocol", "Wi-Fi 6 (802.11ax)"], ["Security type", "WPA2-Personal"], ["Network band", "5 GHz"], ["Network channel", "44"], ["IPv4 address", "192.168.1.42"], ["IPv4 DNS servers", "1.1.1.1 (Unencrypted), 8.8.8.8"], ["Manufacturer", "Simulated Wireless Adapter"], ["Physical address (MAC)", "A4-C3-F0-12-9B-7E"]];
  return (<><Note>Values on this page are simulated.</Note><Group>{rows.map(([k, v]) => <Row key={k} title={k}><span className="text-sm text-fg2 selectable">{v}</span></Row>)}</Group></>);
};
const Data: Page = () => {
  const [base, setBase] = useState(0); const apps: [string, number][] = [["Microsoft Edge", 3.4], ["Microsoft Store", 1.2], ["Windows Update", 0.9], ["Weather widget", 0.3], ["Other", 0.6]]; const sum = apps.reduce((a, b) => a + b[1], 0) - base;
  return (<><Group title="Last 30 days (simulated)"><Row title="Data usage" desc="Wi-Fi"><span className="text-xl font-semibold">{Math.max(0, sum).toFixed(1)} GB</span><button className="btn" onClick={() => setBase(sum + base)}>Reset usage stats</button></Row></Group>
    <Group title="Usage by app">{apps.map(([n, v]) => <Row key={n} title={n}><div className="w-48"><Bar pct={base ? 0 : (v / 4) * 100} /></div><span className="text-xs text-fg2 w-14 text-right">{base ? "0.0" : v.toFixed(1)} GB</span></Row>)}</Group></>);
};

export const P1: Record<string, Page> = {
  "system/display": Display, "system/sound": Sound, "system/notifications": NotifP, "system/power": Power, "system/storage": Storage, "system/multitasking": Multitask, "system/about": About,
  "devices/bluetooth": Bt, "devices/mouse": MouseP, "devices/keyboard": KeyP, "devices/printers": Printers,
  "network/wifi": WifiP, "network/ethernet": Eth, "network/properties": NetProps, "network/data": Data,
};
export { Check };
