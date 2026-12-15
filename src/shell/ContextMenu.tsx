import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { useOS } from "../os/store";
import type { MenuItem } from "../os/types";

function MenuList({ items, x, y, flip, close }: { items: MenuItem[]; x: number; y: number; flip?: number; close: () => void }) {
  const ref = useRef<HTMLDivElement>(null); const [pos, setPos] = useState({ x, y }); const [open, setOpen] = useState<{ i: number; x: number; y: number; flip: number } | null>(null);
  useLayoutEffect(() => {
    const r = ref.current!.getBoundingClientRect(); let nx = x, ny = y;
    if (nx + r.width > window.innerWidth - 4) nx = flip !== undefined ? flip - r.width + 4 : window.innerWidth - r.width - 4;
    if (ny + r.height > window.innerHeight - 4) ny = Math.max(4, window.innerHeight - r.height - 4);
    setPos({ x: Math.max(4, nx), y: Math.max(4, ny) });
  }, [x, y, flip]);
  const hasIcons = items.some((i) => i.icon); const hasCheck = items.some((i) => i.checked !== undefined);
  return (
    <>
      <div ref={ref} className="menu fixed" style={{ left: pos.x, top: pos.y, zIndex: 30000, animation: "fade-in .08s" }} onPointerDown={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}>
        {items.map((it, i) => it.sep ? <div key={i} className="menu-sep" /> : (
          <div key={i} className={`menu-item ${it.disabled ? "disabled" : ""} ${it.danger ? "text-red-500" : ""}`}
            onMouseEnter={(e) => { if (it.sub && !it.disabled) { const r = e.currentTarget.getBoundingClientRect(); setOpen({ i, x: r.right - 4, y: r.top - 5, flip: r.left + 4 }); } else setOpen(null); }}
            onClick={() => { if (it.disabled || it.sub) return; close(); it.onClick?.(); }}>
            {hasCheck && <span className="w-4 shrink-0">{it.checked && <Check size={14} />}</span>}
            {hasIcons && <span className="w-4 shrink-0 flex items-center justify-center">{it.icon}</span>}
            <span className="flex-1">{it.label}</span>
            {it.shortcut && <span className="text-xs text-fg3 ml-6">{it.shortcut}</span>}
            {it.sub && <ChevronRight size={14} className="ml-4 text-fg2" />}
          </div>))}
      </div>
      {open && items[open.i].sub && <MenuList items={items[open.i].sub!} x={open.x} y={open.y} flip={open.flip} close={close} />}
    </>
  );
}

export function ContextMenu() {
  const menu = useOS((s) => s.menu); const close = useOS((s) => s.closeMenu);
  useEffect(() => {
    if (!menu) return;
    const down = (e: Event) => { if ((e.target as HTMLElement).closest?.(".menu")) return; close(); }; const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("pointerdown", down, true); window.addEventListener("keydown", key); window.addEventListener("blur", down); window.addEventListener("resize", down);
    return () => { window.removeEventListener("pointerdown", down, true); window.removeEventListener("keydown", key); window.removeEventListener("blur", down); window.removeEventListener("resize", down); };
  }, [menu, close]);
  if (!menu) return null;
  return <MenuList key={`${menu.x},${menu.y}`} items={menu.items} x={menu.x} y={menu.y} close={close} />;
}
