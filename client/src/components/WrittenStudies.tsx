import { useState } from "react";
import { Link } from "wouter";
import { Stagger, StaggerItem } from "@/components/motion";
import { useSermons } from "@/lib/content";
import { passagesOf } from "@/lib/scripture";
import { dayMonth, gatheringName } from "@/lib/church";

/** Messages that carry their written text, newest first. */
export function useWrittenStudies(query = "") {
  const { sermons } = useSermons();
  const wanted = query.trim().toLowerCase();
  return sermons.filter(
    (s) => !!s.outline && (!wanted || `${s.title} ${s.preacher} ${s.outline}`.toLowerCase().includes(wanted)),
  );
}

export function WrittenStudies({ query = "", step = 12 }: { query?: string; step?: number }) {
  const studies = useWrittenStudies(query);
  const [limit, setLimit] = useState(step);

  return (
    <div className="flex flex-col gap-6">
      <Stagger key={query} className="flex flex-col border-t border-[var(--o-line2)]">
        {studies.slice(0, limit).map((s) => (
          <StaggerItem key={s.id}>
            <Link
              href={`/sermons/${s.slug}`}
              className="row-hover grid gap-2 min-[861px]:gap-4 py-6 border-b border-[var(--o-line)] grid-cols-1 min-[861px]:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)_auto] min-[861px]:items-baseline"
            >
              <span className="serif italic text-lg text-[var(--o-ember-ink)]">{passagesOf(s)[0] ?? "Message"}</span>
              <span className="flex flex-col gap-1.5">
                <span className="serif text-[28px] leading-[1.15]">{s.title}</span>
                <span className="text-[13px] text-[var(--o-mute)]">
                  {s.preacher.trim()} · {gatheringName(s.serviceDay)}
                </span>
              </span>
              <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--o-faint)]">{dayMonth(s.date)}</span>
            </Link>
          </StaggerItem>
        ))}
      </Stagger>
      {studies.length > limit && (
        <button type="button" className="chip self-center" onClick={() => setLimit(limit + step)}>
          (show more · {studies.length - limit} left)
        </button>
      )}
    </div>
  );
}
