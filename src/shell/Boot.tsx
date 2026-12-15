import { useEffect } from "react";
import { Power } from "lucide-react";
import { useOS } from "../os/store";
import { useSettings } from "../os/settings";
import { WinLogo } from "../os/icons";

export function Boot() {
  const setPhase = useOS((s) => s.setPhase);
  useEffect(() => {
    const { bootAnim, visited, update_ } = useSettings.getState();
    const dur = !bootAnim ? 350 : visited ? 1700 : 3800;
    let done = false;
    const go = () => { if (done) return; done = true; update_({ visited: true }); setPhase("lock"); };
    const t = setTimeout(go, dur);
    const skip = () => { if (visited) go(); };
    window.addEventListener("keydown", skip); window.addEventListener("pointerdown", skip);
    return () => { clearTimeout(t); window.removeEventListener("keydown", skip); window.removeEventListener("pointerdown", skip); };
  }, [setPhase]);
  return (
    <div className="fixed inset-0 z-[70000] bg-black flex flex-col items-center justify-center select-none">
      <style>{`@keyframes orbit{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}@keyframes logoin{0%{opacity:0;transform:scale(.85)}100%{opacity:1;transform:scale(1)}}`}</style>
      <div style={{ animation: "logoin 1.1s ease-out both", filter: "drop-shadow(0 0 24px rgba(0,120,215,.55))" }}><WinLogo size={96} /></div>
      <div className="relative w-9 h-9 mt-24">
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className="absolute inset-0" style={{ animation: "orbit 2.1s cubic-bezier(.35,.1,.65,.9) infinite", animationDelay: `${i * 0.14}s`, opacity: 0 }}>
            <span className="absolute left-1/2 top-0 -ml-[3px] w-[6px] h-[6px] rounded-full bg-white" style={{ opacity: 1 }} />
          </span>
        ))}
      </div>
      <div className="absolute bottom-8 text-[11px] text-white/35">Simulated boot — runs only inside your browser</div>
    </div>
  );
}

export function PowerScreen() {
  const phase = useOS((s) => s.phase); const setPhase = useOS((s) => s.setPhase);
  useEffect(() => {
    if (phase !== "sleep") return;
    const wake = () => setPhase("lock");
    const t = setTimeout(() => { window.addEventListener("pointerdown", wake); window.addEventListener("keydown", wake); window.addEventListener("pointermove", wake); }, 600);
    return () => { clearTimeout(t); window.removeEventListener("pointerdown", wake); window.removeEventListener("keydown", wake); window.removeEventListener("pointermove", wake); };
  }, [phase, setPhase]);
  if (phase === "sleep") return <div className="fixed inset-0 z-[70000] bg-black cursor-none" />;
  if (phase === "restarting") return (
    <div className="fixed inset-0 z-[70000] bg-black flex flex-col items-center justify-center gap-6 text-white"><div className="spinner" style={{ width: 36, height: 36 }} /><div className="text-lg">Restarting</div></div>
  );
  return (
    <div className="fixed inset-0 z-[70000] bg-black flex flex-col items-center justify-center gap-4 text-white/80">
      <button onClick={() => setPhase("boot")} className="w-16 h-16 rounded-full border border-white/30 flex items-center justify-center hover:bg-white/10 active:scale-95 transition" aria-label="Power on"><Power size={26} /></button>
      <div className="text-sm">The simulated PC is turned off. Press to power on.</div>
    </div>
  );
}
