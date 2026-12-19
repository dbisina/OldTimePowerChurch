/** Church facts and small helpers shared by the public site and the Studio. */

export const CHURCH = {
  name: "Old Time Power Church",
  tagline: "Preparing the way for the Lord",
  city: "Warri, Delta State",
  country: "Nigeria",
  facebook: "https://www.facebook.com/OLDTIMEPOWERCHURCH/",
  telegram: "https://t.me/+OTPC_Group",
};

export const img = (name: string) => `/images/design/${name}.jpg`;
export const CREST = "/images/design/crest.png";

export interface Gathering {
  key: "sun" | "tue" | "fri";
  weekday: number;
  hour: number;
  minute: number;
  day: string;
  name: string;
  image: string;
  alt: string;
  description: string;
}

export const GATHERINGS: Gathering[] = [
  {
    key: "sun",
    weekday: 0,
    hour: 8,
    minute: 0,
    day: "Sunday",
    name: "Saviour’s Exaltation",
    image: img("window"),
    alt: "Sunlight through tall church windows",
    description: "A time of praise, proclamation and revival.",
  },
  {
    key: "tue",
    weekday: 2,
    hour: 17,
    minute: 0,
    day: "Tuesday",
    name: "Scripture Expository",
    image: img("john-bw"),
    alt: "An open Bible, black and white",
    description: "An open Bible and an unhurried hour, verse by verse through the Word.",
  },
  {
    key: "fri",
    weekday: 5,
    hour: 17,
    minute: 0,
    day: "Friday",
    name: "Spirit Empowerment",
    image: img("hands"),
    alt: "Raised hands silhouetted against warm light",
    description: "Prayer, the gifts of the Spirit and the fire that must not go out.",
  },
];

export function clockLabel(hour: number, minute = 0): string {
  const h = hour % 12 || 12;
  return `${h}:${String(minute).padStart(2, "0")} ${hour < 12 ? "AM" : "PM"}`;
}

export function gatheringName(key: string): string {
  return GATHERINGS.find((g) => g.key === key)?.name ?? key;
}

export function gatheringDay(key: string): string {
  return GATHERINGS.find((g) => g.key === key)?.day ?? key;
}

const LAGOS_OFFSET_MINUTES = 60;

/** Next service in Lagos time (UTC+1, no daylight saving), whatever the visitor's zone. */
export function nextGathering(now: Date = new Date(), gatherings: Gathering[] = GATHERINGS) {
  // Shift so that the UTC getters read as Lagos wall-clock time.
  const lagos = new Date(now.getTime() + LAGOS_OFFSET_MINUTES * 60_000);
  let best: { at: number; gathering: Gathering } | null = null;

  for (let day = 0; day <= 7; day++) {
    for (const gathering of gatherings) {
      const at = Date.UTC(
        lagos.getUTCFullYear(),
        lagos.getUTCMonth(),
        lagos.getUTCDate() + day,
        gathering.hour,
        gathering.minute,
      );
      if (new Date(at).getUTCDay() !== gathering.weekday || at <= lagos.getTime()) continue;
      if (!best || at < best.at) best = { at, gathering };
    }
    if (best) break;
  }

  const next = best ?? { at: lagos.getTime(), gathering: gatherings[0] };
  const minutes = Math.max(0, Math.floor((next.at - lagos.getTime()) / 60_000));
  return {
    ...next.gathering,
    time: clockLabel(next.gathering.hour, next.gathering.minute),
    days: Math.floor(minutes / 1440),
    hours: Math.floor((minutes % 1440) / 60),
    mins: minutes % 60,
  };
}

export const VERSES = [
  { ref: "John 14:6", text: "I am the way, the truth, and the life: no man cometh unto the Father, but by me." },
  { ref: "Psalm 85:6", text: "Wilt thou not revive us again: that thy people may rejoice in thee?" },
  {
    ref: "Jeremiah 6:16",
    text: "Stand ye in the ways, and see, and ask for the old paths, where is the good way, and walk therein, and ye shall find rest for your souls.",
  },
  {
    ref: "Isaiah 40:3",
    text: "Prepare ye the way of the LORD, make straight in the desert a highway for our God.",
  },
];

export function youtubeId(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|youtu\.be\/|embed\/|live\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  if (match) return match[1];
  return /^[a-zA-Z0-9_-]{11}$/.test(url) ? url : null;
}

/**
 * Picture sources for a message, best first: an uploaded picture, then YouTube's.
 * Empty for a written message, which shows its title instead.
 */
export function thumbSources(sermon: { thumbnailUrl?: string | null; videoUrl?: string | null }): string[] {
  const own = sermon.thumbnailUrl && !/youtube\.com|ytimg\.com/.test(sermon.thumbnailUrl) ? sermon.thumbnailUrl : null;
  const id = youtubeId(sermon.videoUrl);
  // maxresdefault is missing for some videos; hqdefault always exists.
  const youtube = id ? ["maxresdefault", "hqdefault"].map((size) => `https://img.youtube.com/vi/${id}/${size}.jpg`) : [];
  return own ? [own, ...youtube] : youtube;
}

export function durationLabel(sermon: { startSec?: number | null; endSec?: number | null }): string | null {
  if (!sermon.endSec) return null;
  const minutes = Math.round((sermon.endSec - (sermon.startSec ?? 0)) / 60);
  return minutes > 0 ? `${minutes} min` : null;
}

export function timecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${rest}` : `${m}:${rest}`;
}

export function dayMonth(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

export function longDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export function stripHtml(html?: string | null): string {
  if (!html) return "";
  return new DOMParser().parseFromString(html, "text/html").body.textContent?.trim() ?? "";
}

/** An excerpt without the title, author and "TEXT:" lines a written message opens with. */
export function preview(sermon: { title: string; excerpt: string | null }): string {
  const title = sermon.title.trim().toLowerCase();
  return (sermon.excerpt ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && line.toLowerCase() !== title && !/^(by\s|text\s*:)/i.test(line))
    .join(" ");
}
