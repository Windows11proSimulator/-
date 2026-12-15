import bloomLight from "../assets/bloom-light.jpg";
import bloomDark from "../assets/bloom-dark.jpg";
import silk from "../assets/silk.jpg";
import lake from "../assets/lake.jpg";
import aurora from "../assets/aurora.jpg";
import type { FSNode } from "./fs";

export const ASSETS: Record<string, string> = { "bloom-light": bloomLight, "bloom-dark": bloomDark, silk, lake, aurora };

/** Resolve an image node's content into something usable as <img src>. */
export function nodeSrc(n?: FSNode | null): string {
  if (!n || !n.content) return "";
  if (n.content.startsWith("asset:")) return ASSETS[n.content.slice(6)] || "";
  return n.content;
}

export interface Wallpaper { id: string; name: string; css: string; dark?: boolean }
const img = (u: string) => `url(${u}) center/cover no-repeat`;
export const WALLPAPERS: Wallpaper[] = [
  { id: "bloom-light", name: "Windows (light)", css: img(bloomLight) },
  { id: "bloom-dark", name: "Windows (dark)", css: img(bloomDark), dark: true },
  { id: "silk", name: "Silk", css: img(silk) },
  { id: "lake", name: "Lake sunrise", css: img(lake) },
  { id: "aurora", name: "Aurora", css: img(aurora), dark: true },
  { id: "grad-blue", name: "Blue glow", css: "radial-gradient(ellipse at 30% 20%, #4cc2ff 0%, #0067c0 40%, #0a1f44 100%)" },
  { id: "grad-sunset", name: "Sunset", css: "linear-gradient(160deg, #ff9a56 0%, #ff4f81 45%, #4a2c8a 100%)", dark: true },
  { id: "grad-forest", name: "Forest", css: "linear-gradient(160deg, #a8e063 0%, #1d976c 55%, #0b3d2e 100%)" },
  { id: "solid-dark", name: "Midnight", css: "#10141c", dark: true },
];

export function wallpaperCss(id: string, nodes: Record<string, FSNode>): string {
  if (id.startsWith("fs:")) {
    const n = nodes[id.slice(3)];
    const s = nodeSrc(n);
    return s ? `url("${s}") center/cover no-repeat` : WALLPAPERS[0].css;
  }
  return (WALLPAPERS.find((w) => w.id === id) || WALLPAPERS[0]).css;
}
