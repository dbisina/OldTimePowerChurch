import { useState, useEffect } from "react";
import { ArrowRight, Megaphone, Calendar, Pin, Image as ImageIcon, FileText, Share2 } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AnnouncementCard } from "./AnnouncementCard";
import { Link } from "wouter";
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

export function AnnouncementsPreview() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/announcements?limit=2")
      .then(res => res.json())
      .then(data => { setAnnouncements(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const handleAnnouncementClick = (announcement: Announcement) => {
    setSelectedAnnouncement({
      ...announcement,
      publishedAt: new Date(announcement.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    });
    setDialogOpen(true);
  };

  const handleShare = async () => {
    if (!selectedAnnouncement) return;
    const shareUrl = `${window.location.origin}/announcements#${selectedAnnouncement.id}`;
    if (navigator.share) {
      await navigator.share({ title: selectedAnnouncement.title, text: selectedAnnouncement.contentHtml || "", url: shareUrl });
    } else {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copied!", description: "Announcement link copied to clipboard" });
    }
  };

  if (!loading && announcements.length === 0) return null;

  return (
    <section className="relative overflow-hidden
      py-8 xs:py-10 sm:py-12 md:py-14">
      <div className="absolute inset-0 bg-gradient-to-b from-muted/20 via-muted/40 to-background" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_20%_50%,_hsl(38_85%_52%_/_0.05),_transparent)]" />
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
          <div className="flex items-center gap-3 xs:gap-4">
            <div className="relative flex-shrink-0
              w-11 h-11 xs:w-12 xs:h-12 3xl:w-14 3xl:h-14
              rounded-xl xs:rounded-2xl
              bg-gradient-to-br from-[#c9890e] to-[#f5c842]
              flex items-center justify-center shadow-gold-sm">
              <Megaphone className="h-5 w-5 xs:h-6 xs:w-6 3xl:h-7 3xl:w-7 text-white" />
              <div className="absolute -inset-1.5 rounded-2xl bg-[#c9890e]/15 blur-md pointer-events-none" />
            </div>
            <div>
              <span className="inline-flex items-center gap-2
                text-[10px] xs:text-xs 3xl:text-sm font-semibold tracking-[0.22em] uppercase text-primary/70 mb-1 xs:mb-1.5">
                <span className="w-4 h-px bg-gradient-to-r from-transparent to-primary/60" />
                Latest Updates
              </span>
              <h2 className="font-serif font-bold tracking-tight leading-[0.92]
                text-2xl xs:text-3xl sm:text-4xl 3xl:text-5xl 4xl:text-6xl">
                Announcements
              </h2>
            </div>
          </div>
          <Link href="/announcements" className="flex-shrink-0">
            <button
              className="inline-flex items-center gap-1.5 xs:gap-2 text-primary text-sm xs:text-base 3xl:text-lg font-medium
                hover:gap-2.5 transition-all duration-200 group whitespace-nowrap"
              data-testid="button-view-all-announcements"
            >
              View All
              <ArrowRight className="h-4 w-4 3xl:h-5 3xl:w-5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </Link>
        </motion.div>

        {/* Grid
            fold-sm: 1 col
            lg+: 2 col
        */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 xs:gap-5 lg:gap-6 3xl:gap-8">
            {[1, 2].map((i) => (
              <div key={i} className="h-40 xs:h-48 bg-muted animate-pulse rounded-xl xs:rounded-2xl" />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-4 xs:gap-5 lg:gap-6 3xl:gap-8 4xl:gap-10"
          >
            {announcements.map((announcement) => (
              <AnnouncementCard
                key={announcement.id}
                id={announcement.id}
                title={announcement.title}
                content={announcement.contentHtml || ""}
                type={announcement.type}
                graphicUrl={announcement.graphicUrl}
                publishedAt={new Date(announcement.publishedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                pinned={announcement.pinned}
                onClick={() => handleAnnouncementClick(announcement)}
              />
            ))}
          </motion.div>
        )}
      </div>

      {/* Announcement Detail Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100vw-24px)] xs:w-auto max-w-[calc(100vw-24px)] xs:max-w-lg sm:max-w-2xl
          max-h-[90dvh] overflow-hidden flex flex-col p-0 rounded-2xl border-0 shadow-2xl">
          {selectedAnnouncement && (
            <>
              {/* Graphic image */}
              {selectedAnnouncement.type === "graphic" && selectedAnnouncement.graphicUrl && (
                <div className="w-full bg-black/50 flex items-center justify-center relative flex-shrink-0">
                  <img
                    src={selectedAnnouncement.graphicUrl}
                    alt={selectedAnnouncement.title}
                    className="max-h-[50dvh] xs:max-h-[55dvh] sm:max-h-[60dvh] w-auto mx-auto object-contain cursor-pointer"
                    onClick={() => window.open(selectedAnnouncement.graphicUrl!, "_blank")}
                    title="Click to view full size"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    {selectedAnnouncement.pinned && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#c9890e] to-[#f5c842] text-white text-xs font-semibold">
                        <Pin className="h-3 w-3" />Pinned
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-sm text-white text-xs">
                      <ImageIcon className="h-3 w-3" />Graphic
                    </span>
                  </div>
                  <p className="absolute bottom-2 right-2 text-[10px] xs:text-xs text-white/50">Click image to view full size</p>
                </div>
              )}

              {/* Content */}
              <div className="p-4 xs:p-5 sm:p-6 flex-1 overflow-y-auto">
                <DialogHeader className="mb-3 xs:mb-4">
                  {selectedAnnouncement.type === "non_graphic" && (
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      {selectedAnnouncement.pinned && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#c9890e]/15 text-[#c9890e] text-xs font-semibold">
                          <Pin className="h-3 w-3" />Pinned
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border text-muted-foreground text-xs">
                        <FileText className="h-3 w-3" />Text Announcement
                      </span>
                    </div>
                  )}
                  <DialogTitle className="font-serif leading-tight tracking-tight
                    text-xl xs:text-2xl sm:text-3xl">
                    {selectedAnnouncement.title}
                  </DialogTitle>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground mt-2">
                    <Calendar className="h-3.5 w-3.5 text-primary/50" />
                    <span>{selectedAnnouncement.publishedAt}</span>
                  </div>
                </DialogHeader>

                {selectedAnnouncement.contentHtml && (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-sm xs:text-base leading-relaxed whitespace-pre-wrap">
                      {selectedAnnouncement.contentHtml}
                    </p>
                  </div>
                )}
              </div>

              {/* Dialog footer */}
              <div className="border-t p-3 xs:p-4 flex items-center justify-between bg-muted/30 flex-shrink-0">
                <p className="text-[10px] xs:text-xs text-muted-foreground">Old Time Power Church</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 border border-border hover:border-primary/30 hover:bg-primary/5 text-foreground/80 hover:text-foreground px-3 py-1.5 rounded-lg text-xs xs:text-sm font-medium transition-colors"
                  >
                    <Share2 className="h-3.5 w-3.5" />Share
                  </button>
                  <button
                    onClick={() => setDialogOpen(false)}
                    className="bg-gradient-to-r from-[#c9890e] to-[#f5c842] text-white px-3 py-1.5 rounded-lg text-xs xs:text-sm font-medium shadow-gold-xs hover:shadow-gold-sm transition-all"
                  >
                    Close
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
