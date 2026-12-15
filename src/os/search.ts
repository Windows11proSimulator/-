import { APPS, appList } from "./registry";
import type { AppDef } from "./registry";
import { useSettings } from "./settings";
import { useFS, searchNodes } from "./fs";
import type { FSNode } from "./fs";

export interface SettingEntry { title: string; page: string; keywords?: string }
export const SETTINGS_INDEX: SettingEntry[] = [
  { title: "Display", page: "system/display", keywords: "brightness night light resolution scale" },
  { title: "Sound", page: "system/sound", keywords: "volume output speakers audio" },
  { title: "Notifications", page: "system/notifications", keywords: "do not disturb focus alerts" },
  { title: "Power & battery", page: "system/power", keywords: "sleep screen timeout battery saver" },
  { title: "Storage", page: "system/storage", keywords: "disk space cleanup" },
  { title: "Multitasking", page: "system/multitasking", keywords: "snap windows desktops alt tab" },
  { title: "About", page: "system/about", keywords: "pc name version specs device" },
  { title: "Bluetooth", page: "devices/bluetooth", keywords: "pair devices" },
  { title: "Mouse", page: "devices/mouse", keywords: "pointer cursor speed scroll" },
  { title: "Keyboard", page: "devices/keyboard", keywords: "typing repeat" },
  { title: "Printers & scanners", page: "devices/printers", keywords: "print scan" },
  { title: "Wi-Fi", page: "network/wifi", keywords: "wireless network internet" },
  { title: "Ethernet", page: "network/ethernet", keywords: "wired network" },
  { title: "Network properties", page: "network/properties", keywords: "ip address dns" },
  { title: "Data usage", page: "network/data", keywords: "metered bandwidth" },
  { title: "Background", page: "personalization/background", keywords: "wallpaper desktop picture" },
  { title: "Colors", page: "personalization/colors", keywords: "dark mode light accent transparency" },
  { title: "Themes", page: "personalization/themes", keywords: "dark light high contrast" },
  { title: "Lock screen", page: "personalization/lockscreen", keywords: "wallpaper" },
  { title: "Start", page: "personalization/start", keywords: "pinned recommended" },
  { title: "Taskbar", page: "personalization/taskbar", keywords: "alignment center left search widgets auto hide" },
  { title: "Installed apps", page: "apps/installed", keywords: "uninstall programs" },
  { title: "Default apps", page: "apps/defaults", keywords: "browser associations" },
  { title: "Startup apps", page: "apps/startup", keywords: "boot login" },
  { title: "Your info", page: "accounts/info", keywords: "profile picture name user" },
  { title: "Sign-in options", page: "accounts/signin", keywords: "password pin" },
  { title: "Date & time", page: "time/datetime", keywords: "clock 24 hour timezone" },
  { title: "Language & region", page: "time/language", keywords: "display language" },
  { title: "Typing", page: "time/keyboard", keywords: "keyboard layout" },
  { title: "Text size", page: "access/text", keywords: "bigger fonts scale" },
  { title: "Contrast themes", page: "access/contrast", keywords: "high contrast" },
  { title: "Magnifier", page: "access/magnifier", keywords: "zoom" },
  { title: "Keyboard shortcuts", page: "access/shortcuts", keywords: "keys win alt" },
  { title: "Privacy", page: "privacy/permissions", keywords: "camera microphone location" },
  { title: "Windows Security", page: "privacy/security", keywords: "antivirus firewall" },
  { title: "Windows Update", page: "update", keywords: "updates check" },
];

export function installedApps(): AppDef[] { const inst = useSettings.getState().installed; return appList().filter((a) => a.system || inst.includes(a.id)); }
export function searchApps(q: string): AppDef[] {
  const s = q.toLowerCase().trim(); if (!s) return installedApps();
  return installedApps().filter((a) => a.name.toLowerCase().includes(s) || a.keywords?.includes(s) || a.id.includes(s));
}
export function searchSettings(q: string) { const s = q.toLowerCase().trim(); if (!s) return []; return SETTINGS_INDEX.filter((e) => e.title.toLowerCase().includes(s) || e.keywords?.includes(s)); }
export function searchFiles(q: string): FSNode[] {
  const s = q.trim(); if (!s) return [];
  return searchNodes(useFS.getState().nodes, "user", s).filter((n) => n.type !== "shortcut").slice(0, 8);
}
export const appName = (id: string) => (id === "system" ? "Windows 11" : APPS[id]?.name || id);
