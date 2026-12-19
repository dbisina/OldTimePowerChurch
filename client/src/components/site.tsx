/** Small pieces that repeat across the public pages. */
import { useId, useState, type ReactNode } from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { CREST } from "@/lib/church";
import { useToast } from "@/hooks/use-toast";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <img src={CREST} alt="" className="w-7 h-7 object-contain" />
      <span className="font-light text-[17px] tracking-[0.16em] uppercase leading-none whitespace-nowrap">
        Old Time Power
      </span>
    </span>
  );
}

export function Eyebrow({ label, sub, className }: { label: string; sub?: ReactNode; className?: string }) {
  return (
    <span className={`eyebrow ${className ?? ""}`}>
      {label}
      {sub !== undefined && <small>{sub}</small>}
    </span>
  );
}

export function SectionHead({
  label,
  sub,
  title,
  id,
  align = "left",
}: {
  label: string;
  sub?: ReactNode;
  title: ReactNode;
  id?: string;
  align?: "left" | "right";
}) {
  return (
    <div className="gx">
      <Eyebrow label={label} sub={sub} />
      <h2 id={id} className={`h-section m-0 ${align === "right" ? "min-[861px]:text-right" : ""}`}>
        {title}
      </h2>
    </div>
  );
}

export function Arrow() {
  return <ArrowUpRight aria-hidden="true" size={14} strokeWidth={1.6} className="shrink-0" />;
}

export function PlayDot({ size = 44 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full bg-[#F3EBE2] text-[#0C0A09] shrink-0 transition-transform duration-300 group-hover:scale-110"
      style={{ width: size, height: size }}
    >
      <Play aria-hidden="true" size={Math.round(size * 0.34)} fill="currentColor" strokeWidth={0} />
    </span>
  );
}

export function Pager({
  index,
  total,
  onChange,
  className,
}: {
  index: number;
  total: number;
  onChange: (next: number) => void;
  className?: string;
}) {
  if (total < 2) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <div className={`flex w-full items-center justify-between gap-5 ${className ?? ""}`}>
      <button type="button" className="chip-text !text-lg min-h-11" onClick={() => onChange((index + total - 1) % total)}>
        (prev)
      </button>
      <div className="flex items-center gap-3.5">
        <span className="serif text-3xl leading-none tabular-nums">{pad(index + 1)}</span>
        <span className="serif text-base">– {pad(total)}</span>
        <span aria-hidden="true" className="flex gap-1 ml-1.5">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className="h-1.5 rounded-[3px] bg-current transition-all duration-300"
              style={{ width: i === index ? 14 : 6, opacity: i === index ? 1 : 0.35 }}
            />
          ))}
        </span>
      </div>
      <button type="button" className="chip-text !text-lg min-h-11" onClick={() => onChange((index + 1) % total)}>
        (next)
      </button>
    </div>
  );
}

/** Email signup used by the footer, the verse band and the announcements page. */
export function SignupForm({
  tag,
  cta = "(get the word by email)",
  askName = false,
}: {
  tag?: string;
  cta?: string;
  askName?: boolean;
}) {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || email.split("@")[0], email, tag }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: "You are on the list", description: "The next word will reach you by email." });
      setEmail("");
      setName("");
    } catch (error) {
      toast({
        title: "Could not sign you up",
        description: error instanceof Error && error.message ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 w-full">
      {askName && (
        <input
          aria-label="Your name"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="input"
          required
        />
      )}
      <div className="flex items-center gap-3 flex-wrap border-b border-[var(--o-line2)] pb-1">
        <label htmlFor={id} className="sr-only">
          Email address
        </label>
        <input
          id={id}
          type="email"
          required
          placeholder="Your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 min-w-[140px] bg-transparent border-0 py-3 text-sm outline-none"
        />
        <button type="submit" disabled={busy} className="chip !text-[15px] disabled:opacity-60">
          {busy ? "(sending…)" : cta}
        </button>
      </div>
    </form>
  );
}
