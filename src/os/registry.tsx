import { lazy } from "react";
import type { ComponentType, LazyExoticComponent } from "react";
import type { AppProps } from "./types";

export interface AppDef {
  id: string; name: string; component: LazyExoticComponent<ComponentType<AppProps>>;
  w: number; h: number; minW?: number; minH?: number;
  system?: boolean; singleton?: boolean; hidden?: boolean; noMax?: boolean; noResize?: boolean; ownTitle?: boolean;
  category: string; desc: string; publisher: string; rating: number; size: string; keywords?: string;
}
const L = (f: () => Promise<any>) => lazy(f) as unknown as LazyExoticComponent<ComponentType<AppProps>>;
const MS = "Microsoft Corporation";

export const APPS: Record<string, AppDef> = {
  explorer: { id: "explorer", name: "File Explorer", component: L(() => import("../apps/Explorer")), w: 980, h: 620, minW: 420, minH: 300, system: true, category: "Utilities", desc: "Browse and manage the simulated filesystem.", publisher: MS, rating: 4.7, size: "—", keywords: "files folders documents" },
  edge: { id: "edge", name: "Microsoft Edge", component: L(() => import("../apps/Edge")), w: 1120, h: 700, minW: 420, minH: 320, system: true, ownTitle: true, category: "Productivity", desc: "Fast, secure browsing with tabs, favorites and history.", publisher: MS, rating: 4.6, size: "—", keywords: "browser internet web" },
  store: { id: "store", name: "Microsoft Store", component: L(() => import("../apps/Store")), w: 1020, h: 680, minW: 480, minH: 340, system: true, singleton: true, category: "Utilities", desc: "Discover and install apps.", publisher: MS, rating: 4.4, size: "—", keywords: "apps download install" },
  settings: { id: "settings", name: "Settings", component: L(() => import("../apps/Settings")), w: 1040, h: 700, minW: 480, minH: 360, system: true, singleton: true, category: "Utilities", desc: "Personalize and configure the system.", publisher: MS, rating: 4.8, size: "—", keywords: "control panel preferences" },
  taskmgr: { id: "taskmgr", name: "Task Manager", component: L(() => import("../apps/TaskManager")), w: 880, h: 580, minW: 520, minH: 340, system: true, singleton: true, category: "Utilities", desc: "Monitor running apps and performance.", publisher: MS, rating: 4.6, size: "—", keywords: "processes cpu memory performance end task" },
  notepad: { id: "notepad", name: "Notepad", component: L(() => import("../apps/Notepad")), w: 760, h: 520, minW: 360, minH: 240, category: "Productivity", desc: "A fast, simple text editor.", publisher: MS, rating: 4.7, size: "1.2 MB", keywords: "text editor txt write" },
  calc: { id: "calc", name: "Calculator", component: L(() => import("../apps/Calculator")), w: 380, h: 600, minW: 300, minH: 460, category: "Utilities", desc: "Standard and scientific calculator with memory.", publisher: MS, rating: 4.8, size: "2.4 MB", keywords: "math calculate" },
  paint: { id: "paint", name: "Paint", component: L(() => import("../apps/Paint")), w: 960, h: 640, minW: 520, minH: 360, category: "Creativity", desc: "Draw, sketch and edit images.", publisher: MS, rating: 4.5, size: "9.8 MB", keywords: "draw image sketch mspaint" },
  photos: { id: "photos", name: "Photos", component: L(() => import("../apps/Photos")), w: 980, h: 660, minW: 420, minH: 320, category: "Creativity", desc: "View and organize your pictures.", publisher: MS, rating: 4.4, size: "38 MB", keywords: "pictures images gallery" },
  clock: { id: "clock", name: "Clock", component: L(() => import("../apps/Clock")), w: 880, h: 600, minW: 420, minH: 360, category: "Productivity", desc: "World clock, timer, stopwatch and alarms.", publisher: MS, rating: 4.5, size: "4.1 MB", keywords: "alarm timer stopwatch world" },
  calendar: { id: "calendar", name: "Calendar", component: L(() => import("../apps/Calendar")), w: 1020, h: 680, minW: 460, minH: 340, category: "Productivity", desc: "Plan your days with events that are saved locally.", publisher: MS, rating: 4.3, size: "12 MB", keywords: "events schedule date" },
  terminal: { id: "terminal", name: "Terminal", component: L(() => import("../apps/Terminal")), w: 860, h: 500, minW: 360, minH: 220, category: "Developer tools", desc: "A simulated command prompt wired to the virtual filesystem.", publisher: MS, rating: 4.7, size: "21 MB", keywords: "cmd command prompt powershell shell" },
  minesweeper: { id: "minesweeper", name: "Minesweeper", component: L(() => import("../apps/Extras").then((m) => ({ default: m.Minesweeper }))), w: 460, h: 580, minW: 360, minH: 460, category: "Games", desc: "The classic puzzle: clear the field without hitting a mine.", publisher: "Microsoft Studios", rating: 4.6, size: "6.2 MB", keywords: "game puzzle mines" },
  snake: { id: "snake", name: "Snake", component: L(() => import("../apps/Extras").then((m) => ({ default: m.Snake }))), w: 520, h: 620, minW: 360, minH: 460, category: "Games", desc: "Guide the snake, eat apples, avoid yourself.", publisher: "Arcade Labs", rating: 4.3, size: "1.8 MB", keywords: "game arcade" },
  g2048: { id: "g2048", name: "2048", component: L(() => import("../apps/Extras").then((m) => ({ default: m.Game2048 }))), w: 480, h: 640, minW: 360, minH: 500, category: "Games", desc: "Slide and merge tiles to reach 2048.", publisher: "Puzzle House", rating: 4.5, size: "2.2 MB", keywords: "game puzzle numbers" },
  stickynotes: { id: "stickynotes", name: "Sticky Notes", component: L(() => import("../apps/Extras").then((m) => ({ default: m.StickyNotes }))), w: 520, h: 520, minW: 300, minH: 260, category: "Productivity", desc: "Jot down quick reminders that stay on your desktop.", publisher: MS, rating: 4.2, size: "5.5 MB", keywords: "notes reminders post-it" },
  props: { id: "props", name: "Properties", component: L(() => import("../apps/Properties")), w: 400, h: 540, noMax: true, noResize: true, hidden: true, system: true, category: "Utilities", desc: "", publisher: MS, rating: 5, size: "—" },
};

export const appList = () => Object.values(APPS).filter((a) => !a.hidden);
export const STORE_APPS = () => appList().filter((a) => !a.system || false);
