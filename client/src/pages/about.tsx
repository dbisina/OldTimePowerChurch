import { useState } from "react";
import { Link } from "wouter";
import { Eyebrow } from "@/components/site";
import { Collapse, ParallaxImage, Reveal, Stagger, StaggerItem, Unveil } from "@/components/motion";
import { img } from "@/lib/church";

const PILLARS = [
  { title: "Our vision", body: "To see a generation awakened to the power of revival and transformed by the presence of God." },
  { title: "Our mission", body: "To make disciples through Scripture-centred teaching, Spirit empowerment, and loving community." },
  { title: "Our community", body: "A diverse family united by faith, growing together in love and service to one another." },
];

const BELIEFS = [
  {
    title: "The Holy Bible",
    body: "We believe the Bible is the inspired, infallible Word of God and our final authority in all matters of faith and practice.",
    ref: "2 Timothy 3:16",
  },
  {
    title: "Salvation by Grace",
    body: "We believe that salvation is by grace through faith in Jesus Christ alone, not by works.",
    ref: "Ephesians 2:8–9",
  },
  {
    title: "The Holy Spirit",
    body: "We believe in the baptism and empowerment of the Holy Spirit for every believer.",
    ref: "Acts 1:8",
  },
  {
    title: "The Second Coming",
    body: "We believe in the literal, physical return of Jesus Christ to establish His kingdom.",
    ref: "Acts 1:11",
  },
];

// Portraits can be added by giving a leader an `image` path.
const LEADERS: { name: string; role: string; initials: string; image?: string }[] = [
  { name: "Pastor John Bisina", role: "Senior Pastor", initials: "JB" },
  { name: "Oluranti Rosemary Bisina", role: "Women Coordinator", initials: "ORB" },
];

export default function AboutPage() {
  const [open, setOpen] = useState(0);

  return (
    <main>
      <section className="px-page pt-14 pb-16">
        <Reveal className="gx items-end">
          <Eyebrow label="About us" sub="01 • 04" />
          <h1 className="h-page m-0">A revival church preparing the way for the Lord, one generation at a time.</h1>
        </Reveal>
      </section>

      <section className="px-page flex flex-col gap-14 pb-[110px]">
        <Unveil src={img("cathedral")} alt="A cathedral nave with light falling toward a hanging cross" className="aspect-[16/11] min-[861px]:aspect-[16/8]" />
        <Reveal className="gx">
          <p className="serif m-0 text-[28px] leading-[1.3]">
            Old Time Power Church gathers in Warri, Delta State, around an open Bible and an open heaven.
          </p>
          <p className="m-0 text-base leading-[1.75] text-[var(--o-mute)] max-w-[620px]">
            We are a family that believes the God of the old revivals has not changed. We teach the Scriptures carefully,
            pray expecting answers, and make room for the Holy Spirit to move, three times every week.
          </p>
        </Reveal>
      </section>

      <section aria-label="Vision, mission and community" className="px-page pb-[110px]">
        <Stagger className="g3">
          {PILLARS.map((p, i) => (
            <StaggerItem key={p.title} className="flex flex-col gap-4 border-t border-[var(--o-line2)] pt-5">
              <span className="flex justify-between items-baseline">
                <span className="serif text-[28px]">{p.title}</span>
                <span className="serif italic text-[var(--o-ember-ink)]">0{i + 1}</span>
              </span>
              <p className="m-0 text-sm leading-relaxed text-[var(--o-mute)]">{p.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section aria-labelledby="beliefs-h" className="relative overflow-hidden text-[#F3EBE2] bg-[#0C0A09]">
        <ParallaxImage src={img("curtain")} />
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(12,10,9,0.78)]" />
        <div className="px-page relative gx py-[100px]">
          <Reveal>
            <Eyebrow label="What we believe" sub="02 • 04" />
            <h2 id="beliefs-h" className="h-section mt-6 mb-0">Four things we hold fast.</h2>
          </Reveal>
          <Stagger className="border-t border-[rgba(243,235,226,0.25)]">
            {BELIEFS.map((b, i) => (
              <StaggerItem key={b.title} className="border-b border-[rgba(243,235,226,0.25)]">
                <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="w-full flex justify-between items-baseline gap-5 bg-transparent border-0 py-6 text-left cursor-pointer text-inherit">
                  <span className="flex items-baseline gap-5">
                    <span className="serif italic text-sm opacity-70">0{i + 1}</span>
                    <span className="serif text-[clamp(24px,2.6vw,36px)] leading-tight">{b.title}</span>
                  </span>
                  <span aria-hidden="true" className={`serif text-3xl leading-none transition-transform duration-300 ${open === i ? "rotate-45" : ""}`}>+</span>
                </button>
                <Collapse open={open === i}>
                  <div className="pb-6 pl-10 flex flex-col gap-3 max-w-[560px]">
                    <p className="m-0 leading-[1.7] text-[rgba(243,235,226,0.85)]">{b.body}</p>
                    <span className="serif italic text-[#EFC64E]">{b.ref}</span>
                  </div>
                </Collapse>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      <section aria-labelledby="lead-h" className="px-page flex flex-col gap-12 py-[110px]">
        <Reveal className="gx">
          <Eyebrow label="Leadership" sub="03 • 04" />
          <h2 id="lead-h" className="h-section m-0">Shepherds who serve the house.</h2>
        </Reveal>
        <Stagger className="grid gap-4 grid-cols-1 min-[861px]:grid-cols-[repeat(2,minmax(0,380px))] min-[861px]:justify-end">
          {LEADERS.map((l) => (
            <StaggerItem key={l.name} className="flex flex-col gap-3">
              <div className="ph aspect-[4/5] flex items-center justify-center">
                {l.image ? (
                  <img src={l.image} alt={l.name} loading="lazy" />
                ) : (
                  <span aria-hidden="true" className="serif italic text-6xl text-[rgba(243,235,226,0.35)]">{l.initials}</span>
                )}
              </div>
              <span className="serif text-[26px] leading-tight">{l.name}</span>
              <span className="eyebrow text-[var(--o-mute)]">{l.role}</span>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section aria-label="A common question" className="bg-[#F1EAE0] text-[#17110E]">
        <div className="px-page gx py-20">
          <Eyebrow label="Questions" sub="04 • 04" />
          <Reveal className="flex flex-col gap-6 max-w-[760px]">
            <h2 className="h-section m-0">Is Old Time Power a religious club?</h2>
            <p className="m-0 text-[15px] leading-[1.7] text-[#4A3F37]">
              No. It is a family of ordinary people who have met an extraordinary God. You do not need to know the songs, own
              a Bible or have your life in order to come. Sit anywhere. Ask anything.
            </p>
            <div>
              <Link href="/contact" className="chip !bg-[#17110E] !text-[#F1EAE0]">(plan your first visit)</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </main>
  );
}
