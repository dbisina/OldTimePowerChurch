import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useRoute } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, Bold, Italic, Plus, Underline, X } from "lucide-react";
import type { Teaching, TeachingBlock } from "@shared/schema";
import { TeachingBlocks } from "@/components/TeachingBlocks";
import { findReferences, usePassage } from "@/lib/scripture";
import { toast } from "@/hooks/use-toast";
import { Empty, Field, Seg, Shell, Tabs, Toggle } from "./ui";
import { Chips } from "./SermonForm";
import { act, currentUser, dateTimeInput, send, useAdmin, useIsPhone } from "./lib";

type Kind = TeachingBlock["type"];

const KINDS: [Kind, string, string][] = [
  ["p", "Text", "A paragraph"],
  ["h2", "Heading", "Shows in the contents list"],
  ["h3", "Subheading", "A smaller heading"],
  ["scripture", "Scripture", "A passage card"],
  ["keyverse", "Key verse", "One verse, full width"],
  ["wordstudy", "Word study", "A Hebrew or Greek word"],
  ["parallel", "Parallel passages", "Witnesses side by side"],
  ["reflect", "Pause & reflect", "A question with a private note"],
  ["quote", "Quote", "Set apart"],
  ["list", "List", "One item a line"],
  ["image", "Image", "Picture and caption"],
  ["video", "Video moment", "A clip from YouTube"],
];

interface Meta {
  title: string;
  dek: string;
  kind: string;
  ref: string;
  author: string;
  series: string;
  part: string;
  coverUrl: string;
  videoUrl: string;
  passages: string[];
  featured: boolean;
  when: "now" | "later";
  publishAt: string;
}

/** Fit a textarea to its text (CSS field-sizing is not supported everywhere). */
function grow(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

type Block = TeachingBlock & { key: string };
const withKey = (b: TeachingBlock): Block => ({ ...b, key: Math.random().toString(36).slice(2) });

const emptyMeta = (): Meta => ({ title: "", dek: "", kind: "Insights", ref: "", author: currentUser()?.username ?? "", series: "", part: "", coverUrl: "", videoUrl: "", passages: [], featured: false, when: "now", publishAt: "" });

/** Every reference a teaching mentions, in blocks and in plain text. */
function refsIn(blocks: TeachingBlock[]): string[] {
  const all = blocks.flatMap((b) => [...(b.ref ? [b.ref] : []), ...(b.refs ?? []), ...findReferences(b.text ?? "")]);
  return Array.from(new Set(all.filter(Boolean)));
}

function VersePicker({ onInsert }: { onInsert: (ref: string, how: "scripture" | "keyverse" | "inline") => void }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState<string | null>(null);
  const [translation, setTranslation] = useState<"kjv" | "web">("kjv");
  const passage = usePassage(query, translation);
  const ref = passage.data?.reference;

  /** Widen or narrow the verse range by one. */
  const step = (by: number) => {
    const m = ref?.match(/^(.*):(\d+)(?:-(\d+))?$/);
    if (!m) return;
    const [, chapter, from, to] = m;
    const end = Math.max(Number(from), Number(to ?? from) + by);
    setQuery(end === Number(from) ? `${chapter}:${from}` : `${chapter}:${from}-${end}`);
  };

  return (
    <div className="flex flex-col gap-3">
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setQuery(text.trim() || null); }}>
        <input aria-label="Look up a passage" className="s-input" placeholder="lev 6:13" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="s-btn !h-[38px]">Look up</button>
      </form>
      <Seg label="Translation" value={translation} onChange={setTranslation} options={[["kjv", "KJV"], ["web", "WEB"]]} />
      {passage.isFetching && <span className="text-xs text-[var(--o-faint)]">Looking it up…</span>}
      {passage.isError && <span className="text-xs text-[var(--o-ember-ink)]">No passage found for that.</span>}
      {passage.data && ref && (
        <motion.div key={ref + translation} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="s-card flex flex-col gap-3 p-3.5">
          <span className="flex items-center justify-between gap-2">
            <span className="serif italic text-[var(--o-ember-ink)]">{ref}</span>
            <span className="flex gap-1">
              <button type="button" aria-label="Fewer verses" className="s-btn !h-7 !px-2" onClick={() => step(-1)}>−</button>
              <button type="button" aria-label="More verses" className="s-btn !h-7 !px-2" onClick={() => step(1)}>+</button>
            </span>
          </span>
          <p className="serif max-h-[180px] overflow-y-auto text-[15px] leading-relaxed">{passage.data.text}</p>
          <span className="flex flex-wrap gap-1.5">
            <button type="button" className="s-btn s-royal" onClick={() => onInsert(ref, "scripture")}>Insert card</button>
            <button type="button" className="s-btn" onClick={() => onInsert(ref, "inline")}>Inline</button>
            <button type="button" className="s-btn" onClick={() => onInsert(ref, "keyverse")}>Key verse</button>
          </span>
        </motion.div>
      )}
    </div>
  );
}

export default function TeachingEditor() {
  const phone = useIsPhone();
  const [, navigate] = useLocation();
  const [, params] = useRoute("/teachings/:id");
  const id = params && params.id !== "new" ? params.id : null;
  const { data } = useAdmin<Teaching[]>("/api/admin/teachings");
  const existing = id ? data?.find((t) => t.id === id) : undefined;

  const [meta, setMeta] = useState<Meta>(emptyMeta);
  const [blocks, setBlocks] = useState<Block[]>(() => [withKey({ type: "p", text: "" })]);
  const [loaded, setLoaded] = useState(!id);
  const [tab, setTab] = useState<"scripture" | "details" | "publish">("scripture");
  const [preview, setPreview] = useState(false);
  const [menu, setMenu] = useState<number | null>(null);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const focused = useRef<{ index: number; el: HTMLTextAreaElement } | null>(null);
  const set = (patch: Partial<Meta>) => setMeta((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (!existing || loaded) return;
    setMeta({
      title: existing.title, dek: existing.dek ?? "", kind: existing.kind, ref: existing.ref ?? "", author: existing.author,
      series: existing.series ?? "", part: existing.part ? String(existing.part) : "", coverUrl: existing.coverUrl ?? "", videoUrl: existing.videoUrl ?? "",
      passages: existing.passages ?? [], featured: existing.featured, when: existing.status === "scheduled" ? "later" : "now", publishAt: dateTimeInput(existing.publishAt),
    });
    setBlocks(existing.blocks.map(withKey));
    setLoaded(true);
  }, [existing, loaded]);

  const patch = (i: number, change: Partial<TeachingBlock>) => setBlocks((prev) => prev.map((b, j) => (j === i ? { ...b, ...change } : b)));
  const insert = (at: number, block: TeachingBlock) => setBlocks((prev) => [...prev.slice(0, at), withKey(block), ...prev.slice(at)]);
  const move = (i: number, by: number) =>
    setBlocks((prev) => {
      const next = [...prev];
      const [item] = next.splice(i, 1);
      next.splice(Math.max(0, Math.min(next.length, i + by)), 0, item);
      return next;
    });

  const choose = (kind: Kind) => {
    if (menu === null) return;
    const current = blocks[menu];
    // An empty paragraph is replaced; anything else gets the new block after it.
    if (current && current.type === "p" && (current.text === "" || current.text === "/")) patch(menu, { type: kind, text: "" });
    else insert(menu + 1, { type: kind, text: "" });
    setMenu(null);
  };

  /** Wrap the selected words in ** / * / __ markers. */
  const format = (mark: string) => {
    const f = focused.current;
    if (!f) return toast({ title: "Select some words first" });
    const { selectionStart: a, selectionEnd: b, value } = f.el;
    if (a === b) return toast({ title: "Select some words first" });
    patch(f.index, { text: value.slice(0, a) + mark + value.slice(a, b) + mark + value.slice(b) });
  };

  const insertVerse = (ref: string, how: "scripture" | "keyverse" | "inline") => {
    const at = focused.current?.index ?? blocks.length - 1;
    if (how === "inline") {
      const block = blocks[at];
      if (!block) return insert(blocks.length, { type: "p", text: ref });
      patch(at, { text: `${block.text ?? ""}${block.text && !block.text.endsWith(" ") ? " " : ""}${ref}` });
    } else insert(at + 1, { type: how, ref });
    setSheet(false);
  };

  const upload = async (file: File | undefined, apply: (url: string) => void) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast({ title: "Please choose an image under 5 MB", variant: "destructive" });
    const body = new FormData();
    body.append("image", file);
    try {
      apply((await send<{ url: string }>("POST", "/api/upload-image", body)).url);
    } catch (error) {
      toast({ title: "Upload failed", description: error instanceof Error ? error.message : undefined, variant: "destructive" });
    }
  };

  const found = refsIn(blocks).filter((r) => !meta.passages.includes(r));

  const save = async (status: "draft" | "published" | "scheduled") => {
    if (!meta.title.trim() || !meta.author.trim()) return toast({ title: "Add a title and an author first", variant: "destructive" });
    if (status === "scheduled" && !meta.publishAt) return toast({ title: "Choose when it should go live", variant: "destructive" });
    const passages = Array.from(new Set([...meta.passages, ...found]));
    const payload = {
      title: meta.title.trim(), dek: meta.dek.trim() || null, kind: meta.kind.trim() || "Insights", ref: meta.ref.trim() || passages[0] || null,
      author: meta.author.trim(), series: meta.series.trim() || null, part: meta.part ? Number(meta.part) || null : null,
      coverUrl: meta.coverUrl || null, videoUrl: meta.videoUrl.trim() || null, passages, featured: meta.featured, status,
      publishAt: status === "scheduled" ? new Date(meta.publishAt).toISOString() : null,
      blocks: blocks.map(({ key: _key, ...b }) => b).filter((b) => b.text?.trim() || b.ref || b.refs?.length || b.url || b.term),
    };
    setBusy(true);
    const ok = await act(
      () => send(id ? "PUT" : "POST", id ? `/api/admin/teachings/${id}` : "/api/admin/teachings", payload),
      status === "draft" ? "Draft saved" : status === "scheduled" ? "Scheduled" : "Published",
    );
    setBusy(false);
    if (ok) navigate("/teachings");
  };

  if (id && data && !existing)
    return (
      <Shell crumb={<Link href="/teachings" className="lnk">Teachings</Link>} title="Not found">
        <Empty>That teaching no longer exists.</Empty>
      </Shell>
    );

  const target = meta.when === "later" ? "scheduled" : "published";
  const cta = meta.when === "later" ? "Schedule" : existing?.status === "published" ? "Update" : "Publish";
  const area = "w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-[var(--o-faint)]";

  const editor = (block: Block, i: number) => {
    const text = (className: string, placeholder: string, rows = 1) => (
      <textarea
        ref={(el) => grow(el)}
        rows={rows}
        value={block.text ?? ""}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`${area} ${className}`}
        onFocus={(e) => (focused.current = { index: i, el: e.target })}
        onChange={(e) => {
          if (block.type === "p" && e.target.value === "/") setMenu(i);
          patch(i, { text: e.target.value });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && ["p", "h2", "h3"].includes(block.type)) {
            e.preventDefault();
            insert(i + 1, { type: "p", text: "" });
          }
        }}
      />
    );
    const line = (value: string, onChange: (v: string) => void, placeholder: string) => (
      <input className="s-input" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => onChange(e.target.value)} />
    );
    switch (block.type) {
      case "h2": return text("serif text-[28px]", "Heading");
      case "h3": return text("serif text-[21px]", "Subheading");
      case "quote": return text("serif border-l-2 border-[var(--o-gold)] pl-4 text-xl italic", "Quote");
      case "list": return text("text-[15px] leading-relaxed", "One item on each line", 3);
      case "reflect": return text("serif text-xl", "A question for the reader");
      case "scripture":
      case "keyverse":
        return line(block.ref ?? "", (ref) => patch(i, { ref }), "Reference, e.g. Leviticus 6:13");
      case "wordstudy":
        return (
          <div className="flex flex-col gap-2">
            {line(block.term ?? "", (term) => patch(i, { term }), "The word, e.g. nathib — a trodden path")}
            {line(block.ref ?? "", (ref) => patch(i, { ref }), "Where it appears (optional)")}
            {text("text-[15px]", "What it means", 2)}
          </div>
        );
      case "parallel":
        return <Chips label="Passages" values={block.refs ?? []} onChange={(refs) => patch(i, { refs })} placeholder="Add a passage and press Enter" />;
      case "image":
        return (
          <div className="flex flex-col gap-2">
            {block.url && <img src={block.url} alt="" className="max-h-[260px] rounded-lg object-cover" />}
            <input type="file" accept="image/*" aria-label="Choose an image" className="text-xs" onChange={(e) => upload(e.target.files?.[0], (url) => patch(i, { url }))} />
            {line(block.text ?? "", (v) => patch(i, { text: v }), "Caption")}
          </div>
        );
      case "video":
        return (
          <div className="grid gap-2 min-[861px]:grid-cols-[1fr_130px]">
            {line(block.url ?? "", (url) => patch(i, { url }), "YouTube link")}
            {line(block.time ? String(block.time) : "", (v) => patch(i, { time: Number(v) || undefined }), "Start (seconds)")}
            {line(block.text ?? "", (v) => patch(i, { text: v }), "What happens here")}
          </div>
        );
      default: return text("serif text-[18px] leading-[1.7]", "Write, or type / for scripture blocks");
    }
  };

  const rail = (
    <>
      <Tabs value={tab} onChange={setTab} options={[["scripture", "Scripture"], ["details", "Details"], ["publish", "Publish"]]} />
      {tab === "scripture" && (
        <>
          <VersePicker onInsert={insertVerse} />
          <Chips label="Passages in this teaching" values={meta.passages} onChange={(passages) => set({ passages })} placeholder="Add a passage" />
          {!!found.length && (
            <div className="flex flex-col gap-2 rounded-[10px] border border-[rgba(239,198,78,0.35)] bg-[rgba(239,198,78,0.12)] p-3 text-xs">
              <span className="flex items-center justify-between">
                <strong className="font-semibold">{found.length} found in your writing</strong>
                <button type="button" className="s-btn s-royal !h-7" onClick={() => set({ passages: [...meta.passages, ...found] })}>Link all</button>
              </span>
              <span className="text-[var(--o-mute)]">{found.join(" · ")}</span>
            </div>
          )}
        </>
      )}
      {tab === "details" && (
        <>
          <Field label="Cover">
            {meta.coverUrl && <img src={meta.coverUrl} alt="" className="aspect-video rounded-lg object-cover" />}
            <input type="file" accept="image/*" className="text-xs" onChange={(e) => upload(e.target.files?.[0], (coverUrl) => set({ coverUrl }))} />
          </Field>
          <Field label="Kind">
            <input className="s-input" list="kinds" value={meta.kind} onChange={(e) => set({ kind: e.target.value })} />
            <datalist id="kinds">{["Insights", "Expository", "Word study", "Devotional"].map((k) => <option key={k} value={k} />)}</datalist>
          </Field>
          <Field label="Main reference"><input className="s-input" value={meta.ref} onChange={(e) => set({ ref: e.target.value })} placeholder="Jeremiah 6:16" /></Field>
          <Field label="Author"><input className="s-input" value={meta.author} onChange={(e) => set({ author: e.target.value })} /></Field>
          <div className="grid grid-cols-[1fr_80px] gap-2">
            <Field label="Series"><input className="s-input" value={meta.series} onChange={(e) => set({ series: e.target.value })} /></Field>
            <Field label="Part"><input type="number" min={1} className="s-input" value={meta.part} onChange={(e) => set({ part: e.target.value })} /></Field>
          </div>
          <Field label="Companion video"><input className="s-input" value={meta.videoUrl} onChange={(e) => set({ videoUrl: e.target.value })} placeholder="YouTube link" /></Field>
        </>
      )}
      {tab === "publish" && (
        <>
          <Seg label="When" value={meta.when} onChange={(when) => set({ when })} options={[["now", "Publish now"], ["later", "Schedule"]]} />
          {meta.when === "later" && <input type="datetime-local" aria-label="Go live at" className="s-input" value={meta.publishAt} onChange={(e) => set({ publishAt: e.target.value })} />}
          <Toggle label="Feature this teaching" hint="Shown first on the Scripture page" on={meta.featured} onChange={(featured) => set({ featured })} />
          <button type="button" className="s-btn s-primary !h-[42px]" disabled={busy} onClick={() => save(target)}>{cta}</button>
        </>
      )}
    </>
  );

  return (
    <Shell
      crumb={<><Link href="/teachings" className="lnk">Teachings</Link> / {id ? "Edit" : "New"}</>}
      title={meta.title || "New teaching"}
      actions={
        <>
          <button type="button" className="s-btn" aria-pressed={preview} onClick={() => setPreview((v) => !v)}>{preview ? "Keep writing" : "Preview"}</button>
          <button type="button" className="s-btn" disabled={busy} onClick={() => save("draft")}>Save draft</button>
          <button type="button" className="s-btn s-primary" disabled={busy} onClick={() => save(target)}>{cta}</button>
        </>
      }
      rail={rail}
    >
      {preview ? (
        <article className="mx-auto flex max-w-[680px] flex-col gap-6 text-[17px] leading-[1.75]">
          <h2 className="serif text-4xl leading-tight">{meta.title || "Untitled"}</h2>
          {meta.dek && <p className="text-[var(--o-mute)]">{meta.dek}</p>}
          <TeachingBlocks blocks={blocks} translation="kjv" noteKey="studio-preview" />
        </article>
      ) : (
        <div className="mx-auto flex max-w-[680px] flex-col gap-3">
          <textarea ref={(el) => grow(el)} rows={1} aria-label="Title" placeholder="Title" className={`${area} serif text-4xl leading-tight`} value={meta.title} onChange={(e) => set({ title: e.target.value })} />
          <textarea ref={(el) => grow(el)} rows={1} aria-label="Subtitle" placeholder="A line under the title" className={`${area} text-[15px] text-[var(--o-mute)]`} value={meta.dek} onChange={(e) => set({ dek: e.target.value })} />
          <div className={`z-10 flex flex-wrap gap-1 border-y border-[var(--o-line)] bg-[var(--o-bg)] py-2 ${phone ? "fixed inset-x-0 bottom-[60px] px-3" : "sticky top-0"}`}>
            <button type="button" aria-label="Bold" className="s-btn !px-2" onMouseDown={(e) => e.preventDefault()} onClick={() => format("**")}><Bold className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Italic" className="s-btn !px-2" onMouseDown={(e) => e.preventDefault()} onClick={() => format("*")}><Italic className="h-3.5 w-3.5" /></button>
            <button type="button" aria-label="Underline" className="s-btn !px-2" onMouseDown={(e) => e.preventDefault()} onClick={() => format("__")}><Underline className="h-3.5 w-3.5" /></button>
            <button type="button" className="s-btn" onClick={() => setMenu(focused.current?.index ?? blocks.length - 1)}><Plus className="h-3.5 w-3.5" /> Block</button>
            {phone && <button type="button" className="s-btn s-royal ml-auto" onClick={() => setSheet(true)}>Verse</button>}
          </div>
          {blocks.map((block, i) => (
            <motion.div layout="position" key={block.key} className="group relative rounded-lg border border-transparent px-2 py-1 focus-within:border-[var(--o-line)] hover:border-[var(--o-line)]">
              <div className="flex items-center justify-between text-[var(--o-faint)] opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 max-[860px]:opacity-100">
                <span className="s-label">{KINDS.find((k) => k[0] === block.type)?.[1]}</span>
                <span className="flex gap-2">
                  <button type="button" aria-label="Move up" onClick={() => move(i, -1)}><ArrowUp className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label="Move down" onClick={() => move(i, 1)}><ArrowDown className="h-3.5 w-3.5" /></button>
                  <button type="button" aria-label="Remove block" onClick={() => { focused.current = null; setBlocks((prev) => prev.filter((_, j) => j !== i)); }}><X className="h-3.5 w-3.5" /></button>
                </span>
              </div>
              {editor(block, i)}
              <AnimatePresence>
                {menu === i && (
                  <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="s-card absolute left-2 top-full z-20 grid w-[320px] max-w-full gap-0.5 p-1.5 shadow-xl" onKeyDown={(e) => e.key === "Escape" && setMenu(null)}>
                    {KINDS.map(([kind, label, note]) => (
                      <button key={kind} type="button" onClick={() => choose(kind)} className="row-hover flex justify-between gap-3 rounded-md px-2.5 py-1.5 text-left text-[13px]">
                        {label}
                        <span className="text-[11px] text-[var(--o-faint)]">{note}</span>
                      </button>
                    ))}
                    <button type="button" className="px-2.5 py-1.5 text-left text-[11px] text-[var(--o-faint)]" onClick={() => setMenu(null)}>Close</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
          <button type="button" className="s-btn self-start" onClick={() => insert(blocks.length, { type: "p", text: "" })}>+ Paragraph</button>
        </div>
      )}
      <AnimatePresence>
        {sheet && (
          <motion.div className="fixed inset-0 z-[60] flex items-end bg-[var(--o-scrim)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSheet(false)}>
            <motion.div className="max-h-[80vh] w-full overflow-y-auto rounded-t-2xl bg-[var(--o-bg)] p-4" initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} onClick={(e) => e.stopPropagation()}>
              <VersePicker onInsert={insertVerse} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Shell>
  );
}
