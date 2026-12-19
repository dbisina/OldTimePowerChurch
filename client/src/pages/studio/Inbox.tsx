import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Message } from "@shared/schema";
import { Collapse } from "@/components/motion";
import { useGatherings } from "@/lib/content";
import { Empty, Pager, Pill, Shell, Tabs, usePaged } from "./ui";
import { InboxSwitch } from "./Comments";
import { act, send, shortDate, useAdmin } from "./lib";

const REASONS: Record<string, string> = { visit: "Planning a visit", prayer: "Prayer request", other: "Message" };
type Tab = "open" | "prayer" | "visit" | "archived";
const match = (m: Message, tab: Tab) => (tab === "archived" ? m.status === "archived" : m.status !== "archived" && (tab === "open" || m.reason === tab));

export default function Inbox() {
  const { data = [], isLoading } = useAdmin<Message[]>("/api/admin/messages");
  const gatherings = useGatherings();
  const [tab, setTab] = useState<Tab>("open");
  const [open, setOpen] = useState<string | null>(null);

  const rows = data.filter((m) => match(m, tab));
  const { rows: shown, ...pager } = usePaged(rows, tab);
  const mark = (id: string, status: "read" | "unread" | "archived", done?: string) => act(() => send("PUT", `/api/admin/messages/${id}`, { status }), done);
  const remove = (id: string) => {
    if (window.confirm("Delete this message for good?")) void act(() => send("DELETE", `/api/admin/messages/${id}`), "Deleted");
  };
  const toggle = (m: Message) => {
    setOpen(open === m.id ? null : m.id);
    if (m.status === "unread") void mark(m.id, "read");
  };

  return (
    <Shell crumb="Community" title="Prayer & messages">
      <InboxSwitch active="inbox" />
      <Tabs value={tab} onChange={setTab} options={([["open", "All"], ["prayer", "Prayer"], ["visit", "Visits"], ["archived", "Archived"]] as const).map(([k, l]) => [k, l, data.filter((m) => match(m, k)).length] as const)} />
      {!isLoading && !rows.length && <Empty>No messages.</Empty>}
      <AnimatePresence initial={false}>
        {shown.map((m) => (
          <motion.article layout key={m.id} exit={{ opacity: 0, x: -20 }} className="border-b border-[var(--o-line)]">
            <button type="button" aria-expanded={open === m.id} onClick={() => toggle(m)} className="flex w-full items-center gap-3 py-3.5 text-left">
              <span className={`h-2 w-2 shrink-0 rounded-full ${m.status === "unread" ? "bg-[var(--o-ember)]" : "bg-transparent"}`} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`text-[13px] ${m.status === "unread" ? "font-semibold" : ""}`}>
                  {m.name} <span className="font-normal text-[var(--o-faint)]">· {REASONS[m.reason] ?? m.reason}</span>
                </span>
                <span className="truncate text-[13px] text-[var(--o-mute)]">{m.isPrivate && open !== m.id ? "Private — open to read" : m.message}</span>
              </span>
              {m.isPrivate && <Pill status="pinned">Private</Pill>}
              <span className="text-[11px] text-[var(--o-faint)]">{shortDate(m.createdAt)}</span>
            </button>
            <Collapse open={open === m.id}>
              <div className="flex flex-col gap-3 pb-4 pl-5 text-[13px]">
                <p className="serif whitespace-pre-wrap text-lg leading-relaxed">{m.message}</p>
                <span className="text-[var(--o-mute)]">
                  {m.email}
                  {m.phone ? ` · ${m.phone}` : ""}
                  {m.gathering ? ` · coming to ${gatherings.find((g) => g.key === m.gathering)?.name ?? m.gathering}` : ""}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  <a className="s-btn s-primary" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Old Time Power Church")}`}>Reply by email</a>
                  <button type="button" className="s-btn" onClick={() => mark(m.id, m.status === "archived" ? "read" : "archived", m.status === "archived" ? "Restored" : "Archived")}>{m.status === "archived" ? "Restore" : "Archive"}</button>
                  <button type="button" className="s-btn" onClick={() => { setOpen(null); void mark(m.id, "unread"); }}>Mark unread</button>
                  <button type="button" className="s-btn s-danger" onClick={() => remove(m.id)}>Delete</button>
                </span>
              </div>
            </Collapse>
          </motion.article>
        ))}
      </AnimatePresence>
      <Pager {...pager} />
    </Shell>
  );
}
