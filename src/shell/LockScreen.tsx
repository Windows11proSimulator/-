import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Accessibility, ArrowRight, Eye, EyeOff, Moon, Power, RotateCw, ZoomIn, Contrast, Type } from "lucide-react";
import { useOS } from "../os/store";
import { useSettings } from "../os/settings";
import { useNow, useWallpaperCss, NetIcon, BatteryIcon } from "../os/hooks";
import { Avatar } from "../os/icons";

function PowerMenu({ up = true }: { up?: boolean }) {
  const [open, setOpen] = useState(false); const power = useOS((s) => s.power);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="w-10 h-10 rounded-md flex items-center justify-center hover:bg-white/15 text-white" aria-label="Power"><Power size={18} /></button>
      {open && (<><div className="fixed inset-0" onClick={() => setOpen(false)} />
        <div className={`menu absolute right-0 ${up ? "bottom-12" : "top-12"} z-10 text-fg`} style={{ minWidth: 170 }}>
          {[["Sleep", Moon, "sleep"], ["Shut down", Power, "shutdown"], ["Restart", RotateCw, "restart"]].map(([l, I, k]: any) => (
            <div key={k} className="menu-item cursor-default" onClick={() => power(k)}><I size={16} />{l}</div>))}
        </div></>)}
    </div>
  );
}
function AccessMenu() {
  const [open, setOpen] = useState(false); const s = useSettings();
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="w-10 h-10 rounded-md flex items-center justify-center hover:bg-white/15 text-white" aria-label="Accessibility"><Accessibility size={18} /></button>
      {open && (<><div className="fixed inset-0" onClick={() => setOpen(false)} />
        <div className="menu absolute right-0 bottom-12 z-10 text-fg" style={{ minWidth: 220 }}>
          <div className="menu-item" onClick={() => s.update_({ magnifier: !s.magnifier })}><ZoomIn size={16} />Magnifier<span className="ml-auto text-xs text-fg2">{s.magnifier ? "On" : "Off"}</span></div>
          <div className="menu-item" onClick={() => s.update_({ highContrast: !s.highContrast })}><Contrast size={16} />High contrast<span className="ml-auto text-xs text-fg2">{s.highContrast ? "On" : "Off"}</span></div>
          <div className="menu-item" onClick={() => s.update_({ textScale: s.textScale >= 130 ? 100 : s.textScale + 15 })}><Type size={16} />Larger text<span className="ml-auto text-xs text-fg2">{s.textScale}%</span></div>
        </div></>)}
    </div>
  );
}

function LockPane() {
  const now = useNow(1000); const hour24 = useSettings((s) => s.hour24); const setPhase = useOS((s) => s.setPhase);
  const t = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: !hour24 }).replace(/\s?[AP]M/i, "");
  const unlock = () => setPhase("signin");
  useEffect(() => { const k = (e: KeyboardEvent) => { if (!e.repeat) unlock(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []); // eslint-disable-line
  const touch = useRef<number | null>(null);
  return (
    <motion.div className="absolute inset-0 text-white cursor-default" initial={{ y: 0, opacity: 1 }} exit={{ y: "-100%", opacity: 0.6 }} transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
      onClick={unlock} onPointerDown={(e) => (touch.current = e.clientY)} onPointerUp={(e) => { if (touch.current !== null && touch.current - e.clientY > 40) unlock(); touch.current = null; }}>
      <div className="absolute inset-x-0 top-[12%] text-center" style={{ textShadow: "0 2px 20px rgba(0,0,0,.35)" }}>
        <div className="font-light leading-none tracking-tight" style={{ fontSize: "clamp(72px, 15vw, 150px)" }}>{t}</div>
        <div className="mt-3 text-xl sm:text-2xl font-medium">{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</div>
      </div>
      <div className="absolute bottom-24 inset-x-0 text-center text-sm text-white/80 animate-pulse">Click, press any key or swipe up to unlock</div>
      <div className="absolute right-4 bottom-4 flex items-center gap-3 px-2 py-1" onClick={(e) => e.stopPropagation()}>
        <NetIcon size={18} /><BatteryIcon size={20} />
        <AccessMenu /><PowerMenu />
      </div>
    </motion.div>
  );
}

function SignInPane() {
  const s = useSettings(); const signIn = useOS((x) => x.signIn); const lock = useOS((x) => x.setPhase);
  const [who, setWho] = useState<"user" | "guest">("user"); const [pw, setPw] = useState(""); const [show, setShow] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [shake, setShake] = useState(0);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { inp.current?.focus(); }, [who]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") lock("lock"); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [lock]);
  const needsPw = who === "user" && !!s.password;
  const submit = () => {
    if (busy) return;
    if (needsPw && pw !== s.password) { setErr("The password is incorrect. Try again."); setShake((x) => x + 1); setPw(""); return; }
    setBusy(true); setTimeout(() => { signIn(who); }, 900);
  };
  const name = who === "guest" ? "Guest" : s.userName;
  return (
    <motion.div className="absolute inset-0 text-white flex flex-col items-center justify-center" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      {busy ? (
        <div className="flex flex-col items-center gap-5">
          <Avatar avatar={who === "guest" ? "grad:5" : s.avatar} size={160} /><div className="text-3xl font-semibold">{name}</div>
          <div className="spinner" style={{ width: 28, height: 28 }} /><div className="text-base">Welcome</div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 w-full max-w-xs px-4">
          <div className="rounded-full shadow-2xl"><Avatar avatar={who === "guest" ? "grad:5" : s.avatar} size={176} /></div>
          <div className="text-3xl font-semibold mb-1" style={{ textShadow: "0 2px 10px rgba(0,0,0,.3)" }}>{name}</div>
          {needsPw || who === "user" ? (
            <div key={shake} className={`w-full ${shake ? "shake" : ""}`}>
              <div className="relative flex">
                <input ref={inp} type={show ? "text" : "password"} value={pw} onChange={(e) => { setPw(e.target.value); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && submit()} placeholder={s.password ? "Password" : "Password (none set — just sign in)"}
                  className="w-full h-10 rounded-md bg-white/20 border border-white/30 border-b-white/70 placeholder:text-white/70 px-3 pr-20 outline-none focus:bg-black/40 text-white backdrop-blur-xl" />
                <button onClick={() => setShow(!show)} className="absolute right-10 top-0 h-10 w-9 flex items-center justify-center text-white/80 hover:text-white" aria-label="Show password" onMouseDown={(e) => e.preventDefault()}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
                <button onClick={submit} className="absolute right-0 top-0 h-10 w-10 flex items-center justify-center text-white/90 hover:bg-white/20 rounded-r-md" aria-label="Sign in"><ArrowRight size={18} /></button>
              </div>
              {err && <div className="text-sm mt-2 text-center">{err}</div>}
              {!err && s.password === "" && <div className="text-xs mt-2 text-center text-white/70">Demo account · set a password in Settings › Accounts</div>}
            </div>
          ) : null}
          {who === "guest" && <button onClick={submit} className="mt-2 px-8 h-9 rounded-md bg-white/20 hover:bg-white/30 border border-white/30 backdrop-blur-xl">Sign in as Guest</button>}
          {who === "user" && <button onClick={submit} className="mt-1 px-8 h-9 rounded-md bg-[var(--accent)] hover:brightness-110 text-[var(--accent-fg)]">Sign in</button>}
        </div>
      )}
      {!busy && (
        <div className="absolute left-4 bottom-4 flex flex-col gap-1">
          {([["user", s.userName, s.avatar], ["guest", "Guest", "grad:5"]] as const).map(([k, n, av]) => (
            <button key={k} onClick={() => { setWho(k); setPw(""); setErr(""); }} className={`flex items-center gap-3 px-3 py-2 rounded-md text-left hover:bg-white/15 ${who === k ? "bg-white/15" : ""}`}>
              <Avatar avatar={av} size={32} /><span className="text-sm">{n}</span></button>))}
        </div>
      )}
      <div className="absolute right-4 bottom-4 flex items-center gap-3 px-2 py-1"><NetIcon size={18} /><BatteryIcon size={20} /><AccessMenu /><PowerMenu /></div>
    </motion.div>
  );
}

export function LockScreen() {
  const phase = useOS((s) => s.phase); const css = useWallpaperCss("lock");
  return (
    <motion.div className="fixed inset-0 z-[60000] overflow-hidden bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.45 }}>
      <div className="absolute inset-0 transition-all duration-500" style={{ background: css, filter: phase === "signin" ? "blur(28px) brightness(.75)" : "none", transform: phase === "signin" ? "scale(1.1)" : "none" }} />
      <AnimatePresence mode="popLayout">{phase === "lock" ? <LockPane key="l" /> : <SignInPane key="s" />}</AnimatePresence>
    </motion.div>
  );
}
