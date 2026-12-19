import { Pin, Calendar, ArrowRight, Image as ImageIcon, FileText } from "lucide-react";
import { motion } from "framer-motion";

interface AnnouncementCardProps {
  id: string;
  title: string;
  content: string;
  type: "graphic" | "non_graphic";
  graphicUrl?: string;
  publishedAt: string;
  pinned?: boolean;
  onClick?: () => void;
}

export function AnnouncementCard({
  id,
  title,
  content,
  type,
  graphicUrl,
  publishedAt,
  pinned,
  onClick,
}: AnnouncementCardProps) {
  const baseClass = `group rounded-2xl overflow-hidden cursor-pointer transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] h-full border ${
    pinned
      ? "bg-card border-black/10 dark:border-white/20 ring-1 ring-inset ring-black/5 dark:ring-white/10"
      : "bg-card border-border hover:border-black/10 dark:hover:border-white/20"
  }`;

  if (type === "graphic" && graphicUrl) {
    return (
      <motion.div
        whileHover={{ y: -4, scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        className={baseClass}
        data-testid={`card-announcement-${id}`}
        onClick={onClick}
      >
        {/* Image */}
        <div className="aspect-[16/9] overflow-hidden relative">
          <img
            src={graphicUrl}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Badges on image */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            {pinned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/40 backdrop-blur-md text-white border border-white/10 text-[9px] uppercase tracking-[0.15em] font-semibold">
                <Pin className="h-2.5 w-2.5" />
                Pinned
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/40 backdrop-blur-md text-white border border-white/10 text-[9px] uppercase tracking-[0.15em] font-semibold">
              <ImageIcon className="h-2.5 w-2.5" />
              Graphic
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 text-primary/50" />
            <span>{publishedAt}</span>
          </div>
          <h3 className="font-serif font-semibold text-lg leading-snug tracking-tight line-clamp-2">
            {title}
          </h3>
          {content && (
            <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">{content}</p>
          )}
          <button
            className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mt-1 group-hover:gap-2.5 transition-all duration-200"
            data-testid={`button-read-more-${id}`}
          >
            View Announcement
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
      className={`${baseClass} flex flex-col`}
      data-testid={`card-announcement-${id}`}
      onClick={onClick}
    >
      <div className="p-5 flex flex-col flex-1 gap-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            {pinned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/10 text-foreground text-[9px] tracking-[0.15em] uppercase font-semibold">
                <Pin className="h-2.5 w-2.5" />
                Pinned
              </span>
            )}
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-black/5 dark:border-white/10 text-muted-foreground text-[9px] tracking-[0.15em] uppercase font-semibold">
              <FileText className="h-2.5 w-2.5" />
              Announcement
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap">
            <Calendar className="h-3 w-3 text-primary/50" />
            <span>{publishedAt}</span>
          </div>
        </div>

        {/* Decorative divider */}
        <div className="h-px w-12 bg-black/10 dark:bg-white/20 rounded-full" />

        {/* Text */}
        <h3 className="font-serif font-semibold text-xl leading-snug tracking-tight">{title}</h3>
        <p className="text-sm text-muted-foreground line-clamp-4 flex-1 leading-relaxed">{content}</p>

        <button
          className="inline-flex items-center gap-1.5 text-sm text-primary font-medium mt-auto group-hover:gap-2.5 transition-all duration-200"
          data-testid={`button-read-more-${id}`}
        >
          Read More
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </div>
    </motion.div>
  );
}
