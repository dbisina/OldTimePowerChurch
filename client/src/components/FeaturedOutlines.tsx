import { useState, useEffect } from "react";
import { ScrollText, ArrowRight, User, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

interface Sermon {
  id: string;
  title: string;
  preacher: string;
  serviceDay: string;
  date: string;
  excerpt?: string;
  outline?: string;
  featured: boolean;
}

const serviceDayMap: Record<string, string> = {
  sun: "Sunday",
  tue: "Tuesday",
  fri: "Friday",
};

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

export function FeaturedOutlines() {
  const [outlines, setOutlines] = useState<Sermon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchOutlines(); }, []);

  const fetchOutlines = async () => {
    try {
      const res = await fetch("/api/sermons?featured=true");
      if (res.ok) {
        const data = await res.json();
        const outlinesData = data
          .filter((s: any) => s.outline)
          .slice(0, 3)
          .map((s: any) => ({
            ...s,
            serviceDay: serviceDayMap[s.serviceDay] || s.serviceDay,
            date: new Date(s.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          }));
        setOutlines(outlinesData);
      }
    } catch (error) {
      console.error("Failed to fetch outlines:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || outlines.length === 0) return null;

  return (
    <section className="relative overflow-hidden
      py-8 xs:py-10 sm:py-12 md:py-14">
      <div className="absolute inset-0 bg-gradient-to-b from-muted/25 via-background to-background" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,_hsl(38_85%_52%_/_0.06),_transparent)]" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

      <div className="relative max-w-7xl 3xl:max-w-[1800px] 4xl:max-w-[2200px] mx-auto
                      px-3 xs:px-4 sm:px-5 lg:px-8 3xl:px-12">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col xs:flex-row xs:items-end justify-between gap-3 xs:gap-4 mb-7 xs:mb-8 sm:mb-10 3xl:mb-14"
        >
          <div>
            <span className="inline-flex items-center gap-2
              text-[10px] xs:text-xs 3xl:text-sm font-semibold tracking-[0.22em] uppercase text-primary/70 mb-2 xs:mb-3">
              <span className="w-4 xs:w-6 h-px bg-gradient-to-r from-transparent to-primary/60" />
              Study Materials
            </span>
            <h2 className="font-serif font-bold tracking-tight leading-[0.92]
              text-3xl xs:text-4xl sm:text-5xl 3xl:text-6xl 4xl:text-7xl
              mb-1.5 xs:mb-2">
              Featured <span className="text-gold-gradient">Study Materials</span>
            </h2>
            <p className="text-muted-foreground text-sm xs:text-base 3xl:text-lg">
              Deep dive into scripture with our latest teaching outlines.
            </p>
          </div>
          <Link href="/sermons?tab=scriptures" className="flex-shrink-0">
            <button className="inline-flex items-center gap-1.5 xs:gap-2 text-primary text-sm xs:text-base 3xl:text-lg font-medium
              hover:gap-2.5 transition-all duration-200 group whitespace-nowrap">
              View All Studies
              <ArrowRight className="h-4 w-4 3xl:h-5 3xl:w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </Link>
        </motion.div>

        {/* Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3
            gap-4 xs:gap-5 lg:gap-6 3xl:gap-8 4xl:gap-10"
        >
          {outlines.map((outline) => (
            <motion.div key={outline.id} variants={itemVariants}>
              <Link href={`/sermons/${outline.id}`}>
                <motion.div
                  whileHover={{ y: -5, scale: 1.01 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  className="group rounded-2xl xs:rounded-3xl overflow-hidden cursor-pointer
                    bg-card/80 dark:bg-[hsl(240_20%_8%)]
                    border border-border/60 dark:border-white/6
                    shadow-md hover:shadow-xl hover:border-primary/30
                    transition-all duration-300 h-full relative"
                >
                  <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
                  <div className="p-4 xs:p-5 sm:p-6 3xl:p-8 flex flex-col gap-3 xs:gap-4 h-full">
                    {/* Top row */}
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg
                        bg-primary/8 border border-primary/15 text-primary/80
                        text-[10px] xs:text-xs 3xl:text-sm font-medium">
                        {outline.serviceDay}
                      </span>
                      <div className="p-1.5 rounded-lg bg-primary/8 border border-primary/12">
                        <ScrollText className="h-3.5 w-3.5 3xl:h-4 3xl:w-4 text-primary/60 group-hover:text-primary transition-colors flex-shrink-0" />
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="font-serif font-semibold leading-snug tracking-tight line-clamp-2
                      group-hover:text-primary transition-colors duration-200
                      text-base xs:text-lg sm:text-xl 3xl:text-2xl">
                      {outline.title}
                    </h3>

                    {/* Excerpt */}
                    <p className="text-muted-foreground line-clamp-3 flex-1 leading-relaxed
                      text-xs xs:text-sm 3xl:text-base">
                      {outline.excerpt || "Click to read the full study outline..."}
                    </p>

                    {/* Meta */}
                    <div className="flex items-center justify-between text-muted-foreground
                      text-[10px] xs:text-xs 3xl:text-sm pt-2 border-t border-border/50">
                      <div className="flex items-center gap-1 xs:gap-1.5">
                        <User className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-primary/50" />
                        <span className="font-medium">{outline.preacher}</span>
                      </div>
                      <div className="flex items-center gap-1 xs:gap-1.5">
                        <Calendar className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-primary/50" />
                        <span>{outline.date}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
