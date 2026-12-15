import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CircleHelp, Info, XCircle, X } from "lucide-react";
import { useOS } from "../os/store";
import { AppIcon } from "../os/icons";
import { appName } from "../os/search";
import { timeAgo } from "../os/ui";

export function MsgBoxHost() {
  const m = useOS((s) => s.msgbox); const close = useOS((s) => s.closeMsg);
  useEffect(() => { if (!m) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") close(); if (e.key === "Enter") { const b = m.buttons?.find((x) => x.primary) || m.buttons?.[0]; close(); b?.onClick?.(); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [m, close]);
  const Ic = m ? { info: Info, error: XCircle, warn: AlertTriangle, question: CircleHelp }[m.icon || "info"] : Info;
  const col = m ? { info: "#0f7cd8", error: "#d13438", warn: "#e8a317", question: "#0f7cd8" }[m.icon || "info"] : "";
  return (
    <AnimatePresence>
      {m && (
        <motion.div className="fixed inset-0 z-[35000] flex items-center justify-center bg-black/30 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onPointerDown={(e) => e.stopPropagation()}>
          <motion.div className="acrylic pop rounded-lg w-full max-w-[420px] overflow-hidden text-fg" initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97 }} transition={{ duration: 0.15 }} style={{ background: "var(--menu)" }}>
            <div className="p-5 flex gap-4"><Ic size={32} style={{ color: col }} className="shrink-0" strokeWidth={1.5} /><div><div className="text-base font-semibold mb-1.5">{m.title}</div><div className="text-sm text-fg2 break-words selectable">{m.message}</div></div></div>
            <div className="bg-black/5 dark:bg-white/5 px-5 py-3 flex justify-end gap-2" style={{ background: "var(--hover)" }}>
              {(m.buttons?.length ? m.buttons : [{ label: "OK", primary: true }]).map((b, i) => (
                <button key={i} className={`btn min-w-[88px] ${b.primary ? "btn-accent" : ""}`} onClick={() => { close(); b.onClick?.(); }} autoFocus={b.primary}>{b.label}</button>))}
            </div>
          </motion.div>
        </motion.div>)}
    </AnimatePresence>
  );
}

function Toast({ id }: { id: string }) {
  const n = useOS((s) => s.toasts.find((t) => t.id === id)); const dismiss = useOS((s) => s.dismissToast); const launch = useOS((s) => s.launch);
  useEffect(() => { const t = setTimeout(() => dismiss(id), 6500); return () => clearTimeout(t); }, [id, dismiss]);
  if (!n) return null;
  return (
    <motion.div layout initial={{ x: 380, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 380, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}
      className="acrylic pop rounded-lg w-[360px] max-w-[calc(100vw-16px)] p-3 cursor-default relative group text-fg" onClick={() => { dismiss(id); if (n.appId !== "system") launch(n.appId); }}>
      <div className="flex items-center gap-2 text-xs text-fg2 mb-1.5"><AppIcon id={n.appId} size={16} />{appName(n.appId)}<span className="ml-auto">{timeAgo(n.at)}</span></div>
      <div className="text-sm font-semibold pr-5">{n.title}</div><div className="text-[13px] text-fg2 mt-0.5 line-clamp-3">{n.body}</div>
      <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-hov" onClick={(e) => { e.stopPropagation(); dismiss(id); }} aria-label="Dismiss"><X size={14} /></button>
    </motion.div>
  );
}
export function Toasts() {
  const toasts = useOS((s) => s.toasts); const panel = useOS((s) => s.panel);
  return (
    <div className="fixed right-3 bottom-[60px] z-[25000] flex flex-col gap-2 items-end pointer-events-none [&>*]:pointer-events-auto">
      <AnimatePresence>{panel === "quick" || panel === "notif" ? null : toasts.map((t) => <Toast key={t.id} id={t.id} />)}</AnimatePresence>
    </div>
  );
}
