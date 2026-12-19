import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Search, Filter, X, BookOpen, Music, ScrollText, Calendar, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SermonCard } from "@/components/SermonCard";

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
  outline?: string | string[];
  videoUrl?: string;
}

const serviceDays = ["All", "Sunday", "Tuesday", "Friday"];
const serviceDayMap: Record<string, string> = {
  sun: "Sunday",
  tue: "Tuesday",
  fri: "Friday",
};

const tabs = [
  { id: "sermons",    label: "Sermons",            icon: BookOpen },
  { id: "worship",   label: "Worship & Prayers",  icon: Music },
  { id: "scriptures", label: "Scripture Teachings", icon: ScrollText },
];

export default function SermonsPage() {
  const [searchQuery, setSearchQuery]         = useState("");
  const [selectedDay, setSelectedDay]         = useState("All");
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);
  const [activeTab, setActiveTab]             = useState("sermons");
  const [sermons, setSermons]                 = useState<Sermon[]>([]);
  const [loading, setLoading]                 = useState(true);

  useEffect(() => { fetchSermons(); }, []);

  const fetchSermons = async () => {
    try {
      const res = await fetch("/api/sermons");
      if (res.ok) {
        const data = await res.json();
        setSermons(data.map((s: any) => ({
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

  const filteredSermons = sermons.filter((sermon) => {
    const matchesSearch =
      sermon.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sermon.preacher.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sermon.excerpt?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    const matchesDay     = selectedDay === "All" || sermon.serviceDay === selectedDay;
    const matchesFeatured = !showFeaturedOnly || sermon.featured;
    const hasVideo       = !!sermon.videoUrl;
    return matchesSearch && matchesDay && matchesFeatured && hasVideo;
  });

  const scriptureSermons = sermons.filter(s => !!s.outline && s.outline.length > 0);

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedDay("All");
    setShowFeaturedOnly(false);
  };

  const hasActiveFilters = searchQuery || selectedDay !== "All" || showFeaturedOnly;

  return (
    <main className="min-h-screen pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-24 xs:pt-28 sm:pt-32 pb-8 xs:pb-10 sm:pb-12">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-transparent" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9890e]/25 to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[400px] sm:w-[600px] h-[200px] sm:h-[300px]
          rounded-full bg-[#c9890e]/6 blur-[80px] pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 xs:px-5 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] xs:text-xs font-semibold
              tracking-[0.2em] uppercase text-[#f5c842]/70 mb-3">
              Spiritual Resources
            </span>
            <h1 className="font-serif font-bold tracking-tight leading-tight
              text-4xl xs:text-5xl sm:text-6xl 3xl:text-7xl
              bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-transparent mb-4">
              Sermons &amp; Teachings
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg max-w-xl">
              Explore messages, worship content, and scripture studies from our services.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 xs:px-5 sm:px-6 lg:px-8">
        {/* Premium Tab Bar */}
        <div className="flex gap-1 xs:gap-1.5 p-1 xs:p-1.5 rounded-2xl
          bg-background/60 backdrop-blur-lg border border-border/50 shadow-sm
          w-full md:w-auto md:inline-flex mb-8 xs:mb-10">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                data-testid={`tab-${tab.id}`}
                className={`relative flex-1 md:flex-none flex items-center justify-center gap-2
                  px-4 xs:px-5 sm:px-6 py-2 xs:py-2.5 rounded-xl
                  text-xs xs:text-sm font-semibold tracking-wide
                  transition-all duration-300 cursor-pointer
                  ${active
                    ? "text-white drop-shadow-md"
                    : "text-foreground/60 hover:text-foreground hover:bg-foreground/5"
                  }`}
              >
                {active && (
                  <motion.div
                    layoutId="tab-bg"
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#b8780c] via-[#e8a820] to-[#f5c842]"
                    transition={{ type: "spring", stiffness: 400, damping: 35 }}
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5 xs:h-4 xs:w-4 flex-shrink-0" />
                  <span className="hidden xs:inline">{tab.label}</span>
                  <span className="xs:hidden">{tab.id === "sermons" ? "Sermons" : tab.id === "worship" ? "Worship" : "Scripture"}</span>
                </span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "sermons" && (
            <motion.div
              key="sermons"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Search & Filter Bar */}
              <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                  <Input
                    type="search"
                    placeholder="Search by title, preacher, or topic..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-11 pr-4 h-11 rounded-full border-border/60 bg-background/60
                      focus:border-[#f5c842]/40 focus:bg-background
                      backdrop-blur-sm text-sm"
                    data-testid="input-sermon-search"
                  />
                </div>
                <div className="flex gap-2">
                  <Select value={selectedDay} onValueChange={setSelectedDay}>
                    <SelectTrigger
                      className="w-[152px] h-11 rounded-full border-border/60 bg-background/60 text-sm"
                      data-testid="select-sermon-day"
                    >
                      <SelectValue placeholder="Service day" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      {serviceDays.map((day) => (
                        <SelectItem key={day} value={day} className="rounded-lg">
                          {day === "All" ? "All Services" : day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <button
                    onClick={() => setShowFeaturedOnly(!showFeaturedOnly)}
                    data-testid="button-featured-filter"
                    className={`inline-flex items-center gap-2 h-11 px-4 xs:px-5 rounded-full
                      border text-sm font-medium transition-all duration-200 cursor-pointer
                      ${showFeaturedOnly
                        ? "bg-[#050505] text-white border-white/10"
                        : "border-border/60 bg-background/60 text-foreground/70 hover:text-foreground hover:border-[#c9890e]/40"
                      }`}
                  >
                    <Filter className="h-4 w-4" />
                    <span className="hidden xs:inline">Featured</span>
                  </button>
                </div>
              </div>

              {/* Active Filters */}
              <AnimatePresence>
                {hasActiveFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex items-center gap-2 mb-6 flex-wrap overflow-hidden"
                  >
                    <span className="text-xs text-muted-foreground font-medium">Filters:</span>
                    {searchQuery && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                        bg-[#c9890e]/12 border border-[#c9890e]/25 text-[#c9890e] text-xs font-medium">
                        "{searchQuery}"
                        <button onClick={() => setSearchQuery("")} className="hover:text-[#f5c842] transition-colors">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                    {selectedDay !== "All" && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                        bg-[#c9890e]/12 border border-[#c9890e]/25 text-[#c9890e] text-xs font-medium">
                        {selectedDay}
                        <button onClick={() => setSelectedDay("All")} className="hover:text-[#f5c842] transition-colors">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                    {showFeaturedOnly && (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full
                        bg-[#c9890e]/12 border border-[#c9890e]/25 text-[#c9890e] text-xs font-medium">
                        Featured only
                        <button onClick={() => setShowFeaturedOnly(false)} className="hover:text-[#f5c842] transition-colors">
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                    <button
                      onClick={clearFilters}
                      data-testid="button-clear-filters"
                      className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
                    >
                      Clear all
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="rounded-2xl bg-muted/40 animate-pulse h-72" />
                  ))}
                </div>
              ) : filteredSermons.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 xs:gap-6">
                  {filteredSermons.map((sermon, i) => (
                    <motion.div
                      key={sermon.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <SermonCard
                        {...sermon}
                        slug={sermon.slug}
                        excerpt={sermon.excerpt ?? ""}
                        duration={sermon.duration ?? ""}
                      />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-20"
                >
                  <div className="w-16 h-16 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto mb-4">
                    <Search className="h-7 w-7 text-muted-foreground/50" />
                  </div>
                  <p className="text-foreground/70 font-medium mb-2">No sermons found</p>
                  <p className="text-muted-foreground text-sm mb-6">Try adjusting your search or filters</p>
                  <button onClick={clearFilters} className="btn-gold px-6 py-2.5 text-sm">
                    <span className="relative z-10">Clear Filters</span>
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}

          {activeTab === "worship" && (
            <motion.div
              key="worship"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="text-center py-24"
            >
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#c9890e]/20 to-[#f5c842]/10
                border border-[#c9890e]/20 flex items-center justify-center mx-auto mb-5">
                <Music className="h-9 w-9 text-[#c9890e]/70" />
              </div>
              <h3 className="font-serif font-semibold text-xl mb-2">Worship &amp; Prayer Content</h3>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Worship recordings and prayer sessions coming soon. Check back later.
              </p>
            </motion.div>
          )}

          {activeTab === "scriptures" && (
            <motion.div
              key="scriptures"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-muted-foreground text-sm mb-8">
                Sermon outlines and scripture studies from our teaching ministry.
              </p>
              {scriptureSermons.length > 0 ? (
                <div className="space-y-4">
                  {scriptureSermons.map((sermon, i) => (
                    <motion.div
                      key={sermon.id}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <Link href={`/sermons/${sermon.slug || sermon.id}`}>
                        <div
                          className="group rounded-2xl border border-border/60 bg-card/80 backdrop-blur-sm
                            hover:border-[#c9890e]/30 hover:shadow-lg transition-all duration-300 cursor-pointer p-5 xs:p-6"
                          data-testid={`card-scripture-${sermon.id}`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                            <div>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                                border border-[#c9890e]/30 bg-[#c9890e]/8 text-[#c9890e] text-[10px] font-semibold
                                tracking-wider uppercase mb-2">
                                {sermon.serviceDay} Service
                              </span>
                              <h3 className="font-serif font-semibold text-lg sm:text-xl leading-snug
                                group-hover:text-[#c9890e] transition-colors duration-200">
                                {sermon.title}
                              </h3>
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground whitespace-nowrap">
                              <span className="flex items-center gap-1">
                                <User className="h-3.5 w-3.5" />
                                {sermon.preacher}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {sermon.date}
                              </span>
                            </div>
                          </div>
                          {sermon.excerpt && (
                            <p className="text-muted-foreground text-sm leading-relaxed line-clamp-2">
                              {sermon.excerpt}
                            </p>
                          )}
                          <p className="inline-flex items-center gap-1.5 text-xs text-[#c9890e] font-medium mt-3
                            group-hover:gap-2.5 transition-all duration-200">
                            <BookOpen className="h-3.5 w-3.5" />
                            Read full outline
                          </p>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <div className="w-16 h-16 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto mb-4">
                    <ScrollText className="h-7 w-7 text-muted-foreground/50" />
                  </div>
                  <p className="text-muted-foreground">No scripture studies available yet.</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
