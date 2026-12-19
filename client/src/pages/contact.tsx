import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";
import { Collapse, EASE, Headline, Reveal, Stagger, StaggerItem, Swap, Unveil } from "@/components/motion";
import { useGatherings, useNextGathering, useSiteSettings } from "@/lib/content";
import { CHURCH, clockLabel, img } from "@/lib/church";

const REASONS = [
  { id: "visit", label: "Plan a visit", message: "Anything we should know before you come?", button: "Tell us you are coming" },
  { id: "prayer", label: "Ask for prayer", message: "How can we pray with you?", button: "Send my prayer request" },
  { id: "other", label: "Something else", message: "Your message", button: "Send message" },
] as const;
type Reason = (typeof REASONS)[number]["id"];

const EMPTY = { name: "", email: "", phone: "", gathering: "sun", message: "", isPrivate: false };

export default function ContactPage() {
  const gatherings = useGatherings();
  const next = useNextGathering();
  const { data: site } = useSiteSettings();
  const [reason, setReason] = useState<Reason>("visit");
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const current = REASONS.find((r) => r.id === reason)!;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason,
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          gathering: reason === "visit" ? form.gathering : null,
          message: form.message,
          isPrivate: reason === "prayer" && form.isPrivate,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setState("sent");
      setForm(EMPTY);
    } catch (e) {
      setState("idle");
      setError(e instanceof Error && e.message ? e.message : "Your message was not sent. Please try again.");
    }
  };

  const details: { label: string; body: React.ReactNode }[] = [
    {
      label: "Where",
      body: (
        <>
          {site?.address || `${CHURCH.city}, ${CHURCH.country}`}
          <br />
          <a
            className="chip-text !text-sm"
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${CHURCH.name} ${site?.address || CHURCH.city}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            (open in maps)
          </a>
        </>
      ),
    },
    {
      label: "When",
      body: (
        <>
          {next.day} {next.time}, {next.name}
          <br />
          <span className="text-[var(--o-mute)] tabular-nums">
            in {next.days > 0 && `${next.days}d `}{next.hours}h {next.mins}m
          </span>
        </>
      ),
    },
    {
      label: "Follow",
      body: (
        <span className="flex gap-4">
          <a className="lnk underline underline-offset-4" href={CHURCH.facebook} target="_blank" rel="noreferrer">Facebook</a>
          <a className="lnk underline underline-offset-4" href={CHURCH.telegram} target="_blank" rel="noreferrer">Telegram</a>
        </span>
      ),
    },
    ...(site?.email || site?.phone
      ? [
          {
            label: "Reach us",
            body: (
              <span className="flex flex-col">
                {site.email && <a className="lnk" href={`mailto:${site.email}`}>{site.email}</a>}
                {site.phone && <a className="lnk" href={`tel:${site.phone.replace(/\s/g, "")}`}>{site.phone}</a>}
              </span>
            ),
          },
        ]
      : []),
  ];

  return (
    <main className="px-page pt-14 pb-[110px]">
      <div className="grid gap-16 items-start grid-cols-1 min-[861px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-4">
            <span className="eyebrow">Contact &amp; prayer</span>
            <Headline text="Come as you are." className="serif m-0 text-[clamp(52px,6.4vw,100px)] leading-[0.98] tracking-[-0.02em]" />
          </div>
          <Unveil src={img("candles")} alt="Candles burning in a dark church" className="arch aspect-[4/5] max-w-[360px]" />
          <Stagger className="g2 !gap-6">
            {details.map((d) => (
              <StaggerItem key={d.label} className="flex flex-col gap-2 border-t border-[var(--o-line2)] pt-3">
                <span className="eyebrow">{d.label}</span>
                <span className="text-sm leading-relaxed">{d.body}</span>
              </StaggerItem>
            ))}
          </Stagger>
        </div>

        <Reveal delay={0.15}>
          <Swap id={state === "sent" ? "sent" : "form"}>
            {state === "sent" ? (
              <div role="status" className="flex flex-col items-start gap-6 border border-[var(--o-line2)] bg-[var(--o-card)] p-10">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.2 }} className="w-14 h-14 rounded-full bg-[var(--o-ember)] text-[var(--o-on-ember)] flex items-center justify-center">
                  <Check size={26} />
                </motion.span>
                <h2 className="h-section m-0">Thank you. We have it.</h2>
                <p className="m-0 text-[var(--o-mute)] leading-relaxed">Someone from the church will read your message and get back to you.</p>
                <button type="button" className="chip" onClick={() => setState("idle")}>(send another)</button>
              </div>
            ) : (
              <form onSubmit={submit} className="flex flex-col gap-5 border border-[var(--o-line2)] bg-[var(--o-card)] p-6 min-[861px]:p-10">
                <fieldset className="border-0 p-0 m-0 flex flex-wrap gap-2">
                  <legend className="eyebrow mb-3">I would like to</legend>
                  {REASONS.map((r) => (
                    <label key={r.id} className={`pill has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--o-ember)] ${reason === r.id ? "pill-active" : ""}`}>
                      <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} className="sr-only" />
                      {r.label}
                    </label>
                  ))}
                </fieldset>
                <label className="field">
                  <span>Your name</span>
                  <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <div className="g2 !gap-4">
                  <label className="field">
                    <span>Email</span>
                    <input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </label>
                  <label className="field">
                    <span>Phone (optional)</span>
                    <input className="input" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </label>
                </div>
                <Collapse open={reason === "visit"}>
                  <label className="field">
                    <span>Which gathering?</span>
                    <select className="input" value={form.gathering} onChange={(e) => setForm({ ...form, gathering: e.target.value })}>
                      {gatherings.map((g) => (
                        <option key={g.key} value={g.key}>
                          {g.day} {clockLabel(g.hour, g.minute)} · {g.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </Collapse>
                <label className="field">
                  <span>{current.message}</span>
                  <textarea className="input resize-y" rows={5} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </label>
                <Collapse open={reason === "prayer"}>
                  <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-[var(--o-ember)]" checked={form.isPrivate} onChange={(e) => setForm({ ...form, isPrivate: e.target.checked })} />
                    Keep this private to the pastors
                  </label>
                </Collapse>
                <AnimatePresence>
                  {error && (
                    <motion.p role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ ease: EASE }} className="m-0 text-sm text-[var(--o-ember-ink)]">
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>
                <button type="submit" disabled={state === "sending"} className="btn-ember !py-4">
                  {state === "sending" ? "Sending…" : current.button}
                </button>
                <p className="m-0 text-xs text-[var(--o-faint)]">
                  If you or someone near you is in immediate danger, please call your local emergency services first.
                </p>
              </form>
            )}
          </Swap>
        </Reveal>
      </div>
    </main>
  );
}
