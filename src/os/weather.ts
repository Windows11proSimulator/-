import { useEffect, useState, useCallback } from "react";
import { useData } from "./settings";

export interface Weather {
  temp: number; code: number; wind: number; humidity: number; feels: number;
  daily: { day: string; code: number; hi: number; lo: number }[]; sample?: boolean; at: number;
}
export function wmo(code: number): { label: string; icon: string } {
  if (code === 0) return { label: "Sunny", icon: "☀️" };
  if (code <= 2) return { label: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { label: "Cloudy", icon: "☁️" };
  if (code <= 48) return { label: "Foggy", icon: "🌫️" };
  if (code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if (code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code <= 77) return { label: "Snow", icon: "🌨️" };
  if (code <= 82) return { label: "Showers", icon: "🌦️" };
  return { label: "Thunderstorm", icon: "⛈️" };
}
const cache: Record<string, Weather> = {};
const sample = (): Weather => ({ temp: 18, feels: 17, code: 2, wind: 11, humidity: 62, sample: true, at: Date.now(), daily: Array.from({ length: 5 }, (_, i) => ({ day: new Date(Date.now() + i * 864e5).toISOString().slice(0, 10), code: [2, 0, 3, 61, 1][i], hi: 20 + i, lo: 11 + i })) });
export const toUnit = (c: number, u: "C" | "F") => Math.round(u === "F" ? c * 1.8 + 32 : c);

export function useWeather() {
  const loc = useData((s) => s.weather);
  const key = `${loc.lat},${loc.lon}`;
  const [data, setData] = useState<Weather | null>(cache[key] || null);
  const [loading, setLoading] = useState(!cache[key]);
  const load = useCallback(async (force = false) => {
    if (!force && cache[key] && Date.now() - cache[key].at < 600000) { setData(cache[key]); setLoading(false); return; }
    setLoading(true);
    try {
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`);
      if (!r.ok) throw new Error("bad");
      const j = await r.json();
      const w: Weather = { temp: j.current.temperature_2m, feels: j.current.apparent_temperature, code: j.current.weather_code, wind: j.current.wind_speed_10m, humidity: j.current.relative_humidity_2m, at: Date.now(),
        daily: j.daily.time.map((d: string, i: number) => ({ day: d, code: j.daily.weather_code[i], hi: j.daily.temperature_2m_max[i], lo: j.daily.temperature_2m_min[i] })) };
      cache[key] = w; setData(w);
    } catch { setData(cache[key] || sample()); }
    setLoading(false);
  }, [key, loc.lat, loc.lon]);
  useEffect(() => { void load(); }, [load]);
  return { data, loading, reload: () => load(true), loc };
}
export async function geocode(q: string): Promise<{ city: string; lat: number; lon: number }[]> {
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`);
    const j = await r.json(); return (j.results || []).map((x: any) => ({ city: `${x.name}${x.admin1 ? ", " + x.admin1 : ""}`, lat: x.latitude, lon: x.longitude }));
  } catch { return []; }
}
