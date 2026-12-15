import { useEffect, useRef } from "react";
import { useOS } from "../os/store";

/** Live (cloned-DOM) miniature of a window, used by Task View, Alt+Tab and taskbar flyouts. */
export function WinPreview({ id, width, height }: { id: string; width: number; height: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const win = useOS((s) => s.windows[id]);
  const rw = win?.w || 800, rh = win?.h || 500;
  const scale = Math.min(width / rw, height / rh);
  useEffect(() => {
    const host = ref.current; if (!host) return; host.innerHTML = "";
    const src = document.querySelector(`[data-winid="${id}"] [data-wininner]`) as HTMLElement | null; if (!src) return;
    const clone = src.cloneNode(true) as HTMLElement;
    const a = src.querySelectorAll("canvas"), b = clone.querySelectorAll("canvas");
    a.forEach((c, i) => { const t = b[i] as HTMLCanvasElement; if (!t) return; t.width = c.width; t.height = c.height; try { t.getContext("2d")?.drawImage(c, 0, 0); } catch { /* tainted */ } });
    const ta = src.querySelectorAll("textarea,input"), tb = clone.querySelectorAll("textarea,input");
    ta.forEach((x, i) => { try { (tb[i] as HTMLInputElement).value = (x as HTMLInputElement).value; } catch { /* noop */ } });
    clone.querySelectorAll("iframe,video,audio").forEach((f) => { const d = document.createElement("div"); d.style.cssText = "width:100%;height:100%;background:#fff"; f.replaceWith(d); });
    clone.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    clone.style.cssText = `width:${rw}px;height:${rh}px;pointer-events:none;position:relative;`;
    host.appendChild(clone);
  }, [id, rw, rh, win?.min]);
  return (
    <div style={{ width: rw * scale, height: rh * scale, overflow: "hidden", position: "relative", borderRadius: 6, background: "var(--mica)" }}>
      <div ref={ref} style={{ transform: `scale(${scale})`, transformOrigin: "0 0", width: rw, height: rh, position: "absolute", left: 0, top: 0 }} />
    </div>
  );
}
