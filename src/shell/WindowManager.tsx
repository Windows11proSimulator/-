import { AnimatePresence, motion } from "framer-motion";
import { useShallow } from "zustand/react/shallow";
import { useOS } from "../os/store";
import { WindowFrame } from "./WindowFrame";

export function WindowManager() {
  const ids = useOS(useShallow((s) => Object.keys(s.windows)));
  const prev = useOS((s) => s.snapPreview);
  return (
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 10 }}>
      <AnimatePresence>{ids.map((id) => <WindowFrame key={id} id={id} />)}</AnimatePresence>
      <AnimatePresence>
        {prev && (
          <motion.div key="snap" initial={{ opacity: 0 }} animate={{ opacity: 1, left: prev.x + 6, top: prev.y + 6, width: prev.w - 12, height: prev.h - 12 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}
            className="absolute rounded-lg acrylic" style={{ zIndex: 9000, borderColor: "var(--accent)", background: "color-mix(in srgb, var(--accent) 22%, transparent)" }} />
        )}
      </AnimatePresence>
    </div>
  );
}
