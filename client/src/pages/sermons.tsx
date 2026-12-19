import { Thumb } from "@/components/Thumb";
import { useMemo, useState } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import { PlayDot } from "@/components/site";
import { useWrittenStudies, WrittenStudies } from "@/components/WrittenStudies";
import { Reveal, Stagger, StaggerItem, Swap } from "@/components/motion";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSermons, useTeachings, useWorship } from "@/lib/content";
import { dayMonth, durationLabel, gatheringDay, gatheringName, img, thumbSources, youtubeId, preview } from "@/lib/church";
import type { Sermon, WorshipPrayer } from "@shared/schema";

const TABS = [
  { id: "sermons", label: "Sermons" },
  { id: "worship", label: "Worship & prayer" },
  { id: "scripture", label: "Scripture teachings" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const DAYS = [
  { id: "all", label: "All" },
  { id: "sun", label: "Sunday" },
  { id: "tue", label: "Tuesday" },
  { id: "fri", label: "Friday" },
] as const;

const SHELVES = [
  { day: "sun", title: "Saviour’s Exaltation · Sundays" },
  { day: "tue", title: "Scripture Expository · Tuesdays" },
  { day: "fri", title: "Spirit Empowerment · Fridays" },
];

function matches(sermon: Sermon, query: string) {
  if (!query) return true;
  return [sermon.title, sermon.preacher, sermon.excerpt, ...(sermon.scriptures ?? []), ...(sermon.tags ?? [])]
    .join(" ")
    .toLowerCase()
    .includes(query.toLowerCase());
}

function SermonTile({ sermon }: { sermon: Sermon }) {
  const length = durationLabel(sermon);
  const extras = [sermon.outline && "Outline", sermon.scriptures?.length && "passages"].filter(Boolean).join(" + ");
  return (
    <Link href={`/sermons/${sermon.slug}`} className="group zoom flex flex-col gap-3 h-full">
      <span className="ph relative block aspect-video">
        <Thumb sources={thumbSources(sermon)} title={sermon.title} />
        {length && (
          <span className="absolute right-2 bottom-2 bg-[rgba(12,10,9,0.75)] text-[#F3EBE2] text-[11px] px-1.5 py-0.5">{length}</span>
        )}
        {sermon.videoUrl && (
          <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <PlayDot />
          </span>
        )}
      </span>
      <span className="text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--o-mute)]">
        {dayMonth(sermon.date)}
        {extras ? ` · ${extras}` : ""}
      </span>
      <span className="serif text-[21px] leading-[1.15] group-hover:text-[var(--o-ember-ink)] transition-colors">{sermon.title}</span>
      {!!sermon.scriptures?.length && (
        <span className="serif italic text-[13px] text-[var(--o-mute)]">{sermon.scriptures.slice(0, 3).join(" · ")}</span>
      )}
    </Link>
  );
}

function Featured({ sermons }: { sermons: Sermon[] }) {
  const firstFeatured = sermons.find((s) => s.featured) ?? sermons[0];
  const [chosen, setChosen] = useState<string | null>(null);
  const now = sermons.find((s) => s.id === chosen) ?? firstFeatured;
  const upNext = sermons.filter((s) => s.id !== now.id).slice(0, 5);

  return (
    <section aria-label="Now showing" className="grid gap-8 grid-cols-1 min-[861px]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Swap id={now.id} className="flex flex-col gap-4">
        <Link href={`/sermons/${now.slug}`} className="group zoom ph relative block aspect-video">
          <Thumb sources={thumbSources(now)} title={now.title} />
          {now.videoUrl && (
            <span className="absolute left-5 bottom-5 flex items-center gap-2.5 text-xs text-[#F3EBE2] [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
              <PlayDot size={52} />
              Watch{durationLabel(now) ? ` · ${durationLabel(now)}` : ""}
            </span>
          )}
        </Link>
        <span className="eyebrow text-[var(--o-ember-ink)]">
          Now showing · {gatheringDay(now.serviceDay)} · {dayMonth(now.date)}
        </span>
        <h2 className="h-section m-0">{now.title}</h2>
        {now.excerpt && <p className="line-clamp-3 m-0 text-[13px] leading-relaxed text-[var(--o-mute)] max-w-[620px]">{preview(now)}</p>}
        <span className="text-xs text-[var(--o-faint)]">
          {now.preacher} · {gatheringName(now.serviceDay)}
        </span>
      </Swap>
      {!!upNext.length && (
        <div className="flex flex-col">
          <span className="eyebrow pb-3 border-b border-[var(--o-line2)]">Up next</span>
          {upNext.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setChosen(s.id)}
              className="row-hover flex gap-3 items-center text-left py-3 px-0 bg-transparent border-0 border-b border-solid border-[var(--o-line)] cursor-pointer"
            >
              <span className="block w-[104px] aspect-video shrink-0 overflow-hidden">
                <Thumb sources={thumbSources(s)} title={s.title} className="w-full h-full object-cover" />
              </span>
              <span className="flex flex-col gap-1 min-w-0">
                <span className="serif text-base leading-tight">{s.title}</span>
                <span className="text-[11px] text-[var(--o-mute)]">
                  {dayMonth(s.date)}
                  {durationLabel(s) ? ` · ${durationLabel(s)}` : ""}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function SermonsTab({ query }: { query: string }) {
  const { sermons, isLoading, isError } = useSermons();
  const [day, setDay] = useState<string>("all");
  const found = useMemo(() => sermons.filter((s) => matches(s, query)), [sermons, query]);
  const filtered = day === "all" ? found : found.filter((s) => s.serviceDay === day);

  if (isLoading) {
    return (
      <div className="g3 !gap-4" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="aspect-video bg-[var(--o-chip)] animate-pulse" />
        ))}
      </div>
    );
  }
  if (isError) return <Empty text="Sermons could not be loaded. Please try again shortly." />;
  if (!sermons.length) return <Empty text="No sermons have been posted yet." />;

  return (
    <div className="flex flex-col gap-16">
      {!query && <Featured sermons={sermons} />}

      <div className="flex flex-col gap-7">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by service day">
          {DAYS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={day === d.id}
              onClick={() => setDay(d.id)}
              className={`pill ${day === d.id ? "pill-active" : ""}`}
            >
              {d.label}
            </button>
          ))}
        </div>

        {!filtered.length ? (
          <Empty text="Nothing matches yet. Try another word or day." />
        ) : query || day !== "all" ? (
          <Stagger key={`${day}-${query}`} className="grid gap-x-4 gap-y-10 grid-cols-[repeat(auto-fill,minmax(270px,1fr))]">
            {filtered.map((s) => (
              <StaggerItem key={s.id}>
                <SermonTile sermon={s} />
              </StaggerItem>
            ))}
          </Stagger>
        ) : (
          SHELVES.map((shelf) => {
            const list = sermons.filter((s) => s.serviceDay === shelf.day);
            if (!list.length) return null;
            return (
              <Reveal key={shelf.day} className="flex flex-col gap-4 pt-6">
                <div className="flex justify-between items-end gap-4 border-b border-[var(--o-line2)] pb-3">
                  <h3 className="serif m-0 text-[28px] leading-tight">{shelf.title}</h3>
                  <button type="button" className="chip-text" onClick={() => setDay(shelf.day)}>
                    (see all)
                  </button>
                </div>
                <div className="nosb grid grid-flow-col auto-cols-[minmax(260px,32%)] gap-4 overflow-x-auto snap-x">
                  {list.slice(0, 8).map((s) => (
                    <div key={s.id} className="snap-start">
                      <SermonTile sermon={s} />
                    </div>
                  ))}
                </div>
              </Reveal>
            );
          })
        )}
      </div>
    </div>
  );
}

const WORSHIP_ART = ["worship", "candles-bw", "fist", "dome"];

function WorshipTab({ query }: { query: string }) {
  const { items, isLoading } = useWorship();
  const [open, setOpen] = useState<WorshipPrayer | null>(null);
  const shown = items.filter((i) => `${i.title} ${i.lyrics ?? ""}`.toLowerCase().includes(query.toLowerCase()));

  if (isLoading) return <Empty text="Loading…" />;
  if (!shown.length) return <Empty text="No worship or prayer sessions to show yet." />;

  const videoId = youtubeId(open?.videoUrl);

  return (
    <>
      <Stagger className="g4 !gap-4">
        {shown.map((item, i) => {
          const id = youtubeId(item.videoUrl);
          return (
            <StaggerItem key={item.id}>
              <button type="button" onClick={() => setOpen(item)} className="group zoom ph relative block w-full aspect-[3/4] border-0 p-0 text-left cursor-pointer text-[#F3EBE2]">
                <img src={id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : img(WORSHIP_ART[i % 4])} alt="" loading="lazy" />
                <span className="absolute inset-0 bg-gradient-to-t from-[rgba(12,10,9,0.92)] via-[rgba(12,10,9,0.15)] to-transparent" />
                <span className="absolute inset-x-4 bottom-4 flex flex-col gap-2">
                  <span className="eyebrow opacity-80">{item.category}</span>
                  <span className="serif text-2xl leading-[1.1]">{item.title}</span>
                </span>
                {id && (
                  <span className="absolute top-4 right-4">
                    <PlayDot size={38} />
                  </span>
                )}
              </button>
            </StaggerItem>
          );
        })}
      </Stagger>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto rounded-none border-[var(--o-line2)] bg-[var(--o-card)]">
          <DialogTitle className="serif text-3xl font-normal">{open?.title}</DialogTitle>
          <DialogDescription className="eyebrow">{open?.category}</DialogDescription>
          {videoId && (
            <iframe
              title={open?.title}
              className="w-full aspect-video border-0"
              src={`https://www.youtube.com/embed/${videoId}?start=${open?.startSec ?? 0}${open?.endSec ? `&end=${open.endSec}` : ""}`}
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
            />
          )}
          {open?.lyrics && <p className="serif m-0 whitespace-pre-wrap text-lg leading-relaxed">{open.lyrics}</p>}
          {open?.chordChart && (
            <pre className="m-0 overflow-x-auto border border-[var(--o-line)] p-4 text-xs leading-relaxed">{open.chordChart}</pre>
          )}
          {!!open?.attachments?.length && (
            <ul className="m-0 p-0 list-none flex flex-col gap-1">
              {open.attachments.map((url) => (
                <li key={url}>
                  <a className="chip-text" href={url} target="_blank" rel="noreferrer">
                    (open attachment)
                  </a>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ScriptureTab({ query }: { query: string }) {
  const { teachings } = useTeachings();
  const shown = teachings.filter((t) => `${t.title} ${t.ref ?? ""} ${t.dek ?? ""}`.toLowerCase().includes(query.toLowerCase()));
  const studies = useWrittenStudies(query);
  if (!shown.length && !studies.length) return <Empty text="Nothing written matches yet." />;

  return (
    <div className="flex flex-col gap-10">
      {!!shown.length && (
    <Stagger className="flex flex-col border-t border-[var(--o-line2)]">
      {shown.map((t) => (
        <StaggerItem key={t.id}>
          <Link
            href={`/scripture/${t.slug}`}
            className="row-hover grid gap-4 py-6 border-b border-[var(--o-line)] grid-cols-1 min-[861px]:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)_auto] min-[861px]:items-baseline"
          >
            <span className="serif italic text-lg text-[var(--o-ember-ink)]">{t.ref}</span>
            <span className="flex flex-col gap-1.5">
              <span className="serif text-[28px] leading-[1.15]">{t.title}</span>
              {t.dek && <span className="text-[13px] text-[var(--o-mute)]">{t.dek}</span>}
            </span>
            <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--o-faint)]">{t.kind}</span>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
      )}
      <WrittenStudies query={query} />
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="serif text-xl text-[var(--o-mute)] py-16 text-center m-0">{text}</p>;
}

export default function SermonsPage() {
  const [tab, setTab] = useState<Tab>(() => {
    // Older links used "scriptures".
    const wanted = new URLSearchParams(window.location.search).get("tab")?.replace("scriptures", "scripture");
    return TABS.some((t) => t.id === wanted) ? (wanted as Tab) : "sermons";
  });
  const [query, setQuery] = useState("");

  return (
    <main className="px-page flex flex-col gap-10 pt-14 pb-[110px]">
      <Reveal className="gx items-end">
        <span className="eyebrow">
          Library<small>Watch, sing, read</small>
        </span>
        <h1 className="h-page m-0">The Word, preached and written, kept where you can find it again.</h1>
      </Reveal>

      <div className="stack-sm flex justify-between items-center gap-4 border-b border-[var(--o-line2)] pb-3">
        <div className="nosb flex gap-5 overflow-x-auto" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className="relative bg-transparent border-0 p-0 cursor-pointer whitespace-nowrap serif text-lg min-h-10"
            >
              {tab === t.id && <motion.span layoutId="sermon-tab" className="absolute inset-y-1.5 -inset-x-2 bg-[var(--o-inv)]" />}
              <span className={`relative ${tab === t.id ? "text-[var(--o-inv-ink)]" : "lnk"}`}>
                {tab === t.id ? `(${t.label})` : t.label}
              </span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 border-b border-[var(--o-line2)] min-w-[260px]">
          <Search size={15} aria-hidden="true" />
          <span className="sr-only">Search</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, passage, preacher"
            className="flex-1 bg-transparent border-0 outline-none py-2 text-sm"
          />
        </label>
      </div>

      <Swap id={tab}>
        {tab === "sermons" && <SermonsTab query={query} />}
        {tab === "worship" && <WorshipTab query={query} />}
        {tab === "scripture" && <ScriptureTab query={query} />}
      </Swap>
    </main>
  );
}
