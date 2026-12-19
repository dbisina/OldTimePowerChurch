import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { BookOpen, Plus, Settings, Users, BarChart3, Inbox } from "lucide-react";
import type { Announcement, Message, Sermon, Subscriber, Teaching } from "@shared/schema";
import { useNextGathering } from "@/lib/content";
import { clockLabel } from "@/lib/church";
import { Stagger, StaggerItem } from "@/components/motion";
import { Pill, Shell } from "./ui";
import { act, currentUser, send, shortDate, useAdmin, useIsPhone } from "./lib";
import type { AdminComment } from "./Comments";

interface Analytics {
  viewsByDay: { date: string; views: number }[];
}

const DAY = 86_400_000;

/** How many items fell on each of the last seven days. */
function lastWeek(dates: (string | Date | null)[]): number[] {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const from = +start - (6 - i) * DAY;
    return dates.filter((d) => d && +new Date(d) >= from && +new Date(d) < from + DAY).length;
  });
}

function Stat({ label, value, note, bars }: { label: string; value: number; note: string; bars?: number[] }) {
  const max = Math.max(1, ...(bars ?? []));
  return (
    <div className="s-card flex h-full flex-col gap-2.5 p-4">
      <span className="s-label">{label}</span>
      <div className="flex items-end justify-between gap-2.5">
        <span className="serif text-[40px] leading-none">{value.toLocaleString()}</span>
        {bars && (
          <span aria-hidden className="flex h-10 items-end gap-[3px]">
            {bars.map((v, i) => (
              <motion.span key={i} className="w-1.5 rounded-sm bg-[var(--o-ember)]" initial={{ height: 4 }} animate={{ height: (v / max) * 36 + 4 }} transition={{ delay: i * 0.05 }} />
            ))}
          </span>
        )}
      </div>
      <span className="text-xs text-[var(--o-mute)]">{note}</span>
    </div>
  );
}

export default function Overview() {
  const phone = useIsPhone();
  const [, navigate] = useLocation();
  const next = useNextGathering();
  const sermons = useAdmin<Sermon[]>("/api/admin/sermons").data ?? [];
  const teachings = useAdmin<Teaching[]>("/api/admin/teachings").data ?? [];
  const news = useAdmin<Announcement[]>("/api/admin/announcements").data ?? [];
  const subscribers = useAdmin<Subscriber[]>("/api/admin/subscribers").data ?? [];
  const messages = useAdmin<Message[]>("/api/admin/messages").data ?? [];
  const comments = useAdmin<AdminComment[]>("/api/admin/comments").data ?? [];
  const analytics = useAdmin<Analytics>("/api/admin/analytics").data;

  const pending = comments.filter((c) => !c.approved && !c.rejected);
  const user = currentUser();
  const hour = new Date().getHours();
  const greeting = `Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}${user ? `, ${user.username}` : ""}`;

  const newSubs = lastWeek(subscribers.map((s) => s.subscribedAt));
  const requests = messages.filter((m) => m.reason === "prayer");
  const unread = requests.filter((m) => m.status === "unread").length;

  const todo: { text: string; action: string; run: () => void }[] = [];
  for (const s of sermons.filter((s) => !s.scriptures?.filter(Boolean).length).slice(0, 2))
    todo.push({ text: `“${s.title}” has no scripture linked`, action: "Add passages", run: () => navigate(`/sermons/${s.id}`) });
  for (const s of sermons.filter((s) => !s.outline).slice(0, 2))
    todo.push({ text: `“${s.title}” is missing an outline`, action: "Upload outline", run: () => navigate(`/sermons/${s.id}`) });
  for (const a of news) {
    if (!a.expiresAt) continue;
    const days = Math.ceil((+new Date(a.expiresAt) - Date.now()) / DAY);
    if (days < 0 || days > 4) continue;
    const later = new Date(+new Date(a.expiresAt) + 7 * DAY);
    todo.push({
      text: `${a.title} expires ${days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`}`,
      action: "Extend a week",
      run: () => void act(() => send("PUT", `/api/admin/announcements/${a.id}`, { expiresAt: later }), "Extended by a week"),
    });
  }

  const week = ([["sun", 0], ["tue", 2], ["fri", 5]] as const)
    .map(([key, weekday]) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + ((weekday - date.getDay() + 7) % 7));
      const sermon = sermons.find((s) => s.serviceDay === key && new Date(s.date).toDateString() === date.toDateString());
      return { key, date, sermon };
    })
    .sort((a, b) => +a.date - +b.date);

  const moderate = (id: string, status: "approved" | "rejected") =>
    act(() => send("PUT", `/api/admin/comments/${id}`, { status }), status === "approved" ? "Comment approved" : "Comment hidden");

  const phoneLinks = [
    ["/subscribers", "Subscribers", Users],
    ["/inbox", "Requests", Inbox],
    ["/analytics", "Analytics", BarChart3],
    ["/settings", "Settings", Settings],
  ] as const;

  return (
    <Shell
      crumb={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
      title={phone ? "Today" : greeting}
      actions={
        !phone && (
          <>
            <Link href="/teachings/new" className="s-btn"><BookOpen className="h-3.5 w-3.5" /> New teaching</Link>
            <Link href="/sermons/new" className="s-btn s-primary"><Plus className="h-3.5 w-3.5" /> New sermon</Link>
          </>
        )
      }
    >
      <div className="flex flex-col gap-6">
        {phone && (
          <>
            <div className="s-card flex flex-col gap-1 p-4">
              <span className="s-label">Next service · {next.day} {clockLabel(next.hour, next.minute)}</span>
              <span className="serif text-2xl">{next.name}</span>
              <span className="serif text-4xl text-[var(--o-ember-ink)]">{next.days > 0 && `${next.days}d `}{next.hours}h {next.mins}m</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {phoneLinks.map(([href, label, Icon]) => (
                <Link key={href} href={href} className="s-card flex flex-col items-center gap-1.5 py-3 text-[11px]">
                  <Icon className="h-5 w-5" strokeWidth={1.6} />
                  {label}
                </Link>
              ))}
            </div>
          </>
        )}

        <Stagger className="nosb flex gap-3 overflow-x-auto min-[861px]:grid min-[861px]:grid-cols-2 min-[1181px]:grid-cols-4">
          {[
            <Stat key="v" label="Sermon views" value={sermons.reduce((n, s) => n + (s.viewCount ?? 0), 0)} note="All time · bars show site views this week" bars={[...(analytics?.viewsByDay ?? [])].sort((a, b) => a.date.localeCompare(b.date)).slice(-7).map((d) => Number(d.views))} />,
            <Stat key="t" label="Teaching reads" value={teachings.reduce((n, t) => n + t.viewCount, 0)} note={`${teachings.length} teachings`} />,
            <Stat key="s" label="New subscribers" value={newSubs.reduce((a, b) => a + b, 0)} note="In the last 7 days" bars={newSubs} />,
            <Stat key="p" label="Prayer requests" value={requests.length} note={`${unread} unread`} bars={lastWeek(requests.map((m) => m.createdAt))} />,
          ].map((card, i) => (
            <StaggerItem key={i} className="min-w-[210px] min-[861px]:min-w-0">{card}</StaggerItem>
          ))}
        </Stagger>

        <div className="grid items-start gap-4 min-[1181px]:grid-cols-[1.5fr_1fr]">
          <section className="overflow-hidden rounded-xl border border-[var(--o-line)]">
            <div className="flex items-center justify-between border-b border-[var(--o-line)] px-4 py-3.5 text-sm font-medium">
              <span>Comments waiting <span className="ml-1 rounded-full bg-[#221672] px-[7px] py-px text-[10px] font-semibold text-[#EFC64E]">{pending.length}</span></span>
              <Link href="/comments" className="lnk text-xs font-normal text-[var(--o-mute)]">View all</Link>
            </div>
            {!pending.length && <p className="serif px-4 py-7 text-xl text-[var(--o-mute)]">All caught up.</p>}
            {pending.slice(0, phone ? 2 : 4).map((c) => (
              <motion.div layout key={c.id} className="flex flex-wrap gap-3 border-b border-[var(--o-line)] px-4 py-3.5 text-[13px] last:border-0">
                <div className="min-w-[180px] flex-1">
                  <strong className="font-semibold">{c.authorName}</strong> <span className="text-[var(--o-faint)]">on {c.sermonTitle}</span>
                  <p className="mt-1 text-[var(--o-mute)]">{c.content}</p>
                </div>
                <div className="flex items-start gap-1.5">
                  <button type="button" className="s-btn !h-[30px]" onClick={() => moderate(c.id, "approved")}>Approve</button>
                  <button type="button" className="s-btn !h-[30px]" onClick={() => moderate(c.id, "rejected")}>Hide</button>
                </div>
              </motion.div>
            ))}
          </section>

          <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-xl border border-[var(--o-line)] p-4">
              <h2 className="text-sm font-medium">Needs attention</h2>
              {!todo.length && <p className="text-[13px] text-[var(--o-mute)]">Nothing is waiting on you.</p>}
              {todo.slice(0, 4).map((t) => (
                <div key={t.text + t.action} className="flex items-center justify-between gap-3 border-t border-[var(--o-line)] pt-2.5 text-[13px]">
                  <span className="text-[var(--o-mute)]">{t.text}</span>
                  <button type="button" onClick={t.run} className="whitespace-nowrap text-xs text-[var(--o-ember-ink)]">{t.action} →</button>
                </div>
              ))}
            </section>
            <section className="flex flex-col rounded-xl border border-[var(--o-line)] p-4">
              <h2 className="mb-2 text-sm font-medium">The week ahead</h2>
              {week.map(({ key, date, sermon }) => (
                <Link key={key} href={sermon ? `/sermons/${sermon.id}` : "/sermons/new"} className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-2.5 border-t border-[var(--o-line)] py-2.5 text-[13px]">
                  <span className="flex flex-col leading-tight">
                    <span className="serif text-xl capitalize">{key}</span>
                    <span className="text-[10px] text-[var(--o-faint)]">{shortDate(date)}</span>
                  </span>
                  <span className="truncate">{sermon?.title ?? "Not assigned"}</span>
                  <Pill status={sermon?.status ?? "empty"} />
                </Link>
              ))}
            </section>
          </div>
        </div>
      </div>
    </Shell>
  );
}
