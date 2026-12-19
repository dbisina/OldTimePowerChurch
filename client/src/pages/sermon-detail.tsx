import { Thumb } from "@/components/Thumb";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Heart, Share2 } from "lucide-react";
import { SermonPlayer, type PlayerHandle } from "@/components/SermonPlayer";
import { OutlineViewer } from "@/components/OutlineViewer";
import { Collapse, Reveal, Swap } from "@/components/motion";
import { useToast } from "@/hooks/use-toast";
import { useSermons, useTeachings } from "@/lib/content";
import { passagesOf, usePassage, type Translation } from "@/lib/scripture";
import {
  dayMonth,
  durationLabel,
  gatheringDay,
  gatheringName,
  img,
  longDate,
  thumbSources,
  timecode,
  youtubeId,
} from "@/lib/church";
import type { Comment, Sermon } from "@shared/schema";

function visitorId(): string {
  let id = localStorage.getItem("visitor_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("visitor_id", id);
  }
  return id;
}

/** Splits an uploaded outline into numbered points; falls back to plain text. */
function parseOutline(text: string) {
  const points: { n: string; title: string; detail: string[] }[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const head = line.match(/^((?:[IVX]+|\d{1,2}|[A-H]))[.)]\s+(.*)$/);
    if (head) points.push({ n: head[1], title: head[2], detail: [] });
    else if (points.length) points[points.length - 1].detail.push(line);
    else return null; // text before the first point: not a numbered outline
  }
  return points.length > 1 ? points : null;
}

function Amen({ sermon }: { sermon: Sermon }) {
  const [liked, setLiked] = useState(false);
  const [count, setCount] = useState(sermon.likeCount ?? 0);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    fetch(`/api/sermons/${sermon.id}/likes?visitorId=${visitorId()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setLiked(d.liked))
      .catch(() => {});
  }, [sermon.id]);

  const toggle = async () => {
    const res = await fetch(`/api/sermons/${sermon.id}/like`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visitorId: visitorId() }),
    });
    if (!res.ok) return;
    const data = await res.json();
    setLiked(data.liked);
    setCount(data.likeCount);
    if (data.liked) setBurst((b) => b + 1);
  };

  return (
    <button type="button" onClick={toggle} aria-pressed={liked} className="pill relative !normal-case !tracking-normal !text-xs !font-medium min-h-9">
      <motion.span key={burst} animate={burst ? { scale: [1, 1.55, 1] } : undefined} transition={{ duration: 0.5 }} className="flex">
        <Heart size={14} className={liked ? "text-[var(--o-ember)]" : ""} fill={liked ? "currentColor" : "none"} />
      </motion.span>
      Amen{count > 0 ? ` · ${count}` : ""}
      <AnimatePresence>
        {burst > 0 && (
          <motion.span
            key={burst}
            aria-hidden="true"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 0, y: -34 }}
            transition={{ duration: 0.9 }}
            className="absolute left-3 -top-1 serif text-[var(--o-ember-ink)] pointer-events-none"
          >
            Amen
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function PassageRow({
  reference,
  at,
  open,
  translation,
  onToggle,
  onJump,
}: {
  reference: string;
  at?: number;
  open: boolean;
  translation: Translation;
  onToggle: () => void;
  onJump: (seconds: number) => void;
}) {
  const { toast } = useToast();
  const passage = usePassage(open ? reference : null, translation);

  return (
    <div className="border-b border-[var(--o-line)]">
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full flex justify-between items-baseline gap-3 py-3.5 bg-transparent border-0 text-left cursor-pointer min-h-11">
        <span className="flex gap-3.5 items-baseline">
          {at !== undefined && <span className="w-10 text-[11px] tabular-nums text-[var(--o-mute)]">{timecode(at)}</span>}
          <span className="serif text-[19px]">{reference}</span>
        </span>
        <span className="serif text-sm text-[var(--o-mute)]">({open ? "close" : "read"})</span>
      </button>
      <Collapse open={open}>
        <div className="flex flex-col gap-3 pb-[18px]">
          <p className="serif m-0 text-lg leading-[1.45] border-l-2 border-[var(--o-gold)] pl-3.5">
            {passage.isLoading ? "Opening the passage…" : passage.data?.text ?? "This passage could not be loaded."}
          </p>
          <div className="flex flex-wrap gap-3.5">
            {passage.data && (
              <button
                type="button"
                className="chip-text !text-sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(`“${passage.data.text}” ${passage.data.reference} (${translation.toUpperCase()})`);
                  toast({ title: "Verse copied" });
                }}
              >
                (copy)
              </button>
            )}
            {at !== undefined && (
              <button type="button" className="chip-text !text-sm" onClick={() => onJump(at)}>
                (jump to {timecode(at)})
              </button>
            )}
          </div>
        </div>
      </Collapse>
    </div>
  );
}

function Comments({ sermon }: { sermon: Sermon }) {
  const { toast } = useToast();
  const { data: comments = [] } = useQuery<Comment[]>({ queryKey: [`/api/sermons/${sermon.id}/comments`] });
  const [form, setForm] = useState({ authorName: "", authorEmail: "", content: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch(`/api/sermons/${sermon.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: "Comment received", description: "It will appear once our team has read it." });
      setForm({ authorName: "", authorEmail: "", content: "" });
    } catch (error) {
      toast({ title: "Could not post", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-[640px]">
      {comments.map((c) => (
        <article key={c.id} className="flex flex-col gap-2 border-b border-[var(--o-line)] pb-6">
          <span className="eyebrow">
            {c.authorName} <span className="opacity-60">· {c.createdAt ? dayMonth(c.createdAt) : ""}</span>
          </span>
          <p className="m-0 whitespace-pre-wrap leading-relaxed">{c.content}</p>
          {c.reply && (
            <div className="border-l-2 border-[var(--o-gold)] pl-4 mt-2">
              <span className="eyebrow">Old Time Power Church</span>
              <p className="m-0 mt-1 whitespace-pre-wrap text-[var(--o-mute)] leading-relaxed">{c.reply}</p>
            </div>
          )}
        </article>
      ))}

      {sermon.allowComments ? (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="g2 !gap-4">
            <label className="field">
              <span>Your name</span>
              <input className="input" required value={form.authorName} onChange={(e) => setForm({ ...form, authorName: e.target.value })} />
            </label>
            <label className="field">
              <span>Email (never shown)</span>
              <input className="input" type="email" value={form.authorEmail} onChange={(e) => setForm({ ...form, authorEmail: e.target.value })} />
            </label>
          </div>
          <label className="field">
            <span>A word of testimony or a question</span>
            <textarea className="input resize-y" rows={4} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </label>
          <p className="m-0 text-xs text-[var(--o-mute)]">Comments are read by our team before they appear.</p>
          <button type="submit" disabled={busy} className="chip self-start">
            {busy ? "(sending…)" : "(post comment)"}
          </button>
        </form>
      ) : (
        <p className="serif text-[var(--o-mute)] m-0">Comments are closed for this message.</p>
      )}
    </div>
  );
}

type Tab = "overview" | "outline" | "comments";

export default function SermonDetailPage() {
  const { slug } = useParams();
  const { toast } = useToast();
  const client = useQueryClient();
  const player = useRef<PlayerHandle>(null);
  const [tab, setTab] = useState<Tab>("overview");
  const [openRef, setOpenRef] = useState<string | null>(null);
  const [translation, setTranslation] = useState<Translation>("kjv");
  const [outlineOpen, setOutlineOpen] = useState(false);

  const { data: sermon, isLoading } = useQuery<Sermon>({ queryKey: [`/api/sermons/${slug}`] });
  const { sermons } = useSermons();
  const { teachings } = useTeachings();

  useEffect(() => {
    setTab("overview");
    setOpenRef(null);
  }, [slug]);

  useEffect(() => {
    if (!sermon) return;
    fetch(`/api/sermons/${sermon.id}/view`, { method: "POST" }).catch(() => {});
    fetch("/api/track/pageview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pagePath: window.location.pathname,
        pageType: "sermon",
        resourceId: sermon.id,
        visitorId: visitorId(),
      }),
    }).catch(() => {});
  }, [sermon?.id, client]);

  if (isLoading) {
    return (
      <main className="px-page py-6" aria-busy="true">
        <div className="aspect-[16/8] bg-[var(--o-chip)] animate-pulse" />
      </main>
    );
  }
  if (!sermon) {
    return (
      <main className="px-page py-32 flex flex-col items-center gap-6 text-center">
        <h1 className="h-page m-0">This message could not be found.</h1>
        <Link href="/sermons" className="chip">(back to sermons)</Link>
      </main>
    );
  }

  const videoId = youtubeId(sermon.videoUrl);
  const chapters = [...(sermon.chapters ?? [])].sort((a, b) => a.time - b.time);
  const refs = passagesOf(sermon);
  // A message with no video is read here in full, so its text is not tucked behind a tab.
  const written = !videoId && !!sermon.outline;
  const timeFor = (ref: string) => chapters.find((c) => c.title.toLowerCase().includes(ref.toLowerCase()))?.time;
  const outline = sermon.outline ? parseOutline(sermon.outline) : null;
  const teaching = teachings.find((t) => videoId && youtubeId(t.videoUrl) === videoId);
  const upNext = sermons.filter((s) => s.id !== sermon.id).slice(0, 3);
  const meta = [durationLabel(sermon), refs.length ? `${refs.length} passage${refs.length > 1 ? "s" : ""}` : null]
    .filter(Boolean)
    .join(" · ");

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: sermon.title, text: sermon.excerpt ?? "", url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast({ title: "Link copied" });
      }
    } catch {
      // The visitor closed the share sheet.
    }
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    ...(sermon.outline && !written ? [{ id: "outline" as const, label: "Outline" }] : []),
    { id: "comments", label: "Comments" },
  ];

  return (
    <main>
      <section className="px-page pt-6 flex flex-col gap-[18px]">
        <div className="flex justify-between items-center gap-4">
          <Link href="/sermons" className="chip-text whitespace-nowrap">(back to sermons)</Link>
          <span className="eyebrow text-[var(--o-mute)] text-right">
            {gatheringName(sermon.serviceDay)} · {gatheringDay(sermon.serviceDay)} {dayMonth(sermon.date)}
          </span>
        </div>
        <Reveal>
          {videoId ? (
            <SermonPlayer
              key={sermon.id}
              ref={player}
              videoId={videoId}
              title={sermon.title}
              poster={thumbSources(sermon)[0] ?? img("stage")}
              startSec={sermon.startSec}
              endSec={sermon.endSec}
              chapters={chapters}
            />
          ) : null}
        </Reveal>
      </section>

      <section className="px-page pt-12 pb-[100px]">
        <div className="grid gap-16 items-start grid-cols-1 min-[861px]:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-8 min-w-0">
            <Reveal className="flex flex-col gap-4">
              <span className="eyebrow">
                {sermon.preacher}
                <small>{meta || longDate(sermon.date)}</small>
              </span>
              <h1 className="h-page m-0">{sermon.title}</h1>
              <div className="flex gap-2.5 flex-wrap items-center">
                <Amen key={sermon.id} sermon={sermon} />
                <button type="button" onClick={share} className="pill !normal-case !tracking-normal !text-xs !font-medium min-h-9">
                  <Share2 size={14} /> Share
                </button>
                {sermon.outlineDocUrl ? (
                  <a href={sermon.outlineDocUrl} target="_blank" rel="noreferrer" className="pill !normal-case !tracking-normal !text-xs !font-medium min-h-9">
                    <Download size={14} /> Outline (PDF)
                  </a>
                ) : sermon.outline ? (
                  <button type="button" onClick={() => setOutlineOpen(true)} className="pill !normal-case !tracking-normal !text-xs !font-medium min-h-9">
                    <Download size={14} /> Outline
                  </button>
                ) : null}
                {teaching && (
                  <Link href={`/scripture/${teaching.slug}`} className="chip">(read the full teaching)</Link>
                )}
              </div>
            </Reveal>

            <div role="tablist" className="flex gap-[22px] border-b border-[var(--o-line)] pb-2.5">
              {tabs.map((t) => (
                <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className="relative serif text-xl min-h-10 bg-transparent border-0 p-0 cursor-pointer">
                  {tab === t.id && <motion.span layoutId="detail-tab" className="absolute inset-y-1 -inset-x-2 bg-[var(--o-inv)]" />}
                  <span className={`relative ${tab === t.id ? "text-[var(--o-inv-ink)]" : "opacity-60"}`}>
                    {tab === t.id ? `(${t.label})` : t.label}
                  </span>
                </button>
              ))}
            </div>

            <Swap id={tab}>
              {tab === "overview" && (
                <div className="flex flex-col gap-[18px] max-w-[640px] text-base leading-[1.75] text-[var(--o-mute)]">
                  {written && !sermon.outlineRichText && (
                    <div className="m-0 whitespace-pre-wrap text-[var(--o-ink)]">{sermon.outline}</div>
                  )}
                  {!written && sermon.excerpt && <p className="serif m-0 text-2xl leading-[1.35] text-[var(--o-ink)]">{sermon.excerpt}</p>}
                  {sermon.outlineRichText ? (
                    <div className="[&_p]:mb-4 [&_h2]:serif [&_h2]:text-3xl [&_h2]:text-[var(--o-ink)]" dangerouslySetInnerHTML={{ __html: sermon.outlineRichText }} />
                  ) : (
                    !written && !sermon.excerpt && <p className="m-0">Preached by {sermon.preacher} on {longDate(sermon.date)}.</p>
                  )}
                  {!!sermon.tags?.length && (
                    <div className="flex flex-wrap gap-2">
                      {sermon.tags.map((tag) => (
                        <span key={tag} className="border border-[var(--o-line2)] rounded-full px-3 py-1 text-xs">{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {tab === "outline" &&
                (outline ? (
                  <ol className="m-0 p-0 list-none flex flex-col border-t border-[var(--o-line)]">
                    {outline.map((point, i) => (
                      <li key={i} className="grid grid-cols-[56px_minmax(0,1fr)] gap-4 py-5 border-b border-[var(--o-line)]">
                        <span className="serif text-[22px] text-[var(--o-ember-ink)]">{point.n}</span>
                        <span className="flex flex-col gap-1.5">
                          <span className="serif text-2xl">{point.title}</span>
                          {point.detail.map((line, j) => (
                            <span key={j} className="text-sm leading-relaxed text-[var(--o-mute)]">{line}</span>
                          ))}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="m-0 whitespace-pre-wrap leading-[1.75] max-w-[640px]">{sermon.outline}</p>
                ))}
              {tab === "comments" && <Comments sermon={sermon} />}
            </Swap>
          </div>

          <aside className="flex flex-col gap-12">
            {!!refs.length && (
              <Reveal className="flex flex-col">
                <div className="flex justify-between eyebrow pb-3 border-b border-[var(--o-line)]">
                  <span>Passages in this message</span>
                  <button type="button" className="bg-transparent border-0 p-0 cursor-pointer uppercase tracking-[0.1em]" onClick={() => setTranslation(translation === "kjv" ? "web" : "kjv")} aria-label="Switch Bible translation">
                    <span className={translation === "kjv" ? "" : "opacity-40"}>KJV</span> / <span className={translation === "web" ? "" : "opacity-40"}>WEB</span>
                  </button>
                </div>
                {refs.map((ref) => (
                  <PassageRow
                    key={ref}
                    reference={ref}
                    at={videoId ? timeFor(ref) : undefined}
                    open={openRef === ref}
                    translation={translation}
                    onToggle={() => setOpenRef(openRef === ref ? null : ref)}
                    onJump={(seconds) => player.current?.seek(seconds)}
                  />
                ))}
              </Reveal>
            )}
            {!!upNext.length && (
              <Reveal className="flex flex-col">
                <div className="eyebrow pb-3 border-b border-[var(--o-line)]">Up next</div>
                {upNext.map((s) => (
                  <Link key={s.id} href={`/sermons/${s.slug}`} className="row-hover grid grid-cols-[120px_minmax(0,1fr)] gap-3.5 items-center py-3 border-b border-[var(--o-line)]">
                    <span className="ph relative block aspect-[16/10]">
                      <Thumb sources={thumbSources(s)} title={s.title} />
                      {durationLabel(s) && (
                        <span className="absolute right-1 bottom-1 text-[10px] bg-[rgba(12,10,9,0.75)] text-[#F3EBE2] px-1">{durationLabel(s)}</span>
                      )}
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="serif text-lg leading-[1.15]">{s.title}</span>
                      <span className="text-[11px] text-[var(--o-mute)]">{gatheringDay(s.serviceDay)} · {dayMonth(s.date)}</span>
                    </span>
                  </Link>
                ))}
              </Reveal>
            )}
          </aside>
        </div>
      </section>

      {sermon.outline && (
        <OutlineViewer
          isOpen={outlineOpen}
          onClose={() => setOutlineOpen(false)}
          title={sermon.title}
          byline={`${sermon.preacher} · ${longDate(sermon.date)}`}
          content={sermon.outline}
        />
      )}
    </main>
  );
}
