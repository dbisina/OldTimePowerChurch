import { useState } from "react";
import { Link } from "wouter";
import { motion, useScroll, useTransform } from "framer-motion";
import { Calendar, Cross, Plus } from "lucide-react";
import { SiFacebook, SiTelegram } from "react-icons/si";
import { Arrow, Eyebrow, Pager, PlayDot, SectionHead, SignupForm } from "@/components/site";
import { EASE, Headline, ParallaxImage, Reveal, Stagger, StaggerItem, Swap, Unveil } from "@/components/motion";
import { useAnnouncements, useGatherings, useNextGathering, useSermons, useTeachings } from "@/lib/content";
import { CHURCH, VERSES, clockLabel, dayMonth, durationLabel, gatheringDay, img, sermonThumb, stripHtml } from "@/lib/church";
import type { Sermon } from "@shared/schema";

interface HomePageProps {
  onConnectClick: () => void;
}

const heroItem = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: EASE },
});

function Avatars({ names, ring }: { names: string[]; ring: string }) {
  return (
    <>
      {names.map((name, i) => (
        <span
          key={name}
          className="block w-[34px] h-[34px] rounded-full overflow-hidden border-2"
          style={{ borderColor: ring, marginLeft: i ? -10 : 0 }}
        >
          <img src={img(name)} alt="" className="w-full h-full object-cover" />
        </span>
      ))}
    </>
  );
}

function Hero({ latest, onConnectClick }: { latest?: Sermon; onConnectClick: () => void }) {
  const next = useNextGathering();
  const { scrollY } = useScroll();
  const drift = useTransform(scrollY, [0, 900], [0, 140]);
  const fade = useTransform(scrollY, [0, 600], [1, 0.25]);
  const today = VERSES[new Date().getDay() % VERSES.length];
  const length = latest ? durationLabel(latest) : null;

  return (
    <section aria-label="Welcome" className="relative min-h-[900px] flex flex-col text-[#F3EBE2] overflow-hidden bg-[#0C0A09]">
      <motion.div className="absolute inset-0" style={{ y: drift }}>
        <motion.img
          src={img("cross")}
          alt="A cross on a mountain ridge as the sun rises over the clouds"
          className="absolute inset-0 w-full h-full object-cover object-[50%_45%] origin-bottom-left"
          initial={{ scale: 1.48, opacity: 0 }}
          animate={{ scale: 1.3, opacity: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
        />
      </motion.div>
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(12,10,9,0.55) 0%, rgba(12,10,9,0.2) 45%, rgba(12,10,9,0) 70%), linear-gradient(180deg, rgba(12,10,9,0.5) 0%, rgba(12,10,9,0) 22%, rgba(12,10,9,0.1) 45%, rgba(12,10,9,0.6) 78%, rgba(12,10,9,0.92) 100%)",
        }}
      />
      <div aria-hidden="true" className="show-sm absolute inset-0 bg-[rgba(12,10,9,0.45)]" />

      <motion.div style={{ opacity: fade }} className="px-page relative flex-1 flex justify-between gap-10 !pt-24 pt-24">
        <div className="flex flex-col justify-end gap-[26px] max-w-[860px] pb-12">
          <motion.div {...heroItem(0.1)} className="flex gap-3.5 flex-wrap items-center">
            <Link
              href="/scripture"
              className="inline-flex flex-col justify-center gap-px px-[18px] py-1.5 rounded-full bg-[rgba(12,10,9,0.35)] border border-[rgba(243,235,226,0.35)] backdrop-blur min-h-11"
            >
              <span className="flex items-center gap-1.5 text-[9px] font-semibold tracking-[0.12em] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#EFC64E] animate-pulse" />
                Today’s reading
              </span>
              <span className="serif text-base leading-tight">{today.ref}</span>
            </Link>
            <span className="text-[10px] font-medium tracking-[0.1em] uppercase opacity-85">{CHURCH.tagline}</span>
          </motion.div>
          <Headline text="He is the Way." italicFrom={2} className="display m-0" />
          <motion.p {...heroItem(0.55)} className="serif m-0 max-w-[560px] leading-[1.35]" style={{ fontSize: "clamp(18px, 1.7vw, 24px)" }}>
            “I am the way, the truth, and the life: no man cometh unto the Father, but by me.”{" "}
            <span className="font-sans text-[10px] font-medium tracking-[0.1em] uppercase whitespace-nowrap">John 14:6</span>
          </motion.p>
          <motion.div {...heroItem(0.7)} className="flex gap-3.5 flex-wrap items-center">
            <Link href="/contact" className="chip chip-light !text-lg">
              (plan a visit)
            </Link>
            <Link href="/sermons" className="serif italic text-lg underline underline-offset-4 decoration-1 lnk">
              (watch live on Sunday)
            </Link>
          </motion.div>
        </div>

        <motion.div {...heroItem(0.85)} className="hide-sm flex flex-col items-end justify-between pb-14">
          <div className="flex gap-2">
            {[
              { href: CHURCH.facebook, label: "Facebook", Icon: SiFacebook },
              { href: CHURCH.telegram, label: "Telegram", Icon: SiTelegram },
            ].map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="w-10 h-10 rounded-full bg-[rgba(243,235,226,0.9)] text-[#0C0A09] flex items-center justify-center transition-transform hover:-translate-y-0.5"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
          <nav aria-label="Quick links" className="flex flex-col items-end gap-3.5 text-sm [text-shadow:0_1px_14px_rgba(12,10,9,0.8)]">
            <Link className="lnk" href="/about">Who we are</Link>
            <Link className="lnk" href="/sermons">Sermons</Link>
            <Link className="lnk" href="/contact">Prayer</Link>
            <button type="button" onClick={onConnectClick} className="lnk flex items-center gap-1.5 mt-3.5 bg-transparent border-0 p-0 text-inherit cursor-pointer">
              Join us <Arrow />
            </button>
            <button type="button" onClick={onConnectClick} aria-label="Join the family" className="flex items-center bg-transparent border-0 p-0 cursor-pointer">
              <Avatars names={["candles", "reading", "pray"]} ring="#F3EBE2" />
              <span className="-ml-2.5 w-[34px] h-[34px] rounded-full bg-[#F3EBE2] text-[#0C0A09] flex items-center justify-center">
                <Plus size={14} />
              </span>
            </button>
          </nav>
        </motion.div>
      </motion.div>

      <motion.div {...heroItem(0.9)} className="g4 relative !gap-0 min-h-[250px]">
        <div className="relative overflow-hidden min-h-[250px] zoom">
          <img src={img("reading")} alt="Hands turning the pages of a Bible" className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="bg-[#0C0A09] p-7 flex flex-col justify-between gap-5">
          <span aria-hidden="true" className="serif text-[56px] leading-[0.5] text-[#F0561D]">“</span>
          <p className="m-0 text-sm leading-relaxed text-[rgba(243,235,226,0.88)] max-w-[260px]">
            We want to be a family where anyone can meet Jesus, open the Word, and be filled with the Spirit.
          </p>
        </div>
        <Link href={latest ? `/sermons/${latest.slug}` : "/sermons"} aria-label="Watch the latest sermon" className="group zoom relative block overflow-hidden min-h-[250px]">
          <img src={img("pray")} alt="Hands folded in prayer over an open Bible" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <PlayDot size={56} />
          </span>
          <span className="absolute left-[18px] bottom-4 text-[10px] font-medium tracking-[0.1em] uppercase">
            Latest sermon{length ? ` · ${length}` : ""}
          </span>
        </Link>
        <Link href="/contact" className="group relative flex flex-col justify-between gap-[18px] bg-[#F1EAE0] text-[#17110E] px-7 py-[26px]">
          <span className="absolute top-[22px] right-6 text-[#E5521A] transition-transform duration-500 group-hover:rotate-12">
            <Cross size={24} strokeWidth={1.2} />
          </span>
          <span className="flex flex-col gap-2">
            <span className="serif text-3xl leading-[1.05]">{next.day} worship</span>
            <span className="text-[13px] text-[#4A3F37]">
              {next.name}
              <br />
              {next.time} · in{" "}
              <span className="tabular-nums">
                {next.days > 0 && `${next.days}d `}{String(next.hours).padStart(2, "0")}h {String(next.mins).padStart(2, "0")}m
              </span>
            </span>
          </span>
          <span className="flex items-center gap-1.5 text-[13px] underline underline-offset-4">
            Plan your visit <Arrow />
          </span>
        </Link>
      </motion.div>
    </section>
  );
}

function AboutIntro() {
  return (
    <section aria-labelledby="about-h" className="px-page flex flex-col gap-[88px] pt-[120px] pb-[110px]">
      <Reveal>
        <SectionHead
          id="about-h"
          label="About us"
          sub="01 • 06"
          align="right"
          title="A house of prayer where Jesus is lifted up, the Word is opened, and the old paths are walked again."
        />
      </Reveal>
      <div className="grid gap-10 items-end grid-cols-1 min-[861px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)]">
        <Reveal className="flex flex-col gap-[22px] max-w-[300px]">
          <img src={img("dome-bw")} alt="Light through a church dome, in black and white" className="w-[120px] h-[150px] object-cover" />
          <h3 className="serif m-0 text-2xl leading-[1.15]">Where Scripture, Spirit and family meet in quiet strength</h3>
          <p className="m-0 text-xs leading-[1.65] text-[var(--o-mute)]">
            We believe the Bible is the inspired Word of God, that salvation is by grace through faith in Jesus Christ, and
            that every believer can be baptised and empowered by the Holy Spirit.
          </p>
          <div>
            <Link href="/about" className="chip">(about us)</Link>
          </div>
        </Reveal>
        <div className="hide-sm" />
        <Unveil src={img("biblecandle")} alt="An open Bible lit by a single candle" className="aspect-[4/5] arch" />
      </div>
    </section>
  );
}

function Gatherings() {
  const gatherings = useGatherings();
  return (
    <section aria-labelledby="gather-h" className="px-page flex flex-col gap-12 pt-5 pb-[110px]">
      <Reveal>
        <SectionHead id="gather-h" label="Gatherings" sub="02 • 06" title="Three gatherings, every week." />
      </Reveal>
      <Stagger className="g3 !gap-4">
        {gatherings.map((s) => (
          <StaggerItem key={s.key} className="h-full">
            <article className="zoom h-full flex flex-col overflow-hidden rounded-[14px] border border-[var(--o-line)] bg-[var(--o-card)] transition-transform duration-500 hover:-translate-y-1.5">
              <div className="ph relative aspect-[16/10]">
                <img src={s.image} alt={s.alt} loading="lazy" />
                <span className="absolute top-3.5 left-3.5 rounded-full bg-[rgba(12,10,9,0.6)] text-[#F3EBE2] px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] uppercase">
                  {s.day}
                </span>
              </div>
              <div className="flex flex-col gap-3.5 flex-1 px-[22px] pt-[22px] pb-6">
                <span className="serif text-[28px] leading-[1.08]">{s.name}</span>
                <span className="text-xs text-[var(--o-mute)]">{CHURCH.city}</span>
                <span className="flex flex-col gap-1 mt-1">
                  <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[var(--o-ember-ink)]">Service time</span>
                  <span>
                    {s.day} {clockLabel(s.hour, s.minute)}
                  </span>
                </span>
                <span className="text-[13px] leading-relaxed text-[var(--o-mute)] flex-1">{s.description}</span>
                <Link href="/contact" className="pill self-start mt-1.5">Learn more</Link>
              </div>
            </article>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

function CallBand() {
  return (
    <section aria-label="Find your place" className="relative min-h-[460px] flex flex-col justify-end overflow-hidden text-[#F3EBE2] bg-[#0C0A09]">
      <ParallaxImage src={img("rays")} alt="Sun rays breaking through golden clouds" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-[rgba(12,10,9,0.1)] to-[rgba(12,10,9,0.7)]" />
      <div className="px-page relative flex flex-col gap-9 pt-[60px] pb-12">
        <Reveal className="flex flex-col gap-2">
          <h2 className="serif m-0 leading-[0.95] tracking-[-0.02em]" style={{ fontSize: "clamp(48px, 7vw, 112px)" }}>
            Old Time Power
          </h2>
          <p className="m-0 text-lg font-medium">
            Preparing the way <span className="text-[#FFB48A]">for the Lord, in Warri</span>
          </p>
        </Reveal>
        <Stagger className="stack-sm flex gap-3.5 justify-end">
          {[
            ["Join a service", "/contact"],
            ["Why we exist", "/about"],
            ["Send a prayer", "/contact"],
          ].map(([label, href]) => (
            <StaggerItem key={label}>
              <Link
                href={href}
                className="block min-w-[210px] text-center rounded-full bg-[#F3D6C2] text-[#17110E] px-7 py-5 text-xs font-semibold tracking-[0.12em] uppercase transition-all hover:bg-[#F3EBE2] hover:-translate-y-0.5"
              >
                {label}
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function VerseBand() {
  const [index, setIndex] = useState(() => new Date().getDay() % VERSES.length);
  const [signup, setSignup] = useState(false);
  const verse = VERSES[index];
  return (
    <section aria-label="Scripture for the week" className="relative min-h-[640px] flex flex-col overflow-hidden text-[#F3EBE2] bg-[#0C0A09]">
      <ParallaxImage src={img("curtain")} position="50% 75%" />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(12,10,9,0.8) 0%, rgba(12,10,9,0) 30%, rgba(12,10,9,0) 70%, rgba(12,10,9,0.5) 100%)",
        }}
      />
      <div className="px-page relative flex-1 flex flex-col justify-between gap-[60px] pt-11 pb-10">
        <div className="flex justify-between">
          <Eyebrow label="Scripture" sub="03 • 06" />
          <span className="text-[10px] tracking-[0.1em] uppercase text-right leading-tight">
            Daily word
            <br />
            <span className="opacity-70">{verse.ref} · KJV</span>
          </span>
        </div>
        <div className="flex flex-col items-center gap-[30px] text-center max-w-[980px] mx-auto">
          <Swap id={index}>
            <p className="serif m-0 leading-[1.14] tracking-[-0.01em]" style={{ fontSize: "clamp(32px, 4.2vw, 64px)" }}>
              {verse.text}
            </p>
          </Swap>
          <div className="flex gap-3 flex-wrap justify-center">
            <Link href="/scripture" className="chip chip-light">(read in context)</Link>
            <button type="button" className="chip chip-light" onClick={() => setSignup((v) => !v)} aria-expanded={signup}>
              (get the daily word by email)
            </button>
          </div>
          {signup && (
            <Reveal className="w-full max-w-md text-left">
              <SignupForm tag="daily-readings" cta="(subscribe)" />
            </Reveal>
          )}
        </div>
        <Pager index={index} total={VERSES.length} onChange={setIndex} />
      </div>
    </section>
  );
}

function LatestSermon({ sermon }: { sermon?: Sermon }) {
  if (!sermon) return null;
  const length = durationLabel(sermon);
  const href = `/sermons/${sermon.slug}`;
  return (
    <section aria-labelledby="latest-h" className="px-page flex flex-col gap-14 pt-[120px] pb-[100px]">
      <Reveal>
        <SectionHead id="latest-h" label="Sermons" sub="04 • 06" align="right" title="This week’s word, preached and written." />
      </Reveal>
      <div className="grid gap-10 grid-cols-1 min-[861px]:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Reveal className="h-full">
          <Link href={href} aria-label={`Play: ${sermon.title}`} className="group zoom ph relative block h-full aspect-[16/10] text-[#F3EBE2]">
            <img src={sermonThumb(sermon)} alt="" loading="lazy" />
            <span className="absolute left-5 bottom-[18px] flex items-center gap-2.5 text-xs [text-shadow:0_1px_10px_rgba(0,0,0,0.8)]">
              <PlayDot />
              Watch{length ? ` · ${length}` : ""}
            </span>
          </Link>
        </Reveal>
        <Reveal delay={0.12} className="flex flex-col justify-between gap-7 border-t border-[var(--o-line)] pt-4">
          <div className="flex justify-between text-[10px] font-medium tracking-[0.1em] uppercase leading-tight">
            <span>
              Latest sermon
              <br />
              <span className="opacity-70">{gatheringDay(sermon.serviceDay)} service</span>
            </span>
            <span className="text-right">
              {sermon.preacher}
              <br />
              <span className="opacity-70">{dayMonth(sermon.date)}</span>
            </span>
          </div>
          <div className="flex flex-col gap-[18px]">
            <p className="serif m-0 text-[40px] leading-[1.08] tracking-[-0.01em]">{sermon.title}</p>
            {sermon.excerpt && <p className="m-0 text-xs leading-[1.65] text-[var(--o-mute)] max-w-[380px]">{sermon.excerpt}</p>}
            {!!sermon.scriptures?.length && (
              <p className="serif italic m-0 text-[15px] text-[var(--o-mute)]">{sermon.scriptures.slice(0, 3).join(" · ")}</p>
            )}
          </div>
          <div className="flex gap-3 flex-wrap">
            <Link href={href} className="chip">(watch the sermon)</Link>
            <Link href="/scripture" className="chip-text">(read the teaching)</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Around({ latest }: { latest?: Sermon }) {
  const { announcements } = useAnnouncements();
  const shown = announcements.filter((a) => a.showOnHome).slice(0, 5);

  const cards = [
    ...(latest
      ? [{ key: "sermon", tag: "Message", image: sermonThumb(latest), title: latest.title, dek: "The latest sermon, with its outline and passages.", href: `/sermons/${latest.slug}` }]
      : []),
    ...shown.map((a, i) => ({
      key: a.id,
      tag: a.kind === "event" ? dayMonth(a.publishedAt) : "Notice",
      image: a.graphicUrl ?? img(["candles-bw", "pray", "biblecandle", "stage"][i % 4]),
      title: a.title,
      dek: stripHtml(a.contentHtml).slice(0, 110),
      href: "/announcements",
    })),
    { key: "study", tag: "Connect", image: img("reading"), title: "Tuesday Bible study", dek: "Bring a Bible and a question. We read together, slowly.", href: "/contact" },
  ];

  return (
    <section aria-labelledby="around-h" className="px-page flex flex-col gap-7 pt-5 pb-[110px]">
      <div className="flex justify-between items-end gap-4 border-b border-[var(--o-line2)] pb-4">
        <h2 id="around-h" className="serif m-0 leading-[1.05]" style={{ fontSize: "clamp(32px, 3.4vw, 52px)" }}>
          Around Old Time Power
        </h2>
        <Link href="/announcements" className="chip-text hide-sm">(all announcements)</Link>
      </div>
      <Stagger className="nosb grid grid-flow-col auto-cols-[minmax(270px,1fr)] gap-3.5 overflow-x-auto snap-x">
        {cards.map((c) => (
          <StaggerItem key={c.key} className="snap-start h-full">
            <Link href={c.href} className="zoom h-full flex flex-col overflow-hidden rounded-[14px] border border-[var(--o-line)] bg-[var(--o-card)]">
              <span className="ph relative block aspect-[4/3]">
                <img src={c.image} alt="" loading="lazy" />
                <span className="absolute top-3.5 left-3.5 rounded-full bg-[rgba(12,10,9,0.55)] text-[#F3EBE2] px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase">
                  {c.tag}
                </span>
              </span>
              <span className="flex flex-col gap-2.5 flex-1 px-[18px] pt-[18px] pb-5">
                <span className="serif text-[22px] leading-[1.12]">{c.title}</span>
                <span className="text-xs leading-relaxed text-[var(--o-mute)] flex-1">{c.dek}</span>
                <span className="pill self-start mt-1.5 !text-[10px]">Learn more</span>
              </span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

function Belong({ onConnectClick }: { onConnectClick: () => void }) {
  return (
    <section aria-labelledby="belong-h" className="px-page pt-5 pb-[120px]">
      <Stagger className="grid gap-[18px] grid-cols-1 min-[861px]:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.9fr)]">
        <StaggerItem className="flex flex-col justify-between gap-8 py-2 pr-3">
          <div className="flex flex-col gap-[18px]">
            <Eyebrow label="Belong" sub="05 • 06" />
            <h2 id="belong-h" className="serif m-0 leading-[1.02] tracking-[-0.02em]" style={{ fontSize: "clamp(40px, 4.4vw, 66px)" }}>
              Together in prayer and in the Word.
            </h2>
            <p className="m-0 text-sm leading-[1.65] text-[var(--o-mute)] max-w-[360px]">
              Find peace, purpose and a true sense of belonging as you walk with Jesus alongside a church family that prays
              for you by name.
            </p>
          </div>
          <div className="flex items-center gap-3.5">
            <span className="flex">
              <Avatars names={["candles", "reading", "pray"]} ring="var(--o-bg)" />
            </span>
            <span className="text-[13px] leading-snug">
              <span className="serif text-[22px]">One family</span>
              <br />
              <span className="text-[var(--o-mute)]">many tribes, one Lord</span>
            </span>
          </div>
          <div>
            <button type="button" onClick={onConnectClick} className="group inline-flex items-center gap-2.5 rounded-full border-0 bg-[var(--o-ember)] text-[#170A04] py-2 pr-2 pl-5 text-[13px] font-semibold cursor-pointer">
              Join us
              <span className="w-[30px] h-[30px] rounded-full bg-[#170A04] text-[#F3EBE2] flex items-center justify-center transition-transform group-hover:rotate-45">
                <Arrow />
              </span>
            </button>
          </div>
        </StaggerItem>
        <StaggerItem>
          <Link href="/contact" className="zoom relative block h-full min-h-[520px] rounded-[22px] overflow-hidden bg-[#1A1512]">
            <img src={img("worship")} alt="A worshipper with a hand raised in a warm-lit room" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
            <span className="serif absolute inset-x-[18px] bottom-[18px] rounded-2xl bg-[rgba(243,235,226,0.94)] text-[#17110E] px-[18px] py-3.5 text-[22px] leading-[1.15]">
              Share your <em className="text-[#B23C0D]">story</em> with us
            </span>
          </Link>
        </StaggerItem>
        <StaggerItem className="flex flex-col gap-[18px]">
          <div className="flex flex-col gap-3.5 rounded-[22px] border border-[var(--o-line)] bg-[var(--o-card)] p-[22px]">
            <span className="flex items-center justify-between">
              <span className="w-11 h-11 rounded-full bg-[var(--o-chip)] flex items-center justify-center text-[var(--o-ember-ink)]">
                <Calendar size={18} strokeWidth={1.6} />
              </span>
              <span className="serif text-[52px] leading-none">3×</span>
            </span>
            <span className="text-[13px] leading-relaxed text-[var(--o-mute)]">
              We gather every Sunday, Tuesday and Friday to worship, open the Scriptures and pray. There is always a next
              time to come.
            </span>
          </div>
          <div className="zoom relative flex-1 min-h-[260px] rounded-[22px] overflow-hidden bg-[#1A1512]">
            <img src={img("candles")} alt="Candles burning in a dark church" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
            <span className="serif absolute inset-x-4 bottom-4 rounded-[14px] bg-[rgba(243,235,226,0.94)] text-[#17110E] px-4 py-3 text-[19px] leading-tight">
              Let your <em className="text-[#B23C0D]">light</em> so shine{" "}
              <span className="font-sans text-[10px] font-medium tracking-[0.1em] uppercase whitespace-nowrap">Matthew 5:16</span>
            </span>
          </div>
        </StaggerItem>
      </Stagger>
    </section>
  );
}

const FAQS = [
  {
    q: "Is Old Time Power a church for me?",
    a: "If you are curious, hurting, far from God or long in the faith, you are welcome. Come as you are. You will find an open Bible, honest prayer and people who will remember your name.",
  },
  {
    q: "What happens at a service?",
    a: "Sundays begin with praise and worship, then the preaching of the Word and a time of prayer. Tuesdays are slower, an open Bible and teaching verse by verse. Fridays are given to prayer and the work of the Holy Spirit.",
  },
  {
    q: "Can I watch if I cannot be there?",
    a: "Yes. Sermons are posted on the Sermons page, with the outline and every passage mentioned, so you can read along wherever you are.",
  },
];

export function Faq({ label = "06 • 06" }: { label?: string }) {
  const [index, setIndex] = useState(0);
  const faq = FAQS[index];
  return (
    <section aria-label="Questions" className="bg-[#F1EAE0] text-[#17110E]">
      <div className="px-page grid gap-10 items-start pt-[72px] pb-20 grid-cols-1 min-[861px]:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)]">
        <Eyebrow label="Questions" sub={label} />
        <Swap id={index}>
          <h2 className="serif m-0 text-[40px] leading-[1.1] tracking-[-0.01em]">{faq.q}</h2>
        </Swap>
        <div className="flex flex-col gap-10">
          <Swap id={index}>
            <p className="m-0 text-[13px] leading-[1.65] text-[#4A3F37]">{faq.a}</p>
          </Swap>
          <div className="flex justify-between items-center">
            <span className="serif text-[26px]">
              0{index + 1} <span className="text-[15px]">– 0{FAQS.length}</span>
            </span>
            <button type="button" onClick={() => setIndex((index + 1) % FAQS.length)} className="chip-text !text-lg min-h-11">
              (next)
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

const RATIOS = ["aspect-[4/5]", "aspect-[4/3]", "aspect-[4/5]"];
const FALLBACKS = ["john-bw", "hands", "pews-bw"];

function TeachingsRow() {
  const { teachings } = useTeachings();
  const [page, setPage] = useState(0);
  if (!teachings.length) return null;
  const pages = Math.ceil(teachings.length / 3);
  const shown = teachings.slice(page * 3, page * 3 + 3);

  return (
    <section aria-labelledby="teach-h" className="px-page flex flex-col gap-11 pt-[110px] pb-[100px]">
      <Reveal className="gx">
        <Eyebrow label="Teachings" sub="Read along" />
        <h2 id="teach-h" className="serif m-0 leading-[1.15]" style={{ fontSize: "clamp(28px, 2.6vw, 40px)" }}>
          You are not alone. Read slowly through the Scriptures with us, one teaching at a time.
        </h2>
      </Reveal>
      <Swap id={page}>
        <Stagger className="grid gap-4 items-end grid-cols-1 min-[861px]:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,0.8fr)]">
          {shown.map((t, i) => (
            <StaggerItem key={t.id}>
              <Link href={`/scripture/${t.slug}`} className="zoom flex flex-col gap-3">
                <span className={`ph block ${RATIOS[i]}`}>
                  <img src={t.coverUrl ?? img(FALLBACKS[i])} alt="" loading="lazy" />
                </span>
                <span className="text-[10px] font-medium tracking-[0.1em] uppercase text-[var(--o-mute)]">
                  {t.kind}
                  {t.ref ? ` · ${t.ref}` : ""}
                </span>
                <span className="text-sm leading-snug max-w-[280px]">{t.title}</span>
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </Swap>
      <Pager index={page} total={pages} onChange={setPage} />
    </section>
  );
}

export default function HomePage({ onConnectClick }: HomePageProps) {
  const { sermons } = useSermons();
  const latest = sermons[0];

  return (
    <main>
      <Hero latest={latest} onConnectClick={onConnectClick} />
      <AboutIntro />
      <Gatherings />
      <CallBand />
      <VerseBand />
      <LatestSermon sermon={latest} />
      <Around latest={latest} />
      <Belong onConnectClick={onConnectClick} />
      <Faq />
      <TeachingsRow />
    </main>
  );
}
