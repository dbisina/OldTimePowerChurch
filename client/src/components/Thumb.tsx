import { useState } from "react";

interface ThumbProps {
  /** Tried in order; with none left the title is shown on a plain card. */
  sources: (string | null | undefined)[];
  title: string;
  className?: string;
}

function Picture({ sources, title, className = "" }: { sources: string[]; title: string; className?: string }) {
  const [at, setAt] = useState(0);
  const src = sources[at];

  if (!src) {
    return (
      <span className={`title-card ${className}`}>
        <span>{title}</span>
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      className={className}
      onError={() => setAt(at + 1)}
      // YouTube answers a missing size with a tiny grey picture.
      onLoad={(e) => e.currentTarget.naturalWidth <= 120 && /ytimg|youtube/.test(src) && setAt(at + 1)}
    />
  );
}

export function Thumb({ sources, ...rest }: ThumbProps) {
  const list = sources.filter((s): s is string => !!s);
  return <Picture key={list.join("|")} sources={list} {...rest} />;
}
