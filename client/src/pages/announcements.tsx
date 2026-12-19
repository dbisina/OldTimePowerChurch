import { useState, useEffect } from "react";
import { Image as ImageIcon, FileText, Pin, Calendar, Share2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AnnouncementCard } from "@/components/AnnouncementCard";
import { useToast } from "@/hooks/use-toast";

interface Announcement {
  id: string;
  title: string;
  contentHtml?: string;
  type: "graphic" | "non_graphic";
  graphicUrl?: string;
  publishedAt: string;
  pinned: boolean;
}

type FilterType = "all" | "pinned" | "graphic" | "text";

const filterOptions: { id: FilterType; label: string; icon?: React.FC<any> }[] = [
  { id: "all",     label: "All" },
  { id: "pinned",  label: "Pinned",       icon: Pin },
  { id: "graphic", label: "With Graphics", icon: ImageIcon },
  { id: "text",    label: "Text Only",     icon: FileText },
];

export default function AnnouncementsPage() {
  const [filter, setFilter]               = useState<FilterType>("all");
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading]             = useState(true);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [dialogOpen, setDialogOpen]       = useState(false);
  const { toast } = useToast();

  useEffect(() => { fetchAnnouncements(); }, []);

  const fetchAnnouncements = async () => {
    try {
      const res = await fetch("/api/announcements");
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(
          (Array.isArray(data) ? data : []).map((a: any) => ({
            ...a,
            content: a.contentHtml,
            publishedAt: new Date(a.publishedAt).toLocaleDateString("en-US", {
              month: "short", day: "numeric", year: "numeric",
            }),
          }))
        );
      }
    } catch (error) {
      console.error("Failed to fetch announcements:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAnnouncements = announcements.filter((a) => {
    if (filter === "pinned")  return a.pinned;
    if (filter === "graphic") return a.type === "graphic";
    if (filter === "text")    return a.type === "non_graphic";
    return true;
  });

  const pinnedAnnouncements   = filteredAnnouncements.filter((a) => a.pinned);
  const regularAnnouncements  = filteredAnnouncements.filter((a) => !a.pinned);

  const graphicCount = announcements.filter(a => a.type === "graphic").length;
  const textCount    = announcements.filter(a => a.type === "non_graphic").length;
  const pinnedCount  = announcements.filter(a => a.pinned).length;

  const counts: Record<FilterType, number> = {
    all:     announcements.length,
    pinned:  pinnedCount,
    graphic: graphicCount,
    text:    textCount,
  };

  const handleAnnouncementClick = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setDialogOpen(true);
  };

  const handleShare = async () => {
    if (!selectedAnnouncement) return;
    const shareUrl = `${window.location.origin}/announcements#${selectedAnnouncement.id}`;
    if (navigator.share) {
      await navigator.share({
        title: selectedAnnouncement.title,
        text: selectedAnnouncement.contentHtml || "",
        url: shareUrl,
      });
    } else {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied!", description: "Announcement link copied to clipboard" });
    }
  };

  return (
    <main className="min-h-screen pb-12">
      {/* Hero */}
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
              News & Updates
            </span>
            <h1 className="font-serif font-bold tracking-tight leading-tight
              text-4xl xs:text-5xl sm:text-6xl 3xl:text-7xl
              bg-gradient-to-br from-foreground via-foreground to-foreground/60 bg-clip-text text-transparent mb-4">
              Announcements
            </h1>
            <p className="text-muted-foreground text-base sm:text-lg max-w-xl">
              Stay updated with the latest news, events, and happenings at Old Time Power Church.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 xs:px-5 sm:px-6 lg:px-8">
        {/* Filter Pills */}
        <div className="flex gap-2 xs:gap-2.5 mb-8 xs:mb-10 flex-wrap">
          {filterOptions.map(({ id, label, icon: Icon }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                onClick={() => setFilter(id)}
                data-testid={`button-filter-${id}`}
                className={`inline-flex items-center gap-1.5 xs:gap-2
                  px-4 xs:px-5 py-2 xs:py-2.5 rounded-full
                  border text-xs xs:text-sm font-semibold tracking-wide
                  transition-all duration-200 cursor-pointer
                  ${active
                    ? "bg-[#050505] text-white border-white/10"
                    : "border-border/60 bg-background/60 text-foreground/70 hover:text-foreground hover:border-[#c9890e]/40"
                  }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5 xs:h-4 xs:w-4" />}
                {label}
                <span className={`text-[10px] xs:text-xs font-normal ${active ? "opacity-80" : "opacity-50"}`}>
                  ({counts[id]})
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xs:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl bg-muted/40 animate-pulse h-48" />
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={filter}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {pinnedAnnouncements.length > 0 && (
                <div className="mb-10">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg
                      bg-[#050505] border border-white/10">
                      <Pin className="h-3.5 w-3.5 text-white" />
                    </div>
                    <h2 className="font-serif text-lg xs:text-xl font-semibold">Pinned</h2>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xs:gap-6">
                    {pinnedAnnouncements.map((announcement, i) => (
                      <motion.div
                        key={announcement.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <AnnouncementCard
                          {...announcement}
                          content={announcement.contentHtml || ""}
                          onClick={() => handleAnnouncementClick(announcement)}
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {regularAnnouncements.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-muted/80">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                    <h2 className="font-serif text-lg xs:text-xl font-semibold">Recent</h2>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 xs:gap-6">
                    {regularAnnouncements.map((announcement, i) => (
                      <motion.div
                        key={announcement.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.07, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <AnnouncementCard
                          {...announcement}
                          content={announcement.contentHtml || ""}
                          onClick={() => handleAnnouncementClick(announcement)}
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {filteredAnnouncements.length === 0 && (
                <div className="text-center py-20">
                  <div className="w-16 h-16 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto mb-4">
                    <FileText className="h-7 w-7 text-muted-foreground/50" />
                  </div>
                  <p className="text-foreground/70 font-medium mb-1">No announcements found</p>
                  <p className="text-muted-foreground text-sm">Check back later for updates.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Announcement Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 rounded-2xl border-0 shadow-2xl">
          {selectedAnnouncement && (
            <>
              {selectedAnnouncement.type === "graphic" && selectedAnnouncement.graphicUrl && (
                <div className="w-full overflow-hidden relative bg-black">
                  <img
                    src={selectedAnnouncement.graphicUrl}
                    alt={selectedAnnouncement.title}
                    className="w-full h-auto max-h-[55vh] object-contain mx-auto"
                  />
                  <div className="absolute top-4 left-4 flex items-center gap-2">
                    {selectedAnnouncement.pinned && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                        bg-[#050505] text-white text-xs font-semibold border border-white/10">
                        <Pin className="h-3 w-3" />
                        Pinned
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                      bg-black/60 backdrop-blur-sm text-white text-xs font-medium">
                      <ImageIcon className="h-3 w-3" />
                      Graphic
                    </span>
                  </div>
                </div>
              )}

              <div className="p-5 xs:p-6 flex-1 overflow-y-auto">
                <DialogHeader className="mb-4">
                  {selectedAnnouncement.type === "non_graphic" && (
                    <div className="flex items-center gap-2 mb-3">
                      {selectedAnnouncement.pinned && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                          bg-[#c9890e]/12 text-[#c9890e] text-xs font-semibold">
                          <Pin className="h-3 w-3" />
                          Pinned
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full
                        border border-border/60 text-muted-foreground text-xs font-medium">
                        <FileText className="h-3 w-3" />
                        Announcement
                      </span>
                    </div>
                  )}
                  <DialogTitle className="font-serif text-2xl xs:text-3xl leading-tight font-bold">
                    {selectedAnnouncement.title}
                  </DialogTitle>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-2">
                    <Calendar className="h-4 w-4" />
                    <span>{selectedAnnouncement.publishedAt}</span>
                  </div>
                </DialogHeader>

                {selectedAnnouncement.contentHtml && (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-base leading-relaxed whitespace-pre-wrap">
                      {selectedAnnouncement.contentHtml}
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-border/50 p-4 flex items-center justify-between bg-muted/20">
                <p className="text-xs text-muted-foreground">Old Time Power Church</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleShare}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-full
                      border border-border/60 bg-background text-sm font-medium
                      hover:border-[#c9890e]/40 hover:bg-[#c9890e]/5 transition-all duration-200"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </button>
                  <button
                    onClick={() => setDialogOpen(false)}
                    className="btn-gold h-9 px-5 text-sm"
                  >
                    <span className="relative z-10">Close</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
