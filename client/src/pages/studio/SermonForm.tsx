import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { motion } from "framer-motion";
import { Check, Upload, X } from "lucide-react";
import type { Chapter, Sermon, Subscriber } from "@shared/schema";
import { serviceDays, type ServiceDay } from "@shared/schema";
import { OutlineViewer } from "@/components/OutlineViewer";
import { findReferences } from "@/lib/scripture";
import { img, timecode, youtubeId } from "@/lib/church";
import { useGatherings } from "@/lib/content";
import { toast } from "@/hooks/use-toast";
import { Empty, Field, Seg, Shell, Toggle } from "./ui";
import { act, currentUser, dateInput, dateTimeInput, fromSeconds, send, toSeconds, useAdmin, useIsPhone } from "./lib";

const DRAFT_KEY = "studio-sermon-draft";
const STEPS = ["Message", "Details", "Scripture", "Publish"] as const;

interface Form {
  kind: "video" | "text";
  videoUrl: string;
  thumbnailUrl: string;
  trim: "whole" | "custom";
  start: string;
  end: string;
  chapters: { time: string; title: string }[];
  title: string;
  preacher: string;
  date: string;
  serviceDay: ServiceDay;
  series: string;
  part: string;
  excerpt: string;
  outline: string;
  scriptures: string[];
  tags: string[];
  when: "now" | "later";
  publishAt: string;
  featured: boolean;
  notify: boolean;
  allowComments: boolean;
}

/** The service day a date falls on, or Sunday when it is not a service day. */
const dayOf = (date: string): ServiceDay => ({ 2: "tue", 5: "fri" } as Record<number, ServiceDay>)[new Date(`${date}T12:00`).getDay()] ?? "sun";

function blank(): Form {
  const date = dateInput(new Date());
  return {
    kind: "video", videoUrl: "", thumbnailUrl: "", trim: "whole", start: "", end: "", chapters: [],
    title: "", preacher: currentUser()?.username ?? "", date, serviceDay: dayOf(date), series: "", part: "", excerpt: "",
    outline: "", scriptures: [], tags: [], when: "now", publishAt: "", featured: false, notify: true, allowComments: true,
  };
}

function fromSermon(s: Sermon): Form {
  return {
    kind: s.videoUrl ? "video" : "text",
    videoUrl: s.videoUrl ?? "",
    thumbnailUrl: s.thumbnailUrl ?? "",
    trim: s.startSec || s.endSec ? "custom" : "whole",
    start: fromSeconds(s.startSec),
    end: fromSeconds(s.endSec),
    chapters: (s.chapters ?? []).map((c) => ({ time: fromSeconds(c.time) || "0:00", title: c.title })),
    title: s.title,
    preacher: s.preacher,
    date: dateInput(s.date),
    serviceDay: s.serviceDay as ServiceDay,
    series: s.series ?? "",
    part: s.part ? String(s.part) : "",
    excerpt: s.excerpt ?? "",
    outline: s.outline ?? "",
    scriptures: (s.scriptures ?? []).filter(Boolean),
    tags: (s.tags ?? []).filter(Boolean),
    when: s.status === "scheduled" ? "later" : "now",
    publishAt: dateTimeInput(s.publishAt),
    featured: !!s.featured,
    notify: false,
    allowComments: s.allowComments,
  };
}

function loadDraft(): Form {
  try {
    const stored = localStorage.getItem(DRAFT_KEY);
    return stored ? { ...blank(), ...(JSON.parse(stored) as Partial<Form>) } : blank();
  } catch {
    return blank();
  }
}

export function Chips({ values, onChange, placeholder, label }: { values: string[]; onChange: (v: string[]) => void; placeholder: string; label: string }) {
  const [text, setText] = useState("");
  const add = () => {
    const value = text.trim().replace(/,$/, "");
    if (value && !values.includes(value)) onChange([...values, value]);
    setText("");
  };
  return (
    <div className="flex flex-col gap-1.5">
      <span className="s-label">{label}</span>
      <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-[10px] border border-[var(--o-line2)] p-2">
        {values.map((v) => (
          <motion.span layout key={v} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--o-line2)] py-1 pl-2.5 pr-1.5 text-xs">
            {v}
            <button type="button" aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="text-[var(--o-faint)]">
              <X className="h-3 w-3" />
            </button>
          </motion.span>
        ))}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              add();
            }
          }}
          onBlur={add}
          aria-label={label}
          placeholder={placeholder}
          className="h-7 min-w-[160px] flex-1 bg-transparent text-[13px] outline-none"
        />
      </div>
    </div>
  );
}

function Section({ n, title, note, children }: { n: string; title: string; note: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-[var(--o-line)] py-7 first:border-0 first:pt-0 min-[1181px]:grid-cols-[200px_minmax(0,1fr)] min-[1181px]:gap-7">
      <div className="flex flex-col gap-1.5">
        <span className="s-label">{n}</span>
        <h2 className="serif text-[22px] leading-tight">{title}</h2>
        <p className="text-xs text-[var(--o-faint)]">{note}</p>
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

export default function SermonForm() {
  const phone = useIsPhone();
  const [, navigate] = useLocation();
  const search = useSearch();
  const [, params] = useRoute("/sermons/:id");
  const id = params && params.id !== "new" ? params.id : null;
  const { data: sermons } = useAdmin<Sermon[]>("/api/admin/sermons");
  const subscribers = useAdmin<Subscriber[]>("/api/admin/subscribers").data ?? [];
  const gatherings = useGatherings();
  const existing = id ? sermons?.find((s) => s.id === id) : undefined;

  const [form, setForm] = useState<Form>(() => (id ? blank() : loadDraft()));
  const [loaded, setLoaded] = useState(!id);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState("");
  const [preview, setPreview] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Form>) => setForm((prev) => ({ ...prev, ...patch }));

  // Fill the form once when the sermon being edited arrives; later refetches must not overwrite typing.
  useEffect(() => {
    if (existing && !loaded) {
      setForm(fromSermon(existing));
      setLoaded(true);
    }
  }, [existing, loaded]);

  useEffect(() => {
    if (!id) localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form, id]);

  useEffect(() => {
    if (search.includes("youtube")) videoRef.current?.focus();
  }, [search]);

  const fetchDetails = async (url = form.videoUrl) => {
    if (!youtubeId(url)) return toast({ title: "That does not look like a YouTube link", variant: "destructive" });
    setBusy("video");
    try {
      const data = await send<{ title?: string; author?: string; thumbnail?: string }>("GET", `/api/youtube/metadata?url=${encodeURIComponent(url)}`);
      setForm((prev) => ({ ...prev, title: prev.title || data.title || "", thumbnailUrl: data.thumbnail || prev.thumbnailUrl }));
      toast({ title: "Video details filled in" });
    } catch {
      toast({ title: "Could not read that video", description: "Fill the details in by hand." });
    } finally {
      setBusy("");
    }
  };

  const paste = async () => {
    try {
      const url = (await navigator.clipboard.readText()).trim();
      set({ videoUrl: url });
      await fetchDetails(url);
    } catch {
      toast({ title: "Could not read the clipboard", description: "Paste the link into the box instead." });
    }
  };

  const uploadOutline = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(pdf|docx)$/i.test(file.name)) return toast({ title: "Please choose a PDF or DOCX file", variant: "destructive" });
    setBusy("outline");
    try {
      const body = new FormData();
      body.append("document", file);
      const data = await send<{ text: string; filename: string }>("POST", "/api/extract-document", body);
      set({ outline: data.text });
      toast({ title: "Outline added", description: `Text taken from ${data.filename}` });
    } catch (error) {
      toast({ title: "Could not read that file", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    } finally {
      setBusy("");
    }
  };

  const found = findReferences(form.outline).filter((r) => !form.scriptures.includes(r));
  const video = form.kind === "video";
  const thumbnail = form.thumbnailUrl || (youtubeId(form.videoUrl) ? `https://img.youtube.com/vi/${youtubeId(form.videoUrl)}/hqdefault.jpg` : img("stage"));
  const length = form.trim === "custom" && form.end ? toSeconds(form.end) - toSeconds(form.start) : 0;
  const checks: [string, boolean][] = [
    ...(video ? ([["Video linked", !!youtubeId(form.videoUrl)], ["Trimmed to the sermon", form.trim === "custom" && !!form.start]] as [string, boolean][]) : []),
    ["Title and preacher", !!form.title && !!form.preacher],
    [video ? "Outline attached" : "Sermon written", !!form.outline.trim()],
    [`Scripture linked (${form.scriptures.length})`, form.scriptures.length > 0],
    ["Excerpt written", !!form.excerpt.trim()],
  ];

  const save = async (status: "draft" | "published" | "scheduled") => {
    if (!form.title.trim() || !form.preacher.trim() || !form.date) return toast({ title: "Add a title, preacher and date first", variant: "destructive" });
    if (status !== "draft" && video && !youtubeId(form.videoUrl)) return toast({ title: "Add the YouTube link, or switch to a written sermon", variant: "destructive" });
    if (status === "scheduled" && !form.publishAt) return toast({ title: "Choose when it should go live", variant: "destructive" });
    const trimmed = video && form.trim === "custom";
    const chapters: Chapter[] = video ? form.chapters.filter((c) => c.title.trim()).map((c) => ({ time: toSeconds(c.time), title: c.title.trim() })).sort((a, b) => a.time - b.time) : [];
    const payload = {
      title: form.title.trim(),
      preacher: form.preacher.trim(),
      serviceDay: form.serviceDay,
      date: new Date(`${form.date}T12:00`).toISOString(),
      videoUrl: video ? form.videoUrl.trim() || null : null,
      thumbnailUrl: video ? form.thumbnailUrl || null : null,
      startSec: trimmed ? toSeconds(form.start) : 0,
      endSec: trimmed && form.end ? toSeconds(form.end) : null,
      chapters,
      excerpt: form.excerpt.trim() || null,
      outline: form.outline.trim() || null,
      scriptures: form.scriptures,
      tags: form.tags,
      series: form.series.trim() || null,
      part: form.part ? Number(form.part) || null : null,
      featured: form.featured,
      allowComments: form.allowComments,
      status,
      publishAt: status === "scheduled" ? new Date(form.publishAt).toISOString() : null,
      notify: status === "published" && form.notify,
    };
    setBusy("save");
    const ok = await act(
      () => send(id ? "PUT" : "POST", id ? `/api/admin/sermons/${id}` : "/api/admin/sermons", payload),
      status === "draft" ? "Draft saved" : status === "scheduled" ? "Sermon scheduled" : "Sermon published",
    );
    setBusy("");
    if (ok) {
      if (!id) localStorage.removeItem(DRAFT_KEY);
      navigate("/sermons");
    }
  };

  const target = form.when === "later" ? "scheduled" : "published";
  const cta = form.when === "later" ? "Schedule sermon" : existing?.status === "published" ? "Update sermon" : "Publish sermon";
  const series = Array.from(new Set((sermons ?? []).map((s) => s.series).filter(Boolean))) as string[];
  const preachers = Array.from(new Set((sermons ?? []).map((s) => s.preacher)));
  const show = (i: number) => !phone || step === i;

  if (id && sermons && !existing)
    return (
      <Shell crumb={<Link href="/sermons" className="lnk">Sermons</Link>} title="Not found">
        <Empty>That sermon no longer exists.</Empty>
      </Shell>
    );

  const rail = (
    <>
      <span className="s-label">How it will look</span>
      <div className="flex flex-col gap-2.5">
        <span className="relative block aspect-[16/10] overflow-hidden rounded-[10px]">
          <img src={thumbnail} alt="" className="h-full w-full object-cover" />
          {length > 0 && <span className="absolute bottom-2.5 left-2.5 bg-[#F3EBE2] px-1.5 text-[10px] text-[#0C0A09]">{timecode(length)}</span>}
        </span>
        <span className="s-label">{form.date} · {form.serviceDay}</span>
        <span className="serif text-2xl leading-tight">{form.title || "Untitled sermon"}</span>
        <span className="serif text-sm italic text-[var(--o-mute)]">{form.scriptures.slice(0, 2).join(" · ")}{form.scriptures.length > 2 && ` +${form.scriptures.length - 2}`}</span>
        {!!form.outline && <button type="button" className="s-btn self-start" onClick={() => setPreview(true)}>Preview outline</button>}
      </div>
      <div className="flex flex-col gap-2.5 border-t border-[var(--o-line)] pt-4">
        <span className="flex justify-between text-[13px] font-medium">
          Before you publish <span className="text-xs font-normal text-[var(--o-faint)]">{checks.filter((c) => c[1]).length} of {checks.length} ready</span>
        </span>
        {checks.map(([text, ok]) => (
          <span key={text} className="flex items-center gap-2.5 text-[13px]">
            {ok ? <Check className="h-3.5 w-3.5 text-[#3E9B6B]" /> : <span className="mx-[3px] h-2 w-2 rounded-full bg-[var(--o-ember-ink)]" />}
            {text}
          </span>
        ))}
      </div>
      <button type="button" className="s-btn s-primary !h-[42px]" disabled={busy === "save"} onClick={() => save(target)}>{cta}</button>
    </>
  );

  return (
    <Shell
      crumb={<><Link href="/sermons" className="lnk">Sermons</Link> / {id ? "Edit" : "New"}</>}
      title={id ? "Edit sermon" : "Upload a sermon"}
      actions={
        <>
          {!id && !phone && (
            <>
              <span className="flex items-center gap-1.5 text-xs text-[var(--o-faint)]"><span className="h-1.5 w-1.5 rounded-full bg-[#3E9B6B]" />Kept on this device</span>
              <button type="button" className="text-xs text-[var(--o-ember-ink)]" onClick={() => { localStorage.removeItem(DRAFT_KEY); setForm(blank()); }}>Start over</button>
            </>
          )}
          <button type="button" className="s-btn" disabled={busy === "save"} onClick={() => save("draft")}>Save draft</button>
          {!phone && <button type="button" className="s-btn s-primary" disabled={busy === "save"} onClick={() => save(target)}>{cta}</button>}
        </>
      }
      rail={!phone || step === 3 ? rail : undefined}
    >
      {phone && (
        <div className="mb-5 flex gap-1.5">
          {STEPS.map((s, i) => (
            <button key={s} type="button" onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className="flex flex-1 flex-col gap-1.5 text-left">
              <span className={`h-[3px] rounded-full transition-colors ${i <= step ? "bg-[var(--o-ember)]" : "bg-[var(--o-line2)]"}`} />
              <span className={`text-[10px] ${i === step ? "" : "text-[var(--o-faint)]"}`}>{s}</span>
            </button>
          ))}
        </div>
      )}

      {show(0) && (
        <Section n="01" title="The message" note="Link the livestream, or write the sermon out.">
          <div className="grid gap-2.5 min-[861px]:grid-cols-2">
            {([["video", "Video sermon", "YouTube link, trimmed to the message"], ["text", "Written sermon", "Outline or full text, no video"]] as const).map(([key, title, sub]) => (
              <button key={key} type="button" aria-pressed={form.kind === key} onClick={() => set({ kind: key })} className={`flex flex-col gap-1 rounded-xl border px-4 py-3.5 text-left ${form.kind === key ? "border-[var(--o-ink)] bg-[var(--o-chip)]" : "border-[var(--o-line)]"}`}>
                <span className="text-sm font-medium">{title}</span>
                <span className="text-xs text-[var(--o-faint)]">{sub}</span>
              </button>
            ))}
          </div>
          {video && (
            <>
              <Field label="YouTube link">
                <span className="flex flex-wrap gap-2">
                  <input ref={videoRef} type="url" className="s-input min-w-[200px] !flex-1" value={form.videoUrl} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set({ videoUrl: e.target.value, thumbnailUrl: "" })} />
                  <button type="button" className="s-btn !h-[38px]" disabled={busy === "video"} onClick={() => fetchDetails()}>{busy === "video" ? "Reading…" : "Fetch details"}</button>
                  {phone && <button type="button" className="s-btn !h-[38px]" onClick={paste}>Paste from clipboard</button>}
                </span>
              </Field>
              <Field label="Thumbnail link" hint="Leave empty to use YouTube’s">
                <input type="url" className="s-input" value={form.thumbnailUrl} onChange={(e) => set({ thumbnailUrl: e.target.value })} />
              </Field>
              <div className="flex flex-col gap-3 rounded-xl border border-[var(--o-line)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex flex-col">
                    <span className="text-sm font-medium">Trim to the message</span>
                    <span className="text-xs text-[var(--o-faint)]">Viewers start at the sermon, not the start of the stream.</span>
                  </span>
                  <Seg label="Trim" value={form.trim} onChange={(trim) => set({ trim })} options={[["whole", "Whole service"], ["custom", "Sermon only"]]} />
                </div>
                {form.trim === "custom" && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <Field label="Starts at"><input className="s-input" value={form.start} placeholder="41:20" onChange={(e) => set({ start: e.target.value })} /></Field>
                    <Field label="Ends at"><input className="s-input" value={form.end} placeholder="1:39:32" onChange={(e) => set({ end: e.target.value })} /></Field>
                    <Field label="Length"><span className="s-input bg-[var(--o-chip)] tabular-nums">{length > 0 ? timecode(length) : "—"}</span></Field>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2 rounded-xl border border-[var(--o-line)] p-4">
                <span className="text-sm font-medium">Chapter marks</span>
                <span className="text-xs text-[var(--o-faint)]">Times are from the start of the video.</span>
                {form.chapters.map((c, i) => (
                  <div key={i} className="flex gap-2">
                    <input aria-label="Chapter time" className="s-input !w-[96px]" value={c.time} placeholder="12:30" onChange={(e) => set({ chapters: form.chapters.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)) })} />
                    <input aria-label="Chapter title" className="s-input" value={c.title} placeholder="Reading the text" onChange={(e) => set({ chapters: form.chapters.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                    <button type="button" aria-label="Remove chapter" className="s-btn !h-[38px] !px-2" onClick={() => set({ chapters: form.chapters.filter((_, j) => j !== i) })}><X className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
                <button type="button" className="s-btn self-start" onClick={() => set({ chapters: [...form.chapters, { time: "", title: "" }] })}>+ Add chapter</button>
              </div>
            </>
          )}
        </Section>
      )}

      {show(1) && (
        <Section n="02" title="Details" note="How it is listed and found.">
          <Field label="Title"><input className="s-input" value={form.title} onChange={(e) => set({ title: e.target.value })} /></Field>
          <div className="grid gap-3 min-[861px]:grid-cols-2">
            <Field label="Preacher">
              <input className="s-input" list="preachers" value={form.preacher} onChange={(e) => set({ preacher: e.target.value })} />
              <datalist id="preachers">{preachers.map((p) => <option key={p} value={p} />)}</datalist>
            </Field>
            <Field label="Date"><input type="date" className="s-input" value={form.date} onChange={(e) => set({ date: e.target.value, serviceDay: dayOf(e.target.value) })} /></Field>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="s-label">Service</span>
            <span className="flex flex-wrap items-center gap-3">
              <Seg label="Service" value={form.serviceDay} onChange={(serviceDay) => set({ serviceDay })} options={serviceDays.map((d) => [d, { sun: "Sunday", tue: "Tuesday", fri: "Friday" }[d]] as const)} />
              <span className="text-xs text-[var(--o-faint)]">{gatherings.find((g) => g.key === form.serviceDay)?.name}</span>
            </span>
          </div>
          <div className="grid gap-3 min-[861px]:grid-cols-[1fr_110px]">
            <Field label="Series">
              <input className="s-input" list="series" value={form.series} onChange={(e) => set({ series: e.target.value })} />
              <datalist id="series">{series.map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
            <Field label="Part"><input type="number" min={1} className="s-input" value={form.part} onChange={(e) => set({ part: e.target.value })} /></Field>
          </div>
          <Field label="Excerpt" hint={`${form.excerpt.length} / 240`}>
            <textarea rows={3} maxLength={240} className="s-input resize-y" value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
          </Field>
        </Section>
      )}

      {show(2) && (
        <>
          <Section n="03" title={video ? "Outline" : "The sermon"} note={video ? "Upload the notes the pastor preached from." : "Write it, or bring it in from a document."}>
            <input ref={fileRef} type="file" accept=".pdf,.docx" className="hidden" onChange={(e) => { void uploadOutline(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" onClick={() => fileRef.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void uploadOutline(e.dataTransfer.files[0]); }} className="flex flex-col items-center gap-2 rounded-xl border-[1.5px] border-dashed border-[var(--o-line2)] px-5 py-7">
              <Upload className="h-5 w-5 text-[var(--o-ember-ink)]" />
              <span className="text-sm">{busy === "outline" ? "Reading the file…" : form.outline ? "Replace with another DOCX or PDF" : "Drop a DOCX or PDF, or choose a file"}</span>
              <span className="text-xs text-[var(--o-faint)]">We pull out the text and spot every Bible reference in it.</span>
            </button>
            <textarea aria-label="Outline text" rows={10} className="s-input serif resize-y !text-base leading-relaxed" placeholder="Or write it here." value={form.outline} onChange={(e) => set({ outline: e.target.value })} />
          </Section>
          <Section n="04" title="Scripture & tags" note="Every passage becomes tappable on the site.">
            <Chips label="Linked passages" values={form.scriptures} onChange={(scriptures) => set({ scriptures })} placeholder="Add a passage, e.g. Habakkuk 3:2" />
            {!!found.length && (
              <div className="flex flex-col gap-2.5 rounded-[10px] border border-[rgba(239,198,78,0.35)] bg-[rgba(239,198,78,0.12)] px-3.5 py-3">
                <span className="flex flex-wrap items-center justify-between gap-2.5 text-[13px]">
                  <span><strong className="font-semibold">{found.length} more found in the outline</strong> <span className="text-[var(--o-mute)]">· tap to link</span></span>
                  <button type="button" className="s-btn s-royal !h-7" onClick={() => set({ scriptures: [...form.scriptures, ...found] })}>Link all</button>
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {found.map((r) => (
                    <button key={r} type="button" onClick={() => set({ scriptures: [...form.scriptures, r] })} className="rounded-full border border-dashed border-[var(--o-line2)] px-2.5 py-1 text-xs">+ {r}</button>
                  ))}
                </span>
              </div>
            )}
            <Chips label="Tags" values={form.tags} onChange={(tags) => set({ tags })} placeholder="+ tag" />
          </Section>
        </>
      )}

      {show(3) && (
        <Section n="05" title="Publish" note="When it goes live, and who hears about it.">
          <div className="flex flex-wrap items-center gap-3">
            <Seg label="When" value={form.when} onChange={(when) => set({ when })} options={[["now", "Publish now"], ["later", "Schedule"]]} />
            {form.when === "later" && <input type="datetime-local" aria-label="Go live at" className="s-input !w-auto" value={form.publishAt} onChange={(e) => set({ publishAt: e.target.value })} />}
          </div>
          <div className="grid gap-2.5 min-[861px]:grid-cols-2">
            <Toggle label="Feature on Home" hint="Shows as this week’s word" on={form.featured} onChange={(featured) => set({ featured })} />
            {form.when === "now" && existing?.status !== "published" ? (
              <Toggle label="Email subscribers" hint={`${subscribers.filter((s) => s.status === "active").length} active readers`} on={form.notify} onChange={(notify) => set({ notify })} />
            ) : (
              <p className="self-center text-xs text-[var(--o-faint)]">{form.when === "later" ? "Scheduled sermons appear on the site at that time without an email." : "Subscribers were told when this first went live."}</p>
            )}
            <Toggle label="Allow comments" hint="Held for approval first" on={form.allowComments} onChange={(allowComments) => set({ allowComments })} />
          </div>
        </Section>
      )}

      {phone && (
        <div className="mt-2 flex gap-2">
          {step > 0 && <button type="button" className="s-btn !h-11" onClick={() => setStep(step - 1)}>Back</button>}
          <button type="button" className="s-btn s-primary !h-11 flex-1" disabled={busy === "save"} onClick={() => (step < 3 ? setStep(step + 1) : save(target))}>
            {step < 3 ? `Next: ${STEPS[step + 1]}` : cta}
          </button>
        </div>
      )}
      <OutlineViewer isOpen={preview} onClose={() => setPreview(false)} title={form.title || "Untitled sermon"} byline={form.preacher} content={form.outline} />
    </Shell>
  );
}
