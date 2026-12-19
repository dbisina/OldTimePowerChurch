import { Link } from "wouter";
import { Eyebrow, Logo, SignupForm } from "@/components/site";
import { Stagger, StaggerItem } from "@/components/motion";
import { CHURCH, GATHERINGS, clockLabel } from "@/lib/church";

const EXPLORE = [
  { label: "Sermons", href: "/sermons" },
  { label: "Scripture", href: "/scripture" },
  { label: "About", href: "/about" },
  { label: "Announcements", href: "/announcements" },
  { label: "Contact & prayer", href: "/contact" },
];

export function Footer() {
  return (
    <footer className="px-page flex flex-col gap-20 pt-24 pb-8 border-t border-[var(--o-line)]">
      <Stagger className="grid gap-10 grid-cols-1 min-[861px]:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
        <StaggerItem className="flex flex-col gap-5 max-w-[420px]">
          <Eyebrow label="Stay close" />
          <p className="serif m-0 text-[28px] leading-[1.15]">
            Receive each week’s word, and the passages behind it, by email.
          </p>
          <SignupForm />
        </StaggerItem>
        <StaggerItem className="flex flex-col gap-3 text-[13px]">
          <Eyebrow label="Gatherings" />
          {GATHERINGS.map((g) => (
            <span key={g.key}>
              {g.day} {clockLabel(g.hour, g.minute)}
              <br />
              <span className="text-[var(--o-mute)]">{g.name}</span>
            </span>
          ))}
        </StaggerItem>
        <StaggerItem className="flex flex-col items-start gap-2.5 text-[13px]">
          <Eyebrow label="Explore" />
          {EXPLORE.map((l) => (
            <Link key={l.href} href={l.href} className="lnk">
              {l.label}
            </Link>
          ))}
        </StaggerItem>
        <StaggerItem className="flex flex-col items-start gap-2.5 text-[13px]">
          <Eyebrow label="Visit" />
          <span className="text-[var(--o-mute)] leading-relaxed">
            {CHURCH.city}
            <br />
            {CHURCH.country}
          </span>
          <a className="lnk" href={CHURCH.facebook} target="_blank" rel="noreferrer">
            Facebook
          </a>
          <a className="lnk" href={CHURCH.telegram} target="_blank" rel="noreferrer">
            Telegram
          </a>
        </StaggerItem>
      </Stagger>
      <div className="stack-sm flex justify-between items-end gap-4 border-t border-[var(--o-line)] pt-[18px] text-[11px] text-[var(--o-faint)]">
        <span className="text-[var(--o-ink)]">
          <Logo />
        </span>
        <span>
          © {new Date().getFullYear()} {CHURCH.name} · {CHURCH.tagline}
        </span>
        <span>Scripture: KJV &amp; WEB, public domain</span>
      </div>
    </footer>
  );
}
