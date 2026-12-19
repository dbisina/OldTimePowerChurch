import { useEffect, useState, type FormEvent } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CREST, img } from "@/lib/church";
import { EASE } from "@/components/motion";
import { Field } from "./ui";
import { send, type AdminUser } from "./lib";

export default function Login() {
  const [, navigate] = useLocation();
  const [setup, setSetup] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (localStorage.getItem("adminToken")) return navigate("/dashboard", { replace: true });
    fetch("/api/auth/setup")
      .then((r) => r.json())
      .then((d: { needsSetup?: boolean }) => setSetup(!!d.needsSetup))
      .catch(() => {});
  }, [navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      // Not through send(): a wrong password is a 401 that must stay on this page.
      const res = await fetch(setup ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(setup ? { username, email, password } : { email, password }),
      });
      const data = (await res.json()) as { token?: string; user?: AdminUser; error?: string };
      if (!res.ok || !data.token) throw new Error(data.error || "Check your email and password.");
      localStorage.setItem("adminToken", data.token);
      localStorage.setItem("adminUser", JSON.stringify(data.user));
      navigate("/dashboard");
    } catch (error) {
      toast({ title: "Could not sign in", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid min-h-svh bg-[var(--o-bg)] text-[var(--o-ink)] min-[861px]:grid-cols-2">
      <div className="relative h-[220px] overflow-hidden min-[861px]:h-auto">
        <motion.img src={img("candles")} alt="" className="absolute inset-0 h-full w-full object-cover" initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 1.8, ease: EASE }} />
        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(12,10,9,0.9)] to-[rgba(12,10,9,0.2)]" />
        <motion.blockquote className="serif absolute bottom-6 left-6 right-6 max-w-[520px] text-[22px] leading-snug text-[#F3EBE2] min-[861px]:bottom-12 min-[861px]:left-12 min-[861px]:text-[34px]" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.8, ease: EASE }}>
          The fire shall ever be burning upon the altar; it shall never go out.
          <cite className="mt-3 block text-[11px] font-medium not-italic uppercase tracking-[0.1em] opacity-70">Leviticus 6:13</cite>
        </motion.blockquote>
      </div>
      <motion.form onSubmit={submit} className="mx-auto flex w-full max-w-[380px] flex-col justify-center gap-4 px-5 py-10" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
        <img src={CREST} alt="" className="h-11 w-11" />
        <div>
          <h1 className="serif text-[34px] leading-tight">{setup ? "Create the first account" : "Sign in to the Studio"}</h1>
          <p className="mt-1 text-[13px] text-[var(--o-mute)]">{setup ? "This account becomes the administrator." : "By invitation only. Ask an administrator for access."}</p>
        </div>
        {setup && (
          <Field label="Your name">
            <input className="s-input" required value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="name" />
          </Field>
        )}
        <Field label="Email">
          <input className="s-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Field label="Password">
          <span className="relative">
            <input className="s-input !pr-10" type={show ? "text" : "password"} required minLength={setup ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={setup ? "new-password" : "current-password"} />
            <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--o-faint)]">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </Field>
        <button type="submit" disabled={busy} className="s-btn s-primary !h-11 !text-[13px]">
          {busy ? "One moment…" : setup ? "Create account" : "Sign in"}
        </button>
      </motion.form>
    </main>
  );
}
