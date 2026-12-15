import { useEffect, useState } from "react";
import { Battery, BatteryCharging, BatteryFull, BatteryLow, BatteryMedium, BatteryWarning, Plane, Volume, Volume1, Volume2, VolumeX, Wifi, WifiOff, Cable } from "lucide-react";
import { useSettings } from "./settings";
import { useFS } from "./fs";
import { wallpaperCss } from "./assets";

export function useNow(ms = 1000) {
  const [n, setN] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setN(new Date()), ms); return () => clearInterval(t); }, [ms]);
  return n;
}

export function useWallpaperCss(kind: "desktop" | "lock") {
  const id = useSettings((s) => (kind === "lock" ? s.lockWallpaper : s.wallpaper));
  const node = useFS((s) => (id.startsWith("fs:") ? s.nodes[id.slice(3)] : null));
  return wallpaperCss(id, node ? { [node.id]: node } : {});
}

let batteryCache = { level: 0.87, charging: false };
export function useBattery() {
  const [b, setB] = useState(batteryCache);
  useEffect(() => {
    let bat: any; let off = false;
    const upd = () => { if (bat && !off) { batteryCache = { level: bat.level, charging: bat.charging }; setB(batteryCache); } };
    (navigator as any).getBattery?.().then((x: any) => { bat = x; upd(); x.addEventListener("levelchange", upd); x.addEventListener("chargingchange", upd); }).catch(() => {});
    return () => { off = true; bat?.removeEventListener("levelchange", upd); bat?.removeEventListener("chargingchange", upd); };
  }, []);
  return b;
}

export function BatteryIcon({ size = 16 }: { size?: number }) {
  const { level, charging } = useBattery(); const saver = useSettings((s) => s.batterySaver);
  const Ic = charging ? BatteryCharging : level > 0.85 ? BatteryFull : level > 0.5 ? BatteryMedium : level > 0.2 ? BatteryLow : BatteryWarning;
  return <Ic size={size} style={saver ? { color: "#2ea84b" } : undefined} />;
}
export const BatteryPlain = Battery;

export function NetIcon({ size = 16 }: { size?: number }) {
  const { wifi, airplane, ethernetOn } = useSettings();
  if (airplane) return <Plane size={size} />;
  if (wifi) return <Wifi size={size} />;
  if (ethernetOn) return <Cable size={size} />;
  return <WifiOff size={size} />;
}
export function VolIcon({ size = 16 }: { size?: number }) {
  const { volume, muted } = useSettings();
  const I = muted || volume === 0 ? VolumeX : volume < 25 ? Volume : volume < 60 ? Volume1 : Volume2;
  return <I size={size} />;
}
