/** Public data hooks. */
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Announcement, Sermon, SiteSettings, Teaching, WorshipPrayer } from "@shared/schema";
import { GATHERINGS, nextGathering, type Gathering } from "@/lib/church";

/** Sermons, newest first. */
export function useSermons() {
  const query = useQuery<Sermon[]>({ queryKey: ["/api/sermons"] });
  const sermons = useMemo(
    () => [...(query.data ?? [])].sort((a, b) => +new Date(b.date) - +new Date(a.date)),
    [query.data],
  );
  return { ...query, sermons };
}

/** Announcements that have not expired: pinned first, then newest. */
export function useAnnouncements() {
  const query = useQuery<Announcement[]>({ queryKey: ["/api/announcements"] });
  const announcements = useMemo(() => {
    const now = Date.now();
    return [...(query.data ?? [])]
      .filter((a) => !a.expiresAt || +new Date(a.expiresAt) > now)
      .sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        if (a.pinned) return a.pinOrder - b.pinOrder;
        return +new Date(b.publishedAt) - +new Date(a.publishedAt);
      });
  }, [query.data]);
  return { ...query, announcements };
}

export function useTeachings() {
  const query = useQuery<Teaching[]>({ queryKey: ["/api/teachings"] });
  return { ...query, teachings: query.data ?? [] };
}

export function useWorship() {
  const query = useQuery<WorshipPrayer[]>({ queryKey: ["/api/worship-prayer"] });
  return { ...query, items: query.data ?? [] };
}

export function useSiteSettings() {
  return useQuery<SiteSettings>({ queryKey: ["/api/settings"] });
}

/** The three gatherings, with any names and times changed in the Studio. */
export function useGatherings(): Gathering[] {
  const { data } = useSiteSettings();
  return useMemo(
    () =>
      GATHERINGS.map((base) => {
        const saved = data?.services?.find((s) => s.key === base.key);
        return saved ? { ...base, name: saved.name, hour: saved.hour, minute: saved.minute } : base;
      }),
    [data],
  );
}

/** Countdown to the next service, refreshed every half minute. */
export function useNextGathering() {
  const gatherings = useGatherings();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return nextGathering(now, gatherings);
}
