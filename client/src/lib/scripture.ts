/** Passage lookup (public-domain KJV and WEB via bible-api.com) and reference detection. */
import { useQuery } from "@tanstack/react-query";

export type Translation = "kjv" | "web";

export interface Passage {
  reference: string;
  text: string;
  verses: { verse: number; text: string }[];
}

export async function fetchPassage(ref: string, translation: Translation): Promise<Passage> {
  const res = await fetch(`https://bible-api.com/${encodeURIComponent(ref.replace(/–/g, "-"))}?translation=${translation}`);
  if (!res.ok) throw new Error("Passage not found");
  const data = await res.json();
  return {
    reference: data.reference,
    text: String(data.text ?? "").replace(/\s+/g, " ").trim(),
    verses: (data.verses ?? []).map((v: { verse: number; text: string }) => ({
      verse: v.verse,
      text: v.text.replace(/\s+/g, " ").trim(),
    })),
  };
}

export function usePassage(ref: string | null, translation: Translation = "kjv") {
  return useQuery({
    queryKey: ["passage", ref, translation],
    queryFn: () => fetchPassage(ref!, translation),
    enabled: !!ref,
  });
}

/** "Leviticus 6:13" -> "Leviticus 6" */
export function chapterOf(ref: string): string {
  return ref.split(":")[0].trim();
}

const BOOKS =
  "Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|(?:1|2) Samuel|(?:1|2) Kings|(?:1|2) Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of Solomon|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|(?:1|2) Corinthians|Galatians|Ephesians|Philippians|Colossians|(?:1|2) Thessalonians|(?:1|2) Timothy|Titus|Philemon|Hebrews|James|(?:1|2) Peter|(?:1|2|3) John|Jude|Revelation";

export const REFERENCE_PATTERN = new RegExp(`\\b(?:${BOOKS}) \\d{1,3}(?::\\d{1,3}(?:[-–]\\d{1,3})?)?`, "g");

export function findReferences(text: string): string[] {
  return Array.from(new Set(text.match(REFERENCE_PATTERN) ?? []));
}

/** The passages listed on a message, or those written in its text when none were listed. */
export function passagesOf(sermon: { scriptures: string[] | null; outline: string | null }): string[] {
  if (sermon.scriptures?.length) return sermon.scriptures;
  return findReferences(sermon.outline ?? "").slice(0, 12);
}
