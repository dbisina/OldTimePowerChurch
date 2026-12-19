import { useState } from "react";
import { Link } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import type { Comment } from "@shared/schema";
import { Empty, Pager, Shell, Tabs, usePaged } from "./ui";
import { act, send, shortDate, useAdmin, useIsPhone } from "./lib";

export type AdminComment = Comment & { sermonTitle: string; sermonSlug: string };
type State = "waiting" | "approved" | "rejected";
const stateOf = (c: Comment): State => (c.rejected ? "rejected" : c.approved ? "approved" : "waiting");

export function InboxSwitch({ active }: { active: "comments" | "inbox" }) {
  const phone = useIsPhone();
  if (!phone) return null;
  return (
    <div className="mb-4 flex gap-2">
      {(["comments", "inbox"] as const).map((key) => (
        <Link key={key} href={`/${key}`} className={`s-btn flex-1 ${active === key ? "!border-[var(--o-ink)] bg-[var(--o-chip)]" : ""}`}>
          {key === "comments" ? "Comments" : "Prayer & messages"}
        </Link>
      ))}
    </div>
  );
}

export default function Comments() {
  const { data = [], isLoading } = useAdmin<AdminComment[]>("/api/admin/comments");
  const [tab, setTab] = useState<State>("waiting");
  const [sermon, setSermon] = useState("");
  const [replying, setReplying] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  const rows = data.filter((c) => stateOf(c) === tab && (!sermon || c.sermonId === sermon));
  const { rows: shown, ...pager } = usePaged(rows, `${tab}|${sermon}`);
  const groups = Array.from(new Set(shown.map((c) => c.sermonId))).map((id) => shown.filter((c) => c.sermonId === id));
  const discussed = Object.values(
    data.reduce<Record<string, { id: string; title: string; n: number }>>((all, c) => {
      (all[c.sermonId] ??= { id: c.sermonId, title: c.sermonTitle, n: 0 }).n++;
      return all;
    }, {}),
  ).sort((a, b) => b.n - a.n);

  const put = (id: string, body: object, done: string) => act(() => send("PUT", `/api/admin/comments/${id}`, body), done);
  const approveAll = () => {
    if (window.confirm(`Approve all ${rows.length} waiting comments?`))
      void act(async () => {
        for (const c of rows) await send("PUT", `/api/admin/comments/${c.id}`, { status: "approved" });
      }, "All approved");
  };
  const remove = (id: string) => {
    if (window.confirm("Delete this comment for good?")) void act(() => send("DELETE", `/api/admin/comments/${id}`), "Deleted");
  };

  const rail = !!discussed.length && (
    <>
      <span className="s-label">Most discussed</span>
      {discussed.slice(0, 6).map((d) => (
        <button key={d.id} type="button" onClick={() => setSermon(sermon === d.id ? "" : d.id)} className={`flex items-center justify-between gap-3 border-b border-[var(--o-line)] pb-2.5 text-left text-[13px] ${sermon === d.id ? "text-[var(--o-ember-ink)]" : ""}`}>
          <span className="serif text-base">{d.title}</span>
          <span className="tabular-nums text-[var(--o-faint)]">{d.n}</span>
        </button>
      ))}
    </>
  );

  return (
    <Shell crumb="Community" title="Comments" rail={rail || undefined} actions={tab === "waiting" && rows.length > 1 ? <button type="button" className="s-btn" onClick={approveAll}>Approve all</button> : undefined}>
      <InboxSwitch active="comments" />
      <Tabs value={tab} onChange={setTab} options={([["waiting", "Waiting"], ["approved", "Approved"], ["rejected", "Rejected"]] as const).map(([k, l]) => [k, l, data.filter((c) => stateOf(c) === k).length] as const)} />
      {sermon && <button type="button" className="pt-3 text-xs text-[var(--o-ember-ink)]" onClick={() => setSermon("")}>Showing one sermon · show all</button>}
      {!isLoading && !rows.length && <Empty>{tab === "waiting" ? "All caught up." : "Nothing here."}</Empty>}
      {groups.map((group) => (
        <section key={group[0].sermonId} className="pt-6">
          <Link href={`/sermons/${group[0].sermonId}`} className="serif lnk text-xl">{group[0].sermonTitle}</Link>
          <AnimatePresence initial={false}>
            {group.map((c) => (
              <motion.div layout key={c.id} exit={{ opacity: 0, x: -20 }} className="flex flex-col gap-2 border-b border-[var(--o-line)] py-3.5 text-[13px]">
                <span><strong className="font-semibold">{c.authorName}</strong> <span className="text-[var(--o-faint)]">· {shortDate(c.createdAt)}{c.authorEmail ? ` · ${c.authorEmail}` : ""}</span></span>
                <p className="whitespace-pre-wrap text-[var(--o-mute)]">{c.content}</p>
                {c.reply && (
                  <p className="border-l-2 border-[var(--o-gold)] pl-3">
                    <span className="s-label block">Church reply</span>
                    {c.reply}
                  </p>
                )}
                {replying === c.id ? (
                  <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); if (await put(c.id, { status: "approved", reply: reply.trim() }, "Reply posted")) setReplying(null); }}>
                    <textarea aria-label="Your reply" autoFocus rows={3} className="s-input" value={reply} onChange={(e) => setReply(e.target.value)} />
                    <span className="flex gap-1.5">
                      <button type="submit" className="s-btn s-primary">Approve & reply</button>
                      <button type="button" className="s-btn" onClick={() => setReplying(null)}>Cancel</button>
                    </span>
                  </form>
                ) : (
                  <span className="flex flex-wrap gap-1.5">
                    {tab !== "approved" && <button type="button" className="s-btn !h-[30px]" onClick={() => put(c.id, { status: "approved" }, "Approved")}>{tab === "rejected" ? "Restore" : "Approve"}</button>}
                    <button type="button" className="s-btn !h-[30px]" onClick={() => { setReplying(c.id); setReply(c.reply ?? ""); }}>Reply</button>
                    {tab !== "rejected" && <button type="button" className="s-btn !h-[30px]" onClick={() => put(c.id, { status: "rejected" }, "Hidden")}>Reject</button>}
                    {tab === "rejected" && <button type="button" className="s-btn s-danger !h-[30px]" onClick={() => remove(c.id)}>Delete</button>}
                  </span>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </section>
      ))}
      <Pager {...pager} />
    </Shell>
  );
}
