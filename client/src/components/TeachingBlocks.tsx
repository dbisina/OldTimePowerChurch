/**
 * Renders the blocks of a written teaching. Text is rendered as React nodes
 * (never as HTML); Bible references found in it become tappable.
 */
import { Fragment, useState, type ReactNode } from "react";
import { Collapse, Reveal, Unveil } from "@/components/motion";
import { useToast } from "@/hooks/use-toast";
import { chapterOf, REFERENCE_PATTERN, usePassage, type Translation } from "@/lib/scripture";
import { img, youtubeId } from "@/lib/church";
import type { TeachingBlock } from "@shared/schema";

/** Draws a verse onto a card and hands it to the share sheet, or downloads it. */
export async function shareVerseImage(text: string, reference: string) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1080;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#0C0A09";
  g.fillRect(0, 0, 1080, 1080);
  g.textAlign = "center";
  g.fillStyle = "#F3EBE2";

  const words = `“${text}”`.split(" ");
  let size = 68;
  let lines: string[] = [];
  do {
    g.font = `400 ${size}px "Bodoni Moda", serif`;
    lines = words.reduce<string[]>((acc, word) => {
      const trial = `${acc[acc.length - 1]} ${word}`.trim();
      if (g.measureText(trial).width > 880 && acc[acc.length - 1]) acc.push(word);
      else acc[acc.length - 1] = trial;
      return acc;
    }, [""]);
    size -= 4;
  } while (lines.length * size * 1.3 > 700 && size > 24);

  const lineHeight = size * 1.35;
  const top = 540 - (lines.length * lineHeight) / 2;
  lines.forEach((line, i) => g.fillText(line, 540, top + i * lineHeight));
  g.fillStyle = "#EFC64E";
  g.font = 'italic 40px "Bodoni Moda", serif';
  g.fillText(reference, 540, top + lines.length * lineHeight + 50);
  g.fillStyle = "#8F8478";
  g.font = '300 24px "Inter Tight", sans-serif';
  g.fillText("OLD TIME POWER CHURCH", 540, 1020);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const file = new File([blob], `${reference.replace(/[^\w]+/g, "-")}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: reference }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(url);
}

export function VersePanel({ reference, translation }: { reference: string; translation: Translation }) {
  const { toast } = useToast();
  const [chapter, setChapter] = useState(false);
  const [compare, setCompare] = useState(false);
  const shown = usePassage(chapter ? chapterOf(reference) : reference, translation);
  const other: Translation = translation === "kjv" ? "web" : "kjv";
  const compared = usePassage(compare ? reference : null, other);
  const data = shown.data;

  return (
    <span className="block my-3 border-l-2 border-[var(--o-gold)] bg-[var(--o-gold-wash)] px-5 py-4 text-base leading-relaxed">
      <span className="eyebrow block mb-2">
        {data?.reference ?? reference} · {translation.toUpperCase()}
      </span>
      <span className="serif block text-[19px] leading-[1.5] max-h-[380px] overflow-y-auto">
        {shown.isLoading && "Opening the passage…"}
        {shown.isError && "This passage could not be loaded."}
        {data &&
          (chapter
            ? data.verses.map((v) => (
                <Fragment key={v.verse}>
                  <sup className="text-[var(--o-ember-ink)] mr-1">{v.verse}</sup>
                  {v.text}{" "}
                </Fragment>
              ))
            : data.text)}
      </span>
      {compare && (
        <span className="serif block text-[17px] leading-[1.5] mt-3 pt-3 border-t border-[var(--o-line2)]">
          <span className="eyebrow block mb-1">{other.toUpperCase()}</span>
          {compared.data?.text ?? "Opening…"}
        </span>
      )}
      {data && (
        <span className="flex flex-wrap gap-3.5 mt-3">
          <button type="button" className="chip-text !text-sm" onClick={() => setChapter(!chapter)}>
            ({chapter ? "verse only" : "read chapter"})
          </button>
          <button
            type="button"
            className="chip-text !text-sm"
            onClick={async () => {
              await navigator.clipboard.writeText(`“${data.text}” ${data.reference} (${translation.toUpperCase()})`);
              toast({ title: "Copied" });
            }}
          >
            (copy)
          </button>
          <button type="button" className="chip-text !text-sm" onClick={() => shareVerseImage(data.text, data.reference)}>
            (share as image)
          </button>
          <button type="button" className="chip-text !text-sm" onClick={() => setCompare(!compare)}>
            ({compare ? "hide compare" : "compare"})
          </button>
        </span>
      )}
    </span>
  );
}

/** **bold**, *italic* and __underline__, plus tappable references. */
function inline(text: string, onRef: (ref: string) => void): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{inline(part.slice(2, -2), onRef)}</strong>;
    if (part.startsWith("__") && part.endsWith("__")) return <u key={i}>{inline(part.slice(2, -2), onRef)}</u>;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i}>{inline(part.slice(1, -1), onRef)}</em>;

    const out: ReactNode[] = [];
    let last = 0;
    for (const match of Array.from(part.matchAll(REFERENCE_PATTERN))) {
      out.push(part.slice(last, match.index));
      out.push(
        <button
          key={match.index}
          type="button"
          onClick={() => onRef(match[0])}
          className="bg-transparent border-0 p-0 cursor-pointer underline decoration-[var(--o-gold)] decoration-2 underline-offset-4 hover:bg-[var(--o-gold-wash)] text-inherit"
          style={{ font: "inherit" }}
        >
          {match[0]}
        </button>,
      );
      last = match.index! + match[0].length;
    }
    out.push(part.slice(last));
    return <Fragment key={i}>{out}</Fragment>;
  });
}

function RichText({
  text,
  translation,
  className,
  as: Tag = "p",
}: {
  text: string;
  translation: Translation;
  className?: string;
  as?: "p" | "li" | "blockquote";
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Tag className={className}>
      {inline(text, (ref) => setOpen(open === ref ? null : ref))}
      <span className="block">
        <Collapse open={!!open}>{open && <VersePanel key={open} reference={open} translation={translation} />}</Collapse>
      </span>
    </Tag>
  );
}

function Scripture({ reference, translation }: { reference: string; translation: Translation }) {
  return <VersePanel reference={reference} translation={translation} />;
}

function Witness({ reference, translation }: { reference: string; translation: Translation }) {
  const passage = usePassage(reference, translation);
  return (
    <div className="border border-[var(--o-line)] bg-[var(--o-card)] p-5 flex flex-col gap-3">
      <span className="serif italic text-[var(--o-ember-ink)]">{reference}</span>
      <span className="serif text-[17px] leading-[1.45]">{passage.data?.text ?? (passage.isError ? "Could not load." : "…")}</span>
    </div>
  );
}

function KeyVerse({ reference, translation }: { reference: string; translation: Translation }) {
  const passage = usePassage(reference, translation);
  const [highlight, setHighlight] = useState(false);
  return (
    <figure className="relative m-0 min-h-[420px] flex flex-col items-center justify-center gap-5 px-8 py-14 text-center text-[#F3EBE2] overflow-hidden">
      <img src={img("curtain-tall")} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      <span className="absolute inset-0 bg-[rgba(12,10,9,0.55)]" />
      <blockquote className="relative serif m-0 text-[clamp(24px,3vw,36px)] leading-[1.3]">
        <span className={`transition-colors duration-500 box-decoration-clone ${highlight ? "bg-[rgba(239,198,78,0.4)]" : ""}`}>
          {passage.data?.text ?? "…"}
        </span>
      </blockquote>
      <figcaption className="relative serif italic text-[#EFC64E]">{reference}</figcaption>
      <span className="relative flex gap-3">
        <button type="button" className="chip chip-light !text-sm" aria-pressed={highlight} onClick={() => setHighlight(!highlight)}>
          ({highlight ? "highlighted" : "highlight"})
        </button>
        {passage.data && (
          <button type="button" className="chip chip-light !text-sm" onClick={() => shareVerseImage(passage.data.text, passage.data.reference)}>
            (share)
          </button>
        )}
      </span>
    </figure>
  );
}

function Reflection({ question, storageKey }: { question: string; storageKey: string }) {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? "{}") as { note?: string; prayed?: boolean };
  const [note, setNote] = useState(saved.note ?? "");
  const [prayed, setPrayed] = useState(!!saved.prayed);
  const [done, setDone] = useState(false);
  return (
    <aside className="flex flex-col gap-4 border border-[var(--o-line2)] bg-[var(--o-card)] p-7">
      <span className="eyebrow">Pause &amp; reflect</span>
      <p className="serif m-0 text-2xl leading-[1.3]">{question}</p>
      <textarea
        aria-label="Your private note"
        className="input resize-y"
        rows={4}
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setDone(false);
        }}
        placeholder="Only you can see this. It stays on this device."
      />
      <label className="flex items-center gap-2.5 text-sm cursor-pointer">
        <input type="checkbox" className="w-4 h-4 accent-[var(--o-ember)]" checked={prayed} onChange={(e) => { setPrayed(e.target.checked); setDone(false); }} />
        I have prayed about this
      </label>
      <button
        type="button"
        className="chip self-start"
        onClick={() => {
          localStorage.setItem(storageKey, JSON.stringify({ note, prayed }));
          setDone(true);
        }}
      >
        ({done ? "saved on this device" : "save my reflection"})
      </button>
    </aside>
  );
}

export function TeachingBlocks({
  blocks,
  translation,
  noteKey,
}: {
  blocks: TeachingBlock[];
  translation: Translation;
  noteKey: string;
}) {
  const firstParagraph = blocks.findIndex((b) => b.type === "p" && b.text);
  let heading = 0;

  return (
    <>
      {blocks.map((block, i) => {
        const text = block.text ?? "";
        let node: ReactNode = null;
        switch (block.type) {
          case "p":
            node = (
              <RichText
                text={text}
                translation={translation}
                className={`m-0 ${i === firstParagraph ? "first-letter:float-left first-letter:font-serif first-letter:text-[4.2em] first-letter:leading-[0.85] first-letter:pr-3 first-letter:pt-1" : ""}`}
              />
            );
            break;
          case "h2":
            node = (
              <h2 id={`section-${heading++}`} className="serif m-0 pt-8 text-[1.9em] leading-[1.15] scroll-mt-8">
                {text}
              </h2>
            );
            break;
          case "h3":
            node = <h3 className="serif m-0 pt-3 text-[1.4em] leading-[1.2]">{text}</h3>;
            break;
          case "quote":
            node = <RichText as="blockquote" text={text} translation={translation} className="serif italic m-0 border-l-2 border-[var(--o-gold)] pl-5 text-[1.3em] leading-[1.4]" />;
            break;
          case "list":
            node = (
              <ul className="m-0 pl-5 list-disc flex flex-col gap-2">
                {text.split("\n").filter(Boolean).map((line, j) => (
                  <RichText key={j} as="li" text={line} translation={translation} />
                ))}
              </ul>
            );
            break;
          case "image":
            node = block.url ? (
              <figure className="m-0 flex flex-col gap-2">
                <Unveil src={block.url} alt={text} className="aspect-[16/10]" />
                {text && <figcaption className="text-xs text-[var(--o-mute)]">{text}</figcaption>}
              </figure>
            ) : null;
            break;
          case "video": {
            const id = youtubeId(block.url);
            node = id ? (
              <iframe
                title={text || "Video moment"}
                className="w-full aspect-video border-0"
                src={`https://www.youtube.com/embed/${id}${block.time ? `?start=${block.time}` : ""}`}
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            ) : null;
            break;
          }
          case "scripture":
            node = block.ref ? <Scripture reference={block.ref} translation={translation} /> : null;
            break;
          case "keyverse":
            node = block.ref ? <KeyVerse reference={block.ref} translation={translation} /> : null;
            break;
          case "wordstudy":
            node = (
              <aside className="border-y border-[var(--o-line2)] py-5 flex flex-col gap-2">
                <span className="eyebrow">Word study</span>
                <span className="serif italic text-[1.6em] text-[var(--o-ember-ink)]">{block.term}</span>
                <RichText text={text} translation={translation} className="m-0 text-[0.9em] text-[var(--o-mute)]" />
              </aside>
            );
            break;
          case "parallel":
            node = (
              <div className="g3 !gap-3">
                {(block.refs ?? []).map((ref) => (
                  <Witness key={ref} reference={ref} translation={translation} />
                ))}
              </div>
            );
            break;
          case "reflect":
            node = <Reflection question={text} storageKey={`${noteKey}:${i}`} />;
            break;
        }
        return node ? <Reveal key={i}>{node}</Reveal> : null;
      })}
    </>
  );
}
