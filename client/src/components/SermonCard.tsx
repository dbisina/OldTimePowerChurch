import { Play, User, Calendar, Clock } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

interface SermonCardProps {
  id: string;
  slug?: string;
  title: string;
  preacher: string;
  serviceDay: string;
  date: string;
  excerpt: string;
  duration: string;
  thumbnail?: string;
  thumbnailUrl?: string;
  featured?: boolean;
}

export function SermonCard({
  id,
  slug,
  title,
  preacher,
  serviceDay,
  date,
  excerpt,
  duration,
  thumbnail,
  thumbnailUrl,
  featured,
}: SermonCardProps) {
  const sermonPath = slug || id;
  const displayThumbnail = thumbnailUrl || thumbnail;

  return (
    <Link href={`/sermons/${sermonPath}`}>
      <motion.div
        whileHover={{ y: -4, scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        className={`group rounded-2xl overflow-hidden cursor-pointer
          bg-card border transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]
          ${featured
            ? "border-black/10 dark:border-white/20 ring-1 ring-black/5 dark:ring-white/10"
            : "border-border hover:border-black/10 dark:hover:border-white/20"
          }`}
        data-testid={`card-sermon-${id}`}
      >
        {/* Thumbnail */}
        <div className="relative aspect-video overflow-hidden">
          {displayThumbnail ? (
            <img
              src={displayThumbnail}
              alt={title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.07]"
            />
          ) : (
            <div className="w-full h-full bg-[#FDFBF7] dark:bg-[#050505] flex items-center justify-center relative overflow-hidden">
              <div className="relative w-14 h-14 xs:w-16 xs:h-16 rounded-full bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10 flex items-center justify-center">
                <Play className="h-6 w-6 xs:h-7 xs:w-7 text-foreground/70 ml-0.5" />
              </div>
            </div>
          )}

          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Top badges */}
          <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
            {featured && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md
                bg-black/40 backdrop-blur-md text-white
                text-[9px] uppercase tracking-[0.15em] font-semibold border border-white/10">
                Featured
              </span>
            )}
            {serviceDay && !featured && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md
                bg-black/40 backdrop-blur-sm text-white/90
                text-[9px] font-semibold uppercase tracking-[0.1em]">
                {serviceDay}
              </span>
            )}
            {featured && serviceDay && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md
                bg-black/40 backdrop-blur-sm text-white/90
                text-[9px] font-semibold uppercase tracking-[0.1em] ml-auto">
                {serviceDay}
              </span>
            )}
          </div>

          {/* Duration */}
          {duration && (
            <div className="absolute bottom-3 right-3 flex items-center gap-1
              bg-black/65 backdrop-blur-sm text-white text-[10px] xs:text-xs px-2 py-1 rounded-lg font-medium">
              <Clock className="h-3 w-3" />
              {duration}
            </div>
          )}

          {/* Play overlay */}
          <div className="absolute inset-0 flex items-center justify-center
            bg-transparent dark:group-hover:bg-black/30 transition-colors duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
            <motion.div
              className="w-14 h-14 xs:w-16 xs:h-16 rounded-full bg-white/80 dark:bg-black/50 backdrop-blur-md border border-black/5 dark:border-white/10
                flex items-center justify-center
                scale-0 group-hover:scale-100 opacity-0 group-hover:opacity-100
                transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
            >
              <Play className="h-5 w-5 xs:h-6 xs:w-6 text-foreground ml-0.5" />
            </motion.div>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 xs:p-5 sm:p-6">
          <h3 className="font-serif font-semibold leading-snug tracking-tight line-clamp-2
            text-base xs:text-lg sm:text-xl 3xl:text-xl
            mb-2 xs:mb-3
            group-hover:text-primary transition-colors duration-200">
            {title}
          </h3>

          {excerpt && (
            <p className="text-muted-foreground text-xs xs:text-sm line-clamp-2 mb-3 xs:mb-4 leading-relaxed">
              {excerpt}
            </p>
          )}

          <div className="flex items-center justify-between
            text-[10px] xs:text-xs text-muted-foreground
            pt-3 border-t border-border">
            <div className="flex items-center gap-1.5">
              <User className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-primary/50 flex-shrink-0" />
              <span className="font-medium truncate max-w-[100px] xs:max-w-none">{preacher}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-primary/50 flex-shrink-0" />
              <span>{date}</span>
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}
