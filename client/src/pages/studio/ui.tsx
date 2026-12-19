/** Studio shell and small building blocks. */
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3, BookOpen, CalendarDays, Home, Inbox as InboxIcon, Music, Play, Plus, Quote, Settings as SettingsIcon, Users, X,
} from "lucide-react";
import type { Announcement, Comment, Message, Sermon, Teaching, WorshipPrayer } from "@shared/schema";
import { useTheme } from "@/components/ThemeProvider";
import { CREST } from "@/lib/church";
import { EASE } from "@/components/motion";
import { currentUser, signOut, useAdmin, useIsPhone } from "./lib";

type IconType = typeof Home;

function useCounts() {
  const sermons = useAdmin<Sermon[]>("/api/admin/sermons").data?.length;
  const teachings = useAdmin<Teaching[]>("/api/admin/teachings").data?.length;
  const worship = useAdmin<WorshipPrayer[]>("/api/worship-prayer").data?.length;
  const news = useAdmin<Announcement[]>("/api/admin/announcements").data?.length;
  const comments = useAdmin<Comment[]>("/api/admin/comments").data?.filter((c) => !c.approved && !c.rejected).length;
  const inbox = useAdmin<Message[]>("/api/admin/messages").data?.filter((m) => m.status === "unread").length;
  return { sermons, teachings, worship, news, comments, inbox };
}

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

function NavItem({ href, label, icon: Icon, count, loud }: { href: string; label: string; icon: IconType; count?: number; loud?: boolean }) {
  const [location] = useLocation();
  const active = location === href || location.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-9 items-center gap-2.5 rounded-lg px-3 text-[13px] transition-colors ${
        active ? "bg-[var(--o-chip)] font-medium" : "text-[var(--o-mute)] hover:bg-[var(--o-chip)]"
      }`}
    >
      {active && <motion.span layoutId="studio-bar" className="absolute -left-3 bottom-[9px] top-[9px] w-0.5 rounded-sm bg-[#EFC64E]" />}
      <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
      <span>{label}</span>
      {!!count && (
        <span className={`ml-auto rounded-full px-[7px] py-px text-[10px] font-semibold ${loud ? "bg-[#221672] text-[#EFC64E]" : "bg-[var(--o-chip)]"}`}>
          {count}
        </span>
      )}
    </Link>
  );
}

function ThemeButton() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme} className="s-btn w-full !justify-between">
      {theme === "dark" ? "Light mode" : "Dark mode"}
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--o-ember)]" />
    </button>
  );
}

function Sidebar() {
  const counts = useCounts();
  const user = currentUser();
  return (
    <aside className="hide-sm sticky top-0 flex h-screen w-[248px] shrink-0 flex-col gap-6 overflow-y-auto border-r border-[var(--o-line)] bg-[var(--o-bg2)] pb-4 pl-6 pr-3.5 pt-5">
      <Link href="/dashboard" className="flex items-center gap-2.5">
        <img src={CREST} alt="" className="h-[30px] w-[30px]" />
        <span className="flex flex-col leading-tight">
          <span className="text-[13px] font-medium uppercase tracking-[0.08em]">Old Time Power</span>
          <span className="text-[11px] text-[var(--o-faint)]">Studio</span>
        </span>
      </Link>
      <nav aria-label="Content" className="flex flex-col gap-0.5">
        <span className="s-label px-3 pb-2">Content</span>
        <NavItem href="/dashboard" label="Overview" icon={Home} />
        <NavItem href="/sermons" label="Sermons" icon={Play} count={counts.sermons} />
        <NavItem href="/teachings" label="Scripture teachings" icon={BookOpen} count={counts.teachings} />
        <NavItem href="/worship" label="Worship & prayer" icon={Music} count={counts.worship} />
        <NavItem href="/announcements" label="Announcements" icon={CalendarDays} count={counts.news} />
      </nav>
      <nav aria-label="Community" className="flex flex-col gap-0.5">
        <span className="s-label px-3 pb-2">Community</span>
        <NavItem href="/comments" label="Comments" icon={Quote} count={counts.comments} loud />
        <NavItem href="/inbox" label="Prayer & messages" icon={InboxIcon} count={counts.inbox} loud />
        <NavItem href="/subscribers" label="Subscribers" icon={Users} />
        <NavItem href="/analytics" label="Analytics" icon={BarChart3} />
        <NavItem href="/settings" label="Settings" icon={SettingsIcon} />
      </nav>
      <div className="mt-auto flex flex-col gap-3 border-t border-[var(--o-line)] pt-4">
        <ThemeButton />
        {user && (
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#221672] text-xs font-semibold text-[#EFC64E]">{initials(user.username)}</span>
            <span className="flex min-w-0 flex-col text-xs leading-tight">
              <span className="truncate">{user.username}</span>
              <span className="capitalize text-[var(--o-faint)]">{user.role}</span>
            </span>
            <button type="button" onClick={signOut} className="lnk ml-auto text-[11px] text-[var(--o-mute)]">Sign out</button>
          </div>
        )}
      </div>
    </aside>
  );
}

function PhoneNav() {
  const counts = useCounts();
  const [location, navigate] = useLocation();
  const [open, setOpen] = useState(false);
  const tabs: [string, string, IconType, number?][] = [
    ["/dashboard", "Today", Home],
    ["/sermons", "Sermons", Play],
    ["/announcements", "News", CalendarDays],
    ["/comments", "Inbox", InboxIcon, (counts.comments ?? 0) + (counts.inbox ?? 0)],
  ];
  const create: [string, string, IconType][] = [
    ["/sermons/new", "Upload sermon", Play],
    ["/announcements?new", "New announcement", CalendarDays],
    ["/teachings/new", "Write teaching", BookOpen],
    ["/worship?new", "Worship or prayer", Music],
  ];
  const tab = ([href, label, Icon, badge]: [string, string, IconType, number?]) => {
    const active = location.startsWith(href) || (label === "Inbox" && location === "/inbox");
    return (
      <Link key={href} href={href} className={`relative flex flex-1 flex-col items-center gap-1 py-2 text-[10px] ${active ? "text-[var(--o-ink)]" : "text-[var(--o-faint)]"}`}>
        <Icon className="h-5 w-5" strokeWidth={1.6} />
        {label}
        {!!badge && <span className="absolute right-[22%] top-1 rounded-full bg-[#221672] px-1.5 text-[9px] font-semibold text-[#EFC64E]">{badge}</span>}
      </Link>
    );
  };
  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-40 flex items-end bg-[var(--o-scrim)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}>
            <motion.div className="w-full rounded-t-2xl bg-[var(--o-card)] p-4 pb-24" initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }} transition={{ ease: EASE }} onClick={(e) => e.stopPropagation()}>
              {create.map(([href, label, Icon]) => (
                <button key={href} type="button" className="flex w-full items-center gap-3 border-b border-[var(--o-line)] py-3.5 text-left" onClick={() => { setOpen(false); navigate(href); }}>
                  <Icon className="h-4 w-4" strokeWidth={1.6} />
                  <span className="serif text-xl">{label}</span>
                </button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <nav aria-label="Studio" className="fixed inset-x-0 bottom-0 z-50 flex items-center border-t border-[var(--o-line)] bg-[var(--o-bg2)] pb-[env(safe-area-inset-bottom)]">
        {tabs.slice(0, 2).map(tab)}
        <button type="button" aria-label="Create" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="mx-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--o-ember)] text-[var(--o-on-ember)]">
          {open ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
        {tabs.slice(2).map(tab)}
      </nav>
    </>
  );
}

export function Shell({ crumb, title, actions, children, rail, focusRail = false }: { crumb: ReactNode; title: string; actions?: ReactNode; children: ReactNode; rail?: ReactNode; focusRail?: boolean }) {
  const phone = useIsPhone();
  // Below 1181px an open editor replaces the list, so bring its top into view.
  useEffect(() => {
    if (focusRail && window.innerWidth <= 1180) window.scrollTo({ top: 0 });
  }, [focusRail]);
  return (
    <div className="flex min-h-screen bg-[var(--o-bg)] text-[var(--o-ink)]">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[68px] flex-wrap items-center justify-between gap-3 border-b border-[var(--o-line)] px-5 py-4 min-[861px]:px-8">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[11px] text-[var(--o-faint)]">{crumb}</span>
            <h1 className="serif text-[34px] leading-[1.1] min-[861px]:text-[28px]">{title}</h1>
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
        <div className="flex flex-1 flex-col min-[1181px]:flex-row">
          <motion.div className={`${focusRail ? "max-[1180px]:hidden " : ""}min-w-0 flex-1 px-5 pb-28 pt-6 min-[861px]:px-8 min-[861px]:pb-12`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }}>
            {children}
          </motion.div>
          {rail && (
            <aside className="flex flex-col gap-5 border-t border-[var(--o-line)] px-5 pb-28 pt-6 min-[1181px]:w-[360px] min-[1181px]:shrink-0 min-[1181px]:border-l min-[1181px]:border-t-0 min-[861px]:pb-12">
              {rail}
            </aside>
          )}
        </div>
      </main>
      {phone && <PhoneNav />}
    </div>
  );
}

const TONES: Record<string, string> = {
  published: "text-[#3E9B6B] bg-[rgba(62,155,107,0.12)]",
  live: "text-[#3E9B6B] bg-[rgba(62,155,107,0.12)]",
  scheduled: "text-[var(--o-royal-ink)] bg-[rgba(34,22,114,0.16)]",
  pinned: "text-[var(--o-royal-ink)] bg-[rgba(34,22,114,0.16)]",
  draft: "text-[var(--o-mute)] bg-[var(--o-chip)]",
  expired: "text-[var(--o-mute)] bg-[var(--o-chip)]",
  empty: "text-[var(--o-ember-ink)] bg-[rgba(240,86,29,0.12)]",
};

export function Pill({ status, children }: { status: string; children?: ReactNode }) {
  return <span className={`whitespace-nowrap rounded-full px-[9px] py-[3px] text-[11px] font-semibold capitalize ${TONES[status] ?? TONES.draft}`}>{children ?? status}</span>;
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="s-label flex justify-between gap-3">
        {label}
        {hint && <span className="font-normal normal-case tracking-normal">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="nosb inline-flex max-w-full overflow-x-auto rounded-lg border border-[var(--o-line2)]">
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`h-8 whitespace-nowrap px-3 text-xs transition-colors ${value === key ? "bg-[var(--o-inv)] text-[var(--o-inv-ink)]" : "text-[var(--o-mute)]"}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Tabs<T extends string>({ value, options, onChange }: { value: T; options: readonly (readonly [T, string, number?])[]; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="nosb flex gap-[22px] overflow-x-auto border-b border-[var(--o-line)]">
      {options.map(([key, text, count]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} onClick={() => onChange(key)} className={`relative flex items-center gap-1.5 whitespace-nowrap pb-3 pt-1 text-[13px] ${value === key ? "" : "text-[var(--o-mute)]"}`}>
          {text}
          {count !== undefined && <span className="text-[11px] text-[var(--o-faint)]">{count}</span>}
          {value === key && <motion.span layoutId="studio-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--o-ember)]" />}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center justify-between gap-3.5 rounded-[10px] border border-[var(--o-line)] px-3.5 py-3 text-left text-[13px]">
      <span className="flex flex-col leading-snug">
        {label}
        {hint && <span className="text-[11px] text-[var(--o-faint)]">{hint}</span>}
      </span>
      <span className={`flex h-5 w-9 shrink-0 rounded-full p-0.5 transition-colors ${on ? "justify-end bg-[var(--o-ember)]" : "justify-start bg-[var(--o-line2)]"}`}>
        <motion.span layout className="h-4 w-4 rounded-full bg-[#F3EBE2]" />
      </span>
    </button>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="serif px-4 py-10 text-center text-[22px] text-[var(--o-mute)]">{children}</p>;
}

/** One page of a list. Returns to the first page when `resetKey` (the filters) changes. */
export function usePaged<T>(items: T[], resetKey: string, size = 20) {
  const [at, setAt] = useState({ key: resetKey, page: 0 });
  const last = Math.max(0, Math.ceil(items.length / size) - 1);
  // Deleting the only row of the last page must not leave the list empty.
  const page = at.key === resetKey ? Math.min(at.page, last) : 0;
  const go = (next: number) => {
    setAt({ key: resetKey, page: next });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return { rows: items.slice(page * size, (page + 1) * size), page, pages: last + 1, size, total: items.length, go };
}

export function Pager({ page, pages, size, total, go }: Omit<ReturnType<typeof usePaged>, "rows">) {
  if (pages < 2) return null;
  // First, last, and the pages around the current one; 0 marks a gap.
  const shown = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page - 1) <= 1);
  const slots = shown.flatMap((n, i) => (i && n - shown[i - 1] > 1 ? [0, n] : [n]));
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 pt-4">
      <span className="text-xs tabular-nums text-[var(--o-faint)]">
        {page * size + 1}–{Math.min(total, (page + 1) * size)} of {total}
      </span>
      <span className="flex items-center gap-1">
        <button type="button" className="s-btn" disabled={page === 0} onClick={() => go(page - 1)}>Previous</button>
        {slots.map((n, i) =>
          n ? (
            <button key={n} type="button" aria-current={n === page + 1 ? "page" : undefined} onClick={() => go(n - 1)} className={`s-btn hide-sm min-w-[34px] tabular-nums ${n === page + 1 ? "!border-[var(--o-ink)] bg-[var(--o-chip)]" : ""}`}>
              {n}
            </button>
          ) : (
            <span key={`gap${i}`} className="hide-sm px-1 text-[var(--o-faint)]">…</span>
          ),
        )}
        <button type="button" className="s-btn" disabled={page === pages - 1} onClick={() => go(page + 1)}>Next</button>
      </span>
    </nav>
  );
}
