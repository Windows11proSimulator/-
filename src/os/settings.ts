import { create } from "zustand";
import { persist } from "zustand/middleware";
import { uid } from "./fs";

export interface SettingsState {
  theme: "light" | "dark"; accent: string; transparency: boolean; wallpaper: string; lockWallpaper: string;
  taskbarAlign: "center" | "left"; taskbarAutoHide: boolean; showSearch: "box" | "icon" | "hidden"; showTaskView: boolean; showWidgets: boolean; taskbarBadges: boolean;
  taskbarPinned: string[]; startPinned: string[]; installed: string[];
  iconSize: "small" | "medium" | "large"; showDesktopIcons: boolean; autoArrange: boolean; sortBy: "name" | "size" | "type" | "date" | null;
  userName: string; avatar: string; password: string; email: string; pcName: string;
  volume: number; muted: boolean; brightness: number; wifi: boolean; bluetooth: boolean; airplane: boolean; batterySaver: boolean; nightLight: boolean; dnd: boolean;
  audioOut: string; wifiNetwork: string; qsTiles: string[];
  textScale: number; highContrast: boolean; magnifier: boolean; magZoom: number; reduceMotion: boolean; stickyKeys: boolean; cursorBig: boolean;
  bootAnim: boolean; visited: boolean; tipShown: boolean;
  hour24: boolean; language: string; timezone: string; dateFormat: string;
  startup: Record<string, boolean>; defaults: Record<string, string>;
  notifications: boolean; notifSounds: boolean; notifApps: Record<string, boolean>;
  privacy: Record<string, boolean>;
  mouseSpeed: number; scrollLines: number; swapButtons: boolean; keyRepeat: number; typingSuggest: boolean;
  screenOff: number; sleepAfter: number; powerMode: string;
  snapLayouts: boolean; snapAssist: boolean; altTabTabs: string;
  paired: Record<string, boolean>; printers: string[]; metered: boolean; ethernetOn: boolean; staticIp: boolean;
  update: { last: number; paused: boolean; history: { name: string; status: string; at: number }[] };
  update_: (p: Partial<SettingsState>) => void;
  reset: () => void;
}

export const ACCENTS = ["#0067c0", "#0078d4", "#005a9e", "#744da9", "#881798", "#c239b3", "#e3008c", "#e81123", "#d13438", "#ca5010", "#ff8c00", "#f7630c", "#c19c00", "#498205", "#107c10", "#038387", "#00b294", "#767676", "#4c4a48", "#515c6b"];

const defaults = (): Omit<SettingsState, "update_" | "reset"> => ({
  theme: "light", accent: "#0067c0", transparency: true, wallpaper: "bloom-light", lockWallpaper: "bloom-dark",
  taskbarAlign: "center", taskbarAutoHide: false, showSearch: "box", showTaskView: true, showWidgets: true, taskbarBadges: true,
  taskbarPinned: ["explorer", "edge", "store", "settings"],
  startPinned: ["edge", "explorer", "store", "settings", "notepad", "calc", "paint", "photos", "clock", "calendar", "terminal", "taskmgr"],
  installed: ["notepad", "calc", "paint", "photos", "clock", "calendar", "terminal"],
  iconSize: "medium", showDesktopIcons: true, autoArrange: false, sortBy: null,
  userName: "User", avatar: "grad:0", password: "", email: "user@win11-sim.local", pcName: "DESKTOP-WEB11",
  volume: 60, muted: false, brightness: 100, wifi: true, bluetooth: true, airplane: false, batterySaver: false, nightLight: false, dnd: false,
  audioOut: "Speakers (Realtek Audio)", wifiNetwork: "Home-WiFi-5G", qsTiles: ["wifi", "bluetooth", "airplane", "saver", "access", "night"],
  textScale: 100, highContrast: false, magnifier: false, magZoom: 2, reduceMotion: false, stickyKeys: false, cursorBig: false,
  bootAnim: true, visited: false, tipShown: false,
  hour24: false, language: "English (United States)", timezone: "local", dateFormat: "M/d/yyyy",
  startup: { OneDrive: true, "Microsoft Teams": false, "Spotify": false, "Security Health": true },
  defaults: { Browser: "edge", "Text files": "notepad", Photos: "photos", "Music player": "none", "PDF files": "edge" },
  notifications: true, notifSounds: true, notifApps: {},
  privacy: { location: false, camera: true, microphone: true, diagnostics: false, ads: false, activity: true, speech: false },
  mouseSpeed: 10, scrollLines: 3, swapButtons: false, keyRepeat: 50, typingSuggest: true,
  screenOff: 10, sleepAfter: 30, powerMode: "Balanced",
  snapLayouts: true, snapAssist: true, altTabTabs: "20",
  paired: { "Logitech MX Keys": true, "Pixel Buds Pro": false }, printers: ["Microsoft Print to PDF", "OneNote (Desktop)"], metered: false, ethernetOn: true, staticIp: false,
  update: { last: 0, paused: false, history: [
    { name: "2025-01 Cumulative Update for Windows 11 Version 23H2 (KB5050021)", status: "Successfully installed", at: Date.now() - 20 * 864e5 },
    { name: "Windows Security platform update (KB5007651)", status: "Successfully installed", at: Date.now() - 34 * 864e5 },
    { name: "Microsoft .NET Framework 4.8.1 Update", status: "Successfully installed", at: Date.now() - 51 * 864e5 },
  ] },
});

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({ ...defaults(), update_: (p) => set(p), reset: () => set(defaults()) }),
    { name: "win11sim-settings-v1", partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== "function")) as any }
  )
);

/* ----------------------- user data (apps) ----------------------- */
export interface CalEvent { id: string; title: string; date: string; start: string; end: string; color: string; notes: string }
export interface Todo { id: string; text: string; done: boolean }
export interface Alarm { id: string; time: string; label: string; days: number[]; on: boolean }
export interface Sticky { id: string; text: string; color: string }
export interface DataState {
  events: CalEvent[]; todos: Todo[]; notes: string; alarms: Alarm[]; worldClocks: string[];
  bookmarks: { title: string; url: string }[]; history: { url: string; title: string; at: number }[]; stickies: Sticky[];
  weather: { city: string; lat: number; lon: number; unit: "C" | "F" };
  mine: Record<string, number>;
  d: (p: Partial<DataState>) => void;
}
const today = () => new Date().toISOString().slice(0, 10);
export const useData = create<DataState>()(
  persist(
    (set) => ({
      events: [{ id: uid(), title: "Welcome to your calendar", date: today(), start: "10:00", end: "10:30", color: "#0067c0", notes: "Click a day to add your own events." }],
      todos: [{ id: uid(), text: "Explore the Windows 11 simulation", done: false }, { id: uid(), text: "Create a folder on the Desktop", done: false }],
      notes: "", alarms: [{ id: uid(), time: "07:30", label: "Wake up", days: [1, 2, 3, 4, 5], on: false }],
      worldClocks: ["America/New_York", "Europe/London", "Asia/Tokyo", "Australia/Sydney"],
      bookmarks: [{ title: "Wikipedia", url: "edge://wiki/Main Page" }, { title: "Example Domain", url: "https://example.com" }],
      history: [], stickies: [{ id: uid(), text: "Remember to try Snap Layouts!", color: "#fff7a8" }],
      weather: { city: "Seattle", lat: 47.6062, lon: -122.3321, unit: "F" }, mine: {},
      d: (p) => set(p),
    }),
    { name: "win11sim-data-v1", partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== "function")) as any }
  )
);

export const CITIES: [string, string][] = [
  ["New York", "America/New_York"], ["Los Angeles", "America/Los_Angeles"], ["Chicago", "America/Chicago"], ["Toronto", "America/Toronto"], ["Mexico City", "America/Mexico_City"],
  ["São Paulo", "America/Sao_Paulo"], ["Buenos Aires", "America/Argentina/Buenos_Aires"], ["London", "Europe/London"], ["Paris", "Europe/Paris"], ["Berlin", "Europe/Berlin"],
  ["Madrid", "Europe/Madrid"], ["Rome", "Europe/Rome"], ["Moscow", "Europe/Moscow"], ["Istanbul", "Europe/Istanbul"], ["Cairo", "Africa/Cairo"], ["Lagos", "Africa/Lagos"],
  ["Nairobi", "Africa/Nairobi"], ["Johannesburg", "Africa/Johannesburg"], ["Dubai", "Asia/Dubai"], ["Karachi", "Asia/Karachi"], ["Mumbai", "Asia/Kolkata"], ["Dhaka", "Asia/Dhaka"],
  ["Bangkok", "Asia/Bangkok"], ["Singapore", "Asia/Singapore"], ["Hong Kong", "Asia/Hong_Kong"], ["Shanghai", "Asia/Shanghai"], ["Seoul", "Asia/Seoul"], ["Tokyo", "Asia/Tokyo"],
  ["Sydney", "Australia/Sydney"], ["Auckland", "Pacific/Auckland"], ["Honolulu", "Pacific/Honolulu"], ["Anchorage", "America/Anchorage"], ["Reykjavik", "Atlantic/Reykjavik"],
];
export const cityName = (tz: string) => CITIES.find((c) => c[1] === tz)?.[0] || tz.split("/").pop()!.replace(/_/g, " ");

export function fmtTime(d: Date, hour24: boolean, secs = false, tz?: string) {
  return d.toLocaleTimeString([], { hour: hour24 ? "2-digit" : "numeric", minute: "2-digit", second: secs ? "2-digit" : undefined, hour12: !hour24, timeZone: tz && tz !== "local" ? tz : undefined });
}
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function fmtDate(d: Date, fmt: string, tz?: string) {
  const parts = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "numeric", day: "numeric", timeZone: tz && tz !== "local" ? tz : undefined }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)!.value; const Y = g("year"), M = g("month"), D = g("day"); const p2 = (x: string) => x.padStart(2, "0");
  return fmt === "yyyy-MM-dd" ? `${Y}-${p2(M)}-${p2(D)}` : fmt === "d/M/yyyy" ? `${D}/${M}/${Y}` : fmt === "dd.MM.yyyy" ? `${p2(D)}.${p2(M)}.${Y}` : `${M}/${D}/${Y}`;
}
