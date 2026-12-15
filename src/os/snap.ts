import type { Rect } from "./types";

export const TASKBAR_H = 48;
export type Zone = [number, number, number, number];
export interface Layout { id: string; zones: Zone[] }
export const LAYOUTS: Layout[] = [
  { id: "halves", zones: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
  { id: "wide-narrow", zones: [[0, 0, 2 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
  { id: "thirds", zones: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
  { id: "left-stack", zones: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
  { id: "quarters", zones: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
  { id: "center-wide", zones: [[0, 0, 0.25, 1], [0.25, 0, 0.5, 1], [0.75, 0, 0.25, 1]] },
];

export function workArea(): { w: number; h: number } { return { w: window.innerWidth, h: window.innerHeight - TASKBAR_H }; }
export function zoneRect(z: Zone): Rect {
  const { w, h } = workArea();
  return { x: Math.round(z[0] * w), y: Math.round(z[1] * h), w: Math.round(z[2] * w), h: Math.round(z[3] * h) };
}
/** Snap target for pointer position at screen edges (like Windows drag-to-snap). */
export function edgeSnap(px: number, py: number): { key: string; rect: Rect; max?: boolean } | null {
  const { w, h } = workArea(); const m = 6, c = 60;
  const atL = px <= m, atR = px >= w - m, atT = py <= m, atB = py >= h - m && py <= h + 20;
  if (atL && py <= c) return { key: "tl", rect: zoneRect([0, 0, 0.5, 0.5]) };
  if (atR && py <= c) return { key: "tr", rect: zoneRect([0.5, 0, 0.5, 0.5]) };
  if (atL && atB) return { key: "bl", rect: zoneRect([0, 0.5, 0.5, 0.5]) };
  if (atR && atB) return { key: "br", rect: zoneRect([0.5, 0.5, 0.5, 0.5]) };
  if (atL) return { key: "l", rect: zoneRect([0, 0, 0.5, 1]) };
  if (atR) return { key: "r", rect: zoneRect([0.5, 0, 0.5, 1]) };
  if (atT) return { key: "max", rect: { x: 0, y: 0, w, h }, max: true };
  return null;
}
