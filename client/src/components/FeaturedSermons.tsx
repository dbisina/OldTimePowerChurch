import { useState, useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { SermonCard } from "./SermonCard";
import { Link } from "wouter";

interface Sermon {
  id: string;
  slug?: string;
  title: string;
  preacher: string;
  serviceDay: string;
  date: string;
  excerpt?: string;
  duration?: string;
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

export function FeaturedSermons() {
  const [sermons, setSermons] = useState<Sermon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchSermons(); }, []);

  const fetchSermons = async () => {
    try {
      const res = await fetch("/api/sermons?limit=3");
      if (res.ok) {
        const data = await res.json();
        setSermons(data.slice(0, 3).map((s: any) => ({
          ...s,
          serviceDay: serviceDayMap[s.serviceDay] || s.serviceDay,
          date: new Date(s.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
        })));
      }
    } catch (error) {
      console.error("Failed to fetch sermons:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="max-w-7xl 3xl:max-w-[1800px] 4xl:max-w-[2200px] mx-auto
                        px-3 xs:px-4 sm:px-5 lg:px-8 3xl:px-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 xs:gap-5 lg:gap-6 3xl:gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="aspect-video rounded-xl xs:rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (sermons.length === 0) return null;

  return (
    <section className="relative overflow-hidden py-8 xs:py-10 sm:py-12 md:py-14">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-muted/20" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_60%,_hsl(38_85%_52%_/_0.05),_transparent)]" />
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
              Messages
            </span>
            <h2 className="font-serif font-bold tracking-tight leading-[0.92]
              text-3xl xs:text-4xl sm:text-5xl md:text-5xl 3xl:text-6xl 4xl:text-7xl
              mb-1.5 xs:mb-2">
              Recent <span className="text-gold-gradient">Sermons</span>
            </h2>
            <p className="text-muted-foreground text-sm xs:text-base 3xl:text-lg">
              Watch our latest messages and be encouraged in your faith.
            </p>
          </div>
          <Link href="/sermons" className="flex-shrink-0">
            <button
              className="inline-flex items-center gap-1.5 xs:gap-2 text-primary text-sm xs:text-base 3xl:text-lg font-medium
                hover:gap-2.5 transition-all duration-200 group whitespace-nowrap"
              data-testid="button-view-all-sermons"
            >
              View All Sermons
              <ArrowRight className="h-4 w-4 3xl:h-5 3xl:w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </Link>
        </motion.div>

        {/* Grid
            fold (280px): 1 col
            sm (640px):   1 col (cards still need width)
            md (768px):   2 col
            lg (1024px):  3 col
            3xl (1920px): 3 col (larger cards)
        */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-40px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3
            gap-4 xs:gap-5 lg:gap-6 3xl:gap-8 4xl:gap-10"
        >
          {sermons.map((sermon) => (
            <motion.div key={sermon.id} variants={itemVariants}>
              <SermonCard
                {...sermon}
                slug={sermon.slug}
                excerpt={sermon.excerpt ?? ""}
                duration={sermon.duration ?? ""}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

