import { create } from "zustand";
import { useSyncExternalStore } from "react";
import { APPS } from "./registry";
import { useSettings } from "./settings";
import { workArea } from "./snap";
import { uid } from "./fs";
import { beep } from "./sound";
import type { MenuItem, MsgBox, Notif, Panel, Phase, Rect } from "./types";

export interface Win {
  id: string; appId: string; title: string; x: number; y: number; w: number; h: number; z: number;
  min: boolean; max: boolean; snap?: string; restore?: Rect; desktop: string; props?: any; closing?: boolean;
}
export interface Guard { dirty(): boolean; label(): string; save(done: () => void): void }
export const guards = new Map<string, Guard>();

interface OS {
  phase: Phase; user: "user" | "guest"; windows: Record<string, Win>; zc: number; activeId: string | null;
  desktops: { id: string; name: string }[]; currentDesktop: string; stash: string[];
  panel: Panel; runOpen: boolean; altTab: { open: boolean; idx: number }; snapPreview: Rect | null;
  notifs: Notif[]; toasts: Notif[]; menu: { x: number; y: number; items: MenuItem[] } | null; msgbox: MsgBox | null;
  clip: { ids: string[]; mode: "copy" | "cut" } | null; renameReq: string | null;
  setPhase(p: Phase): void; signIn(u: "user" | "guest"): void; lock(): void; signOut(): void; power(k: "sleep" | "restart" | "shutdown"): void;
  launch(appId: string, props?: any): string | null; openSettings(page?: string): void;
  closeWin(id: string): void; forceClose(id: string): void; focusWin(id: string): void; minimizeWin(id: string): void;
  toggleMax(id: string): void; setRect(id: string, r: Rect): void; snapTo(id: string, r: Rect, key: string): void; unsnap(id: string, px: number): Rect;
  setTitle(id: string, t: string): void; setProps(id: string, p: any): void; taskbarActivate(appId: string): void; showDesktop(): void; closeApp(appId: string): void;
  setPanel(p: Panel): void; togglePanel(p: Exclude<Panel, null>): void; setRun(b: boolean): void; setAlt(a: { open: boolean; idx: number }): void; setSnapPreview(r: Rect | null): void;
  notify(n: { appId: string; title: string; body: string }): void; dismissToast(id: string): void; removeNotif(id: string): void; clearNotifs(): void;
  openMenu(x: number, y: number, items: MenuItem[]): void; closeMenu(): void; msg(m: MsgBox): void; closeMsg(): void;
  setClip(c: { ids: string[]; mode: "copy" | "cut" } | null): void; requestRename(id: string | null): void;
  addDesktop(): void; removeDesktop(id: string): void; renameDesktop(id: string, name: string): void; switchDesktop(id: string): void; moveToDesktop(win: string, d: string): void;
}

const topVisible = (wins: Record<string, Win>, desk: string, except?: string) =>
  Object.values(wins).filter((w) => w.desktop === desk && !w.min && w.id !== except && !w.closing).sort((a, b) => b.z - a.z)[0]?.id ?? null;
const isMobile = () => window.innerWidth < 768;

export const useOS = create<OS>((set, get) => ({
  phase: "boot", user: "user", windows: {}, zc: 10, activeId: null,
  desktops: [{ id: "d1", name: "Desktop 1" }], currentDesktop: "d1", stash: [],
  panel: null, runOpen: false, altTab: { open: false, idx: 0 }, snapPreview: null,
  notifs: [], toasts: [], menu: null, msgbox: null, clip: null, renameReq: null,

  setPhase: (phase) => set({ phase }),
  signIn: (user) => { set({ phase: "desktop", user, panel: null }); },
  lock: () => set({ phase: "lock", panel: null, menu: null, runOpen: false }),
  signOut: () => { guards.clear(); set({ phase: "lock", windows: {}, activeId: null, panel: null, menu: null, runOpen: false, desktops: [{ id: "d1", name: "Desktop 1" }], currentDesktop: "d1", stash: [] }); },
  power: (k) => {
    guards.clear();
    const clear = { windows: {}, activeId: null, panel: null, menu: null, runOpen: false, notifs: [], toasts: [], desktops: [{ id: "d1", name: "Desktop 1" }], currentDesktop: "d1", stash: [] };
    if (k === "sleep") set({ phase: "sleep", panel: null, menu: null });
    else if (k === "shutdown") set({ phase: "off", ...clear });
    else { set({ phase: "restarting", ...clear }); setTimeout(() => set({ phase: "boot" }), 2200); }
  },

  launch: (appId, props) => {
    const def = APPS[appId]; if (!def) return null;
    const st = get(); const settings = useSettings.getState();
    if (!def.system && !settings.installed.includes(appId)) {
      get().msg({ title: def.name, icon: "warn", message: `${def.name} isn't installed. You can get it from the Microsoft Store.`, buttons: [{ label: "Open Store", primary: true, onClick: () => get().launch("store", { open: appId }) }, { label: "Cancel" }] });
      return null;
    }
    if (st.phase !== "desktop") return null;
    if (def.singleton) {
      const ex = Object.values(st.windows).find((w) => w.appId === appId && !w.closing);
      if (ex) {
        set({ windows: { ...st.windows, [ex.id]: { ...ex, props: { ...ex.props, ...props, nonce: Date.now() } } }, panel: null });
        if (ex.desktop !== st.currentDesktop) set({ currentDesktop: ex.desktop });
        get().focusWin(ex.id); return ex.id;
      }
    }
    const { w: W, h: H } = workArea(); const mobile = isMobile();
    const cur = st.currentDesktop; const n = Object.values(st.windows).filter((w) => w.desktop === cur).length;
    const w = Math.min(def.w, W - 16), h = Math.min(def.h, H - 16); const off = (n % 8) * 30;
    const x = Math.max(0, Math.min(W - w, Math.round((W - w) / 2) + off - 90)), y = Math.max(0, Math.min(H - h, Math.round((H - h) / 2) + off - 50));
    const id = uid(); const zc = st.zc + 1;
    const win: Win = { id, appId, title: def.name, x: mobile ? 0 : x, y: mobile ? 0 : y, w: mobile ? W : w, h: mobile ? H : h, z: zc, min: false, max: mobile, desktop: cur, props };
    if (mobile) win.restore = { x, y, w, h };
    set({ windows: { ...st.windows, [id]: win }, zc, activeId: id, panel: null, runOpen: false });
    return id;
  },
  openSettings: (page) => { get().launch("settings", { page: page || "home" }); },

  closeWin: (id) => {
    const g = guards.get(id); const w = get().windows[id]; if (!w) return;
    if (g && g.dirty()) {
      get().focusWin(id);
      get().msg({ title: APPS[w.appId]?.name || "Window", icon: "question", message: `Do you want to save changes to ${g.label()}?`, buttons: [
        { label: "Save", primary: true, onClick: () => g.save(() => get().forceClose(id)) }, { label: "Don't save", onClick: () => get().forceClose(id) }, { label: "Cancel" }] });
      return;
    }
    get().forceClose(id);
  },
  forceClose: (id) => {
    guards.delete(id);
    set((s) => {
      if (!s.windows[id]) return s; const { [id]: _gone, ...rest } = s.windows; void _gone;
      return { windows: rest, activeId: s.activeId === id ? topVisible(rest, s.currentDesktop) : s.activeId };
    });
  },
  focusWin: (id) => set((s) => {
    const w = s.windows[id]; if (!w) return s;
    if (s.activeId === id && !w.min && w.z === s.zc && s.currentDesktop === w.desktop) return s;
    const zc = s.zc + 1;
    return { zc, activeId: id, currentDesktop: w.desktop, windows: { ...s.windows, [id]: { ...w, z: zc, min: false } } };
  }),
  minimizeWin: (id) => set((s) => {
    const w = s.windows[id]; if (!w) return s;
    const windows = { ...s.windows, [id]: { ...w, min: true } };
    return { windows, activeId: s.activeId === id ? topVisible(windows, s.currentDesktop) : s.activeId };
  }),
  toggleMax: (id) => set((s) => {
    const w = s.windows[id]; if (!w || APPS[w.appId]?.noMax) return s;
    if (isMobile()) return s;
    const zc = s.zc + 1;
    if (w.max || w.snap) { const r = w.restore || { x: 80, y: 40, w: APPS[w.appId].w, h: APPS[w.appId].h }; return { zc, windows: { ...s.windows, [id]: { ...w, ...r, max: false, snap: undefined, restore: undefined, z: zc } } }; }
    const wa = workArea();
    return { zc, activeId: id, windows: { ...s.windows, [id]: { ...w, restore: { x: w.x, y: w.y, w: w.w, h: w.h }, x: 0, y: 0, w: wa.w, h: wa.h, max: true, z: zc } } };
  }),
  setRect: (id, r) => set((s) => { const w = s.windows[id]; return w ? { windows: { ...s.windows, [id]: { ...w, ...r, max: false, snap: undefined } } } : s; }),
  snapTo: (id, r, key) => set((s) => {
    const w = s.windows[id]; if (!w || APPS[w.appId]?.noMax) return s; const zc = s.zc + 1;
    const restore = w.restore || { x: w.x, y: w.y, w: w.w, h: w.h };
    return { zc, activeId: id, windows: { ...s.windows, [id]: { ...w, ...r, max: false, snap: key, restore, z: zc, min: false } } };
  }),
  unsnap: (id, px) => {
    const w = get().windows[id]; const def = APPS[w.appId]; const wa = workArea();
    const r = w.restore || { x: 100, y: 40, w: def.w, h: def.h };
    const nw = Math.min(r.w, wa.w), nh = Math.min(r.h, wa.h);
    const nr = { x: Math.max(0, Math.round(px - nw * (px / wa.w))), y: 0, w: nw, h: nh };
    set((s) => ({ windows: { ...s.windows, [id]: { ...s.windows[id], ...nr, max: false, snap: undefined, restore: undefined } } }));
    return nr;
  },
  setTitle: (id, title) => set((s) => (s.windows[id] && s.windows[id].title !== title ? { windows: { ...s.windows, [id]: { ...s.windows[id], title } } } : s)),
  setProps: (id, p) => set((s) => (s.windows[id] ? { windows: { ...s.windows, [id]: { ...s.windows[id], props: { ...s.windows[id].props, ...p } } } } : s)),
  taskbarActivate: (appId) => {
    const s = get(); const ws = Object.values(s.windows).filter((w) => w.appId === appId && w.desktop === s.currentDesktop).sort((a, b) => b.z - a.z);
    if (!ws.length) { get().launch(appId); return; }
    set({ panel: null });
    if (ws.length === 1) { const w = ws[0]; if (s.activeId === w.id && !w.min) get().minimizeWin(w.id); else get().focusWin(w.id); return; }
    const idx = ws.findIndex((w) => w.id === s.activeId && !w.min);
    if (idx >= 0) get().focusWin(ws[(idx + 1) % ws.length].id); else get().focusWin(ws[0].id);
  },
  showDesktop: () => {
    const s = get(); const vis = Object.values(s.windows).filter((w) => w.desktop === s.currentDesktop && !w.min);
    if (vis.length) { const windows = { ...s.windows }; vis.forEach((w) => (windows[w.id] = { ...w, min: true })); set({ windows, stash: vis.map((w) => w.id), activeId: null, panel: null }); }
    else if (s.stash.length) { const windows = { ...s.windows }; let zc = s.zc; s.stash.forEach((id) => { if (windows[id]) windows[id] = { ...windows[id], min: false, z: ++zc }; }); set({ windows, zc, stash: [], activeId: s.stash[s.stash.length - 1] }); }
  },
  closeApp: (appId) => { Object.values(get().windows).filter((w) => w.appId === appId).forEach((w) => get().forceClose(w.id)); },

  setPanel: (panel) => set({ panel, menu: null }),
  togglePanel: (p) => set((s) => ({ panel: s.panel === p ? null : p, menu: null })),
  setRun: (runOpen) => set({ runOpen, panel: runOpen ? null : get().panel }),
  setAlt: (altTab) => set({ altTab }),
  setSnapPreview: (r) => set({ snapPreview: r }),

  notify: ({ appId, title, body }) => {
    const st = useSettings.getState(); if (!st.notifications || st.notifApps[appId] === false) return;
    const n: Notif = { id: uid(), appId, title, body, at: Date.now() };
    set((s) => ({ notifs: [n, ...s.notifs].slice(0, 60), toasts: st.dnd || s.panel === "notif" ? s.toasts : [...s.toasts, n].slice(-3) }));
    if (st.notifSounds && !st.dnd) beep("notify");
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  removeNotif: (id) => set((s) => ({ notifs: s.notifs.filter((n) => n.id !== id), toasts: s.toasts.filter((t) => t.id !== id) })),
  clearNotifs: () => set({ notifs: [], toasts: [] }),

  openMenu: (x, y, items) => set({ menu: { x, y, items } }),
  closeMenu: () => set((s) => (s.menu ? { menu: null } : s)),
  msg: (msgbox) => set({ msgbox }),
  closeMsg: () => set({ msgbox: null }),
  setClip: (clip) => set({ clip }),
  requestRename: (renameReq) => set({ renameReq }),

  addDesktop: () => set((s) => { const id = uid(); const n = s.desktops.length + 1; return { desktops: [...s.desktops, { id, name: `Desktop ${n}` }], currentDesktop: id }; }),
  removeDesktop: (id) => set((s) => {
    if (s.desktops.length <= 1) return s; const i = s.desktops.findIndex((d) => d.id === id); const fall = s.desktops[i > 0 ? i - 1 : 1].id;
    const windows = { ...s.windows }; Object.values(windows).forEach((w) => { if (w.desktop === id) windows[w.id] = { ...w, desktop: fall }; });
    return { windows, desktops: s.desktops.filter((d) => d.id !== id), currentDesktop: s.currentDesktop === id ? fall : s.currentDesktop };
  }),
  renameDesktop: (id, name) => set((s) => ({ desktops: s.desktops.map((d) => (d.id === id ? { ...d, name: name.trim() || d.name } : d)) })),
  switchDesktop: (id) => set((s) => ({ currentDesktop: id, activeId: topVisible(s.windows, id) })),
  moveToDesktop: (win, d) => set((s) => (s.windows[win] ? { windows: { ...s.windows, [win]: { ...s.windows[win], desktop: d } }, activeId: s.activeId === win ? topVisible({ ...s.windows, [win]: { ...s.windows[win], desktop: d } }, s.currentDesktop) : s.activeId } : s)),
}));

/* ---------- viewport helpers ---------- */
function subscribeResize(cb: () => void) { window.addEventListener("resize", cb); return () => window.removeEventListener("resize", cb); }
export const useIsMobile = () => useSyncExternalStore(subscribeResize, () => window.innerWidth < 768);
export const useViewport = () => {
  const w = useSyncExternalStore(subscribeResize, () => window.innerWidth);
  const h = useSyncExternalStore(subscribeResize, () => window.innerHeight);
  return { w, h };
};
