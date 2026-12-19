import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SignupForm } from "@/components/site";
import { EASE, ParallaxImage, Reveal, Stagger, StaggerItem } from "@/components/motion";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAnnouncements } from "@/lib/content";
import { CHURCH, dayMonth, img, longDate, stripHtml } from "@/lib/church";
import type { Announcement } from "@shared/schema";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "event", label: "Events" },
  { id: "notice", label: "Notices" },
] as const;

const ART = ["stage", "candles-bw", "biblecandle", "john-bw"];

/** Downloads an all-day calendar entry for the announcement's date. */
function addToCalendar(a: Announcement) {
  const day = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const start = new Date(a.publishedAt);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const text = (value: string) => value.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Old Time Power Church//EN",
    "BEGIN:VEVENT",
    `UID:${a.id}@oldtimepower`,
    `DTSTAMP:${day(new Date())}T000000Z`,
    `DTSTART;VALUE=DATE:${day(start)}`,
    `DTEND;VALUE=DATE:${day(end)}`,
    `SUMMARY:${text(a.title)}`,
    `DESCRIPTION:${text(stripHtml(a.contentHtml).slice(0, 500))}`,
    `LOCATION:${text(`${CHURCH.name}, ${CHURCH.city}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${a.slug}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AnnouncementsPage() {
  const { announcements, isLoading, isError } = useAnnouncements();
  const [filter, setFilter] = useState<string>("all");
  const [open, setOpen] = useState<Announcement | null>(null);
  const [signup, setSignup] = useState(false);

  const feature = announcements.find((a) => a.pinned);
  const rows = announcements.filter((a) => a.id !== feature?.id && (filter === "all" || a.kind === filter));

  return (
    <main className="pb-[110px]">
      <section className="px-page pt-14 pb-12">
        <Reveal className="gx items-end">
          <span className="eyebrow">
            Announcements<small>What is coming</small>
          </span>
          <h1 className="h-page m-0">What is happening around Old Time Power.</h1>
        </Reveal>
      </section>

      {feature && (
        <section aria-label="Pinned" className="relative min-h-[460px] flex flex-col justify-end overflow-hidden text-[#F3EBE2] bg-[#0C0A09]">
          <ParallaxImage src={feature.graphicUrl ?? img("curtain")} eager />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[rgba(12,10,9,0.35)] to-[rgba(12,10,9,0.9)]" />
          <Reveal className="px-page relative flex flex-col gap-5 py-14 max-w-[900px]">
            <span className="eyebrow">
              Pinned · {feature.kind === "event" ? longDate(feature.publishedAt) : "Notice"}
            </span>
            <h2 className="h-section m-0">{feature.title}</h2>
            <p className="m-0 leading-relaxed text-[rgba(243,235,226,0.85)] max-w-[620px]">{stripHtml(feature.contentHtml).slice(0, 220)}</p>
            {feature.verse && <span className="serif italic text-[#EFC64E]">{feature.verse}</span>}
            <div className="flex flex-wrap gap-3">
              <button type="button" className="chip chip-light" onClick={() => setOpen(feature)}>(read more)</button>
              {feature.kind === "event" && (
                <button type="button" className="chip chip-light" onClick={() => addToCalendar(feature)}>(add to my calendar)</button>
              )}
              <button type="button" className="chip-text" aria-expanded={signup} onClick={() => setSignup((v) => !v)}>
                (get daily readings by email)
              </button>
            </div>
            {signup && (
              <div className="max-w-md">
                <SignupForm tag="daily-readings" cta="(subscribe)" />
              </div>
            )}
          </Reveal>
        </section>
      )}

      <section className="px-page pt-14 flex flex-col gap-6">
        <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter announcements">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)} className={`pill ${filter === f.id ? "pill-active" : ""}`}>
              {f.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="h-40 bg-[var(--o-chip)] animate-pulse" aria-busy="true" />
        ) : !rows.length ? (
          <p className="serif italic text-xl text-[var(--o-mute)] text-center py-16 m-0">
            {isError ? "Announcements could not be loaded." : "Nothing here just now."}
          </p>
        ) : (
          <Stagger key={filter} className="flex flex-col border-t border-[var(--o-line2)]">
            <AnimatePresence>
              {rows.map((a, i) => (
                <StaggerItem key={a.id}>
                  <motion.button
                    type="button"
                    layout
                    transition={{ ease: EASE }}
                    onClick={() => setOpen(a)}
                    className="group zoom row-hover w-full grid gap-6 items-center py-7 px-0 bg-transparent border-0 border-b border-solid border-[var(--o-line)] text-left cursor-pointer grid-cols-1 min-[861px]:grid-cols-[180px_minmax(0,1fr)_240px]"
                  >
                    <span className="serif text-[34px] leading-none">{dayMonth(a.publishedAt)}</span>
                    <span className="flex flex-col gap-2">
                      <span className="eyebrow text-[var(--o-ember-ink)]">{a.kind}</span>
                      <span className="serif text-[28px] leading-[1.15] group-hover:text-[var(--o-ember-ink)] transition-colors">{a.title}</span>
                      <span className="text-[13px] leading-relaxed text-[var(--o-mute)]">{stripHtml(a.contentHtml).slice(0, 160)}</span>
                    </span>
                    <span className="ph block aspect-[4/3]">
                      <img src={a.graphicUrl ?? img(ART[i % ART.length])} alt="" loading="lazy" />
                    </span>
                  </motion.button>
                </StaggerItem>
              ))}
            </AnimatePresence>
          </Stagger>
        )}
      </section>

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto rounded-none border-[var(--o-line2)] bg-[var(--o-card)]">
          {open && (
            <>
              <DialogDescription className="eyebrow">
                {open.kind} · {longDate(open.publishedAt)}
              </DialogDescription>
              <DialogTitle className="serif text-[34px] leading-[1.1] font-normal">{open.title}</DialogTitle>
              {open.graphicUrl && (
                <a href={open.graphicUrl} target="_blank" rel="noreferrer">
                  <img src={open.graphicUrl} alt={open.title} className="w-full h-auto" />
                </a>
              )}
              {open.contentHtml && (
                <div className="leading-[1.75] [&_p]:mb-3 [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5" dangerouslySetInnerHTML={{ __html: open.contentHtml }} />
              )}
              {open.verse && <p className="serif italic text-lg m-0 text-[var(--o-ember-ink)]">{open.verse}</p>}
              {open.kind === "event" && (
                <button type="button" className="chip self-start" onClick={() => addToCalendar(open)}>(add to my calendar)</button>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
