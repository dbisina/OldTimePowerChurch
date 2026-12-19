import { Thumb } from "@/components/Thumb";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { motion, useScroll, useSpring } from "framer-motion";
import { SignupForm } from "@/components/site";
import { WrittenStudies } from "@/components/WrittenStudies";
import { Headline, Reveal, Stagger, StaggerItem, Unveil } from "@/components/motion";
import { TeachingBlocks, VersePanel } from "@/components/TeachingBlocks";
import { useSermons, useTeachings } from "@/lib/content";
import { findReferences, type Translation } from "@/lib/scripture";
import { img, thumbSources, VERSES, youtubeId } from "@/lib/church";
import type { Teaching } from "@shared/schema";

const SIZES = [16, 18, 20];
const SAVED = "otp-saved-teachings";

const readSaved = (): string[] => JSON.parse(localStorage.getItem(SAVED) ?? "[]");

function plainText(t: Teaching) {
  return t.blocks
    .map((b) => [b.term, b.text, b.ref, ...(b.refs ?? [])].filter(Boolean).join(". "))
    .join(". ")
    .replace(/\*\*|__|\*/g, "");
}

function Reader({ teaching, all }: { teaching: Teaching; all: Teaching[] }) {
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [percent, setPercent] = useState(0);
  const [size, setSize] = useState(() => Number(localStorage.getItem("otp-text-size") ?? 1));
  const [translation, setTranslation] = useState<Translation>("kjv");
  const [saved, setSaved] = useState(() => readSaved().includes(teaching.slug));
  const [speaking, setSpeaking] = useState(false);
  const { sermons } = useSermons();

  useEffect(() => scrollYProgress.on("change", (v) => setPercent(Math.round(v * 100))), [scrollYProgress]);
  useEffect(() => localStorage.setItem("otp-text-size", String(size)), [size]);
  useEffect(() => () => window.speechSynthesis?.cancel(), [teaching.id]);

  const text = useMemo(() => plainText(teaching), [teaching]);
  const minutes = Math.max(1, Math.round(text.split(/\s+/).length / 200));
  const listenMinutes = Math.max(1, Math.round(text.split(/\s+/).length / 150));
  const sections = teaching.blocks.filter((b) => b.type === "h2").map((b) => b.text ?? "");
  const passages = useMemo(
    () =>
      Array.from(
        new Set([
          ...(teaching.passages ?? []),
          ...teaching.blocks.flatMap((b) => [b.ref, ...(b.refs ?? []), ...findReferences(b.text ?? "")]),
        ]),
      ).filter((r): r is string => !!r),
    [teaching],
  );
  const [rail, setRail] = useState<string | null>(null);
  const railRef = rail ?? passages[0] ?? null;

  const videoId = youtubeId(teaching.videoUrl);
  const sermon = videoId ? sermons.find((s) => youtubeId(s.videoUrl) === videoId) : undefined;
  const series = teaching.series
    ? all.filter((t) => t.series === teaching.series).sort((a, b) => (a.part ?? 0) - (b.part ?? 0))
    : [];
  const at = series.findIndex((t) => t.id === teaching.id);
  const previous = at > 0 ? series[at - 1] : undefined;
  const following = at >= 0 ? series[at + 1] : undefined;

  const listen = () => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    if (speaking) {
      synth.cancel();
      return setSpeaking(false);
    }
    synth.cancel();
    // Long single utterances are cut off by some browsers, so speak sentence by sentence.
    const chunks = `${teaching.title}. ${text}`.match(/[^.!?]+[.!?]*/g) ?? [];
    chunks.forEach((chunk, i) => {
      const u = new SpeechSynthesisUtterance(chunk);
      if (i === chunks.length - 1) u.onend = () => setSpeaking(false);
      synth.speak(u);
    });
    setSpeaking(true);
  };

  const toggleSaved = () => {
    const list = readSaved();
    const next = saved ? list.filter((s) => s !== teaching.slug) : [...list, teaching.slug];
    localStorage.setItem(SAVED, JSON.stringify(next));
    setSaved(!saved);
  };

  return (
    <article>
      <motion.div aria-hidden="true" className="fixed top-0 inset-x-0 h-[3px] bg-[var(--o-ember)] origin-left z-40" style={{ scaleX: bar }} />

      <header className="px-page flex flex-col items-center gap-5 text-center pt-16 pb-12">
        <span className="eyebrow text-[var(--o-ember-ink)]">
          {teaching.series ? `${teaching.series} · Part ${teaching.part ?? at + 1} of ${series.length}` : teaching.kind}
        </span>
        <Headline key={teaching.id} text={teaching.title} className="serif m-0 max-w-[1100px] text-[clamp(48px,6.6vw,104px)] leading-[0.98] tracking-[-0.02em]" />
        {teaching.dek && <p className="serif m-0 text-xl text-[var(--o-mute)] max-w-[640px]">{teaching.dek}</p>}
        <span className="text-xs text-[var(--o-mute)]">
          {teaching.author} · {minutes} min read · {passages.length} passages
        </span>
        <div className="flex gap-2 flex-wrap justify-center">
          <button type="button" className="pill" aria-label="Smaller text" disabled={size === 0} onClick={() => setSize(size - 1)}>A−</button>
          <button type="button" className="pill" aria-label="Larger text" disabled={size === 2} onClick={() => setSize(size + 1)}>A+</button>
          {(["kjv", "web"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={translation === t} className={`pill ${translation === t ? "pill-active" : ""}`} onClick={() => setTranslation(t)}>
              {t.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <figure className="px-page m-0 flex flex-col gap-2">
        <Unveil src={teaching.coverUrl ?? img("pews-bw")} alt="" className="aspect-[16/10] min-[861px]:aspect-[21/8]" />
        {teaching.ref && <figcaption className="serif italic text-sm text-[var(--o-mute)] text-right">{teaching.ref}</figcaption>}
      </figure>

      <div className="px-page pt-[72px] pb-[110px] grid gap-14 items-start grid-cols-1 min-[861px]:grid-cols-[180px_minmax(0,1fr)] min-[1181px]:grid-cols-[220px_minmax(0,1fr)_340px]">
        <aside className="flex flex-col gap-[22px] min-[861px]:sticky min-[861px]:top-6">
          {!!sections.length && (
            <nav aria-label="Contents" className="hide-sm flex flex-col gap-3">
              <span className="eyebrow">
                Contents<small className="tabular-nums">{percent}% read</small>
              </span>
              {sections.map((s, i) => (
                <a key={i} href={`#section-${i}`} className="lnk flex gap-3 border-t border-[var(--o-line)] pt-2.5 text-[13px]">
                  <span className="serif text-[var(--o-faint)]">0{i + 1}</span>
                  {s}
                </a>
              ))}
            </nav>
          )}
          <div className="flex flex-row flex-wrap min-[861px]:flex-col items-start gap-3">
            <button type="button" className="chip" onClick={listen}>
              ({speaking ? "stop listening" : `listen · ${listenMinutes} min`})
            </button>
            <button type="button" className="chip-text" aria-pressed={saved} onClick={toggleSaved}>
              ({saved ? "saved" : "save for later"})
            </button>
            {sermon && (
              <Link href={`/sermons/${sermon.slug}`} className="chip-text">(watch the sermon)</Link>
            )}
          </div>
        </aside>

        <div className="flex flex-col gap-7 min-w-0 max-w-[720px] leading-[1.75]" style={{ fontSize: SIZES[size] ?? 18 }}>
          <TeachingBlocks key={teaching.id} blocks={teaching.blocks} translation={translation} noteKey={`otp-note:${teaching.slug}`} />

          {(previous || following) && (
            <nav aria-label="Series" className="flex justify-between gap-6 border-t border-[var(--o-line2)] pt-6 text-base">
              {previous ? (
                <Link href={`/scripture/${previous.slug}`} className="lnk flex flex-col gap-1">
                  <span className="serif text-sm">(previous part)</span>
                  <span className="serif text-xl">{previous.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {following && (
                <Link href={`/scripture/${following.slug}`} className="lnk flex flex-col gap-1 text-right">
                  <span className="serif text-sm">(next part)</span>
                  <span className="serif text-xl">{following.title}</span>
                </Link>
              )}
            </nav>
          )}
        </div>

        <aside className="hide-md hide-sm flex flex-col gap-5 sticky top-6">
          {!!passages.length && (
            <>
              <span className="eyebrow">Passages</span>
              <div className="flex flex-wrap gap-2">
                {passages.map((ref) => (
                  <button key={ref} type="button" aria-pressed={railRef === ref} onClick={() => setRail(ref)} className={`pill !normal-case !tracking-normal ${railRef === ref ? "pill-active" : ""}`}>
                    {ref}
                  </button>
                ))}
              </div>
              {railRef && <VersePanel key={railRef} reference={railRef} translation={translation} />}
            </>
          )}
          {sermon && (
            <Link href={`/sermons/${sermon.slug}`} className="zoom grid grid-cols-[110px_minmax(0,1fr)] gap-3.5 items-center border-t border-[var(--o-line)] pt-4">
              <span className="ph block aspect-[16/10]">
                <Thumb sources={thumbSources(sermon)} title={sermon.title} />
              </span>
              <span className="serif text-lg leading-tight">{sermon.title}</span>
            </Link>
          )}
        </aside>
      </div>
    </article>
  );
}

function Library({ teachings, current }: { teachings: Teaching[]; current?: string }) {
  const others = teachings.filter((t) => t.id !== current);
  if (!others.length) return null;
  return (
    <section aria-labelledby="more-h" className="px-page pb-[110px] flex flex-col gap-6">
      <h2 id="more-h" className="h-section m-0 border-b border-[var(--o-line2)] pb-4">More teachings</h2>
      <Stagger className="g3 !gap-4">
        {others.map((t) => (
          <StaggerItem key={t.id}>
            <Link href={`/scripture/${t.slug}`} className="zoom flex flex-col gap-3">
              <span className="ph block aspect-[4/3]">
                <Thumb sources={[t.coverUrl]} title={t.title} />
              </span>
              <span className="eyebrow text-[var(--o-mute)]">
                {t.kind}
                {t.ref ? ` · ${t.ref}` : ""}
              </span>
              <span className="serif text-[22px] leading-[1.2]">{t.title}</span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

function Messages() {
  return (
    <section aria-labelledby="written-h" className="px-page pb-[110px] flex flex-col gap-6">
      <h2 id="written-h" className="h-section m-0">From our messages</h2>
      <WrittenStudies />
    </section>
  );
}

export default function ScripturePage() {
  const { slug } = useParams<{ slug?: string }>();
  const { teachings, isLoading } = useTeachings();
  const single = useQuery<Teaching>({ queryKey: [`/api/teachings/${slug}`], enabled: !!slug });
  const teaching = slug ? single.data : (teachings.find((t) => t.featured) ?? teachings[0]);

  if (slug ? single.isLoading : isLoading) {
    return <main className="px-page py-24" aria-busy="true"><div className="h-64 bg-[var(--o-chip)] animate-pulse" /></main>;
  }

  if (!teaching) {
    return (
      <main>
      <div className="px-page flex flex-col items-center gap-8 text-center py-24">
        <span className="eyebrow">Scripture</span>
        <Headline text={slug ? "That teaching is not here." : "Read along with us."} className="h-page m-0" />
        <Reveal className="flex flex-col items-center gap-8">
          <blockquote className="serif italic m-0 text-2xl max-w-[640px] leading-[1.4] text-[var(--o-mute)]">
            “{VERSES[2].text}” {VERSES[2].ref}
          </blockquote>
          <p className="m-0 max-w-md">Read the messages below, or leave your email and we will send the word each week.</p>
          <div className="w-full max-w-md text-left">
            <SignupForm />
          </div>
          <Link href="/sermons" className="chip">(watch the sermons)</Link>
        </Reveal>
      </div>
      {!slug && <Messages />}
      </main>
    );
  }

  return (
    <main>
      <Reader key={teaching.id} teaching={teaching} all={teachings} />
      <Library teachings={teachings} current={teaching.id} />
      {!slug && <Messages />}
    </main>
  );
}
