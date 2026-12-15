import { useSettings } from "./settings";

let ctx: AudioContext | null = null;
function ac() {
  try { if (!ctx) ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; } catch { return null; }
}
/** Plays simulated system sounds, scaled by the simulated master volume. */
export function beep(kind: "notify" | "alarm" | "start" | "error" | "click" = "notify") {
  const s = useSettings.getState(); if (s.muted || s.volume === 0) return;
  const c = ac(); if (!c) return;
  const vol = (s.volume / 100) * 0.25;
  const seq: Record<string, [number, number, number][]> = {
    notify: [[880, 0, 0.12], [1175, 0.12, 0.2]],
    alarm: [[988, 0, 0.18], [988, 0.25, 0.18], [988, 0.5, 0.18], [1319, 0.75, 0.3]],
    start: [[523, 0, 0.25], [659, 0.15, 0.25], [784, 0.3, 0.5]],
    error: [[220, 0, 0.2], [180, 0.15, 0.25]],
    click: [[600, 0, 0.04]],
  };
  seq[kind].forEach(([f, t, d]) => {
    const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(vol, c.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + d);
    o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + d + 0.05);
  });
}
