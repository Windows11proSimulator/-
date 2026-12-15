import { create } from "zustand";

interface ClockState {
  sw: { running: boolean; start: number; acc: number; laps: number[] };
  timer: { total: number; end: number | null; left: number; running: boolean; label: string };
  swStart(): void; swPause(): void; swReset(): void; swLap(): void;
  tSet(sec: number, label?: string): void; tStart(): void; tPause(): void; tReset(): void;
}
export const useClock = create<ClockState>((set, get) => ({
  sw: { running: false, start: 0, acc: 0, laps: [] },
  timer: { total: 300, end: null, left: 300, running: false, label: "Timer" },
  swStart: () => set((s) => ({ sw: { ...s.sw, running: true, start: Date.now() } })),
  swPause: () => set((s) => ({ sw: { ...s.sw, running: false, acc: s.sw.acc + Date.now() - s.sw.start } })),
  swReset: () => set({ sw: { running: false, start: 0, acc: 0, laps: [] } }),
  swLap: () => set((s) => ({ sw: { ...s.sw, laps: [...s.sw.laps, s.sw.acc + (s.sw.running ? Date.now() - s.sw.start : 0)] } })),
  tSet: (sec, label = "Timer") => set({ timer: { total: sec, end: null, left: sec, running: false, label } }),
  tStart: () => { const t = get().timer; if (t.left <= 0) return; set({ timer: { ...t, running: true, end: Date.now() + t.left * 1000 } }); },
  tPause: () => { const t = get().timer; set({ timer: { ...t, running: false, left: t.end ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000)) : t.left, end: null } }); },
  tReset: () => { const t = get().timer; set({ timer: { ...t, running: false, end: null, left: t.total } }); },
}));
export const swElapsed = (s: ClockState["sw"]) => s.acc + (s.running ? Date.now() - s.start : 0);
