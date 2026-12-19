import { useState } from "react";
import { MapPin, Clock, Send, ExternalLink, Mail } from "lucide-react";
import { SiTelegram, SiFacebook } from "react-icons/si";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

// Church coordinates: 5.563793905003396, 5.794660028834878
const CHURCH_LAT = 5.563793905003396;
const CHURCH_LNG = 5.794660028834878;
const CHURCH_FB = "https://www.facebook.com/OLDTIMEPOWERCHURCH/";

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

const serviceTimes = [
  { day: "Sunday", name: "Saviour's Exaltation Service", time: "8:00 AM" },
  { day: "Tuesday", name: "Scripture Expository Service", time: "5:00 PM" },
  { day: "Friday", name: "Spirit Empowerment Service", time: "5:00 PM" },
];

export default function ContactPage() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 1000));

    toast({
      title: "Message Sent!",
      description: "Thank you for reaching out. We'll get back to you soon.",
    });

    setFormData({ name: "", subject: "", message: "" });
    setIsSubmitting(false);
  };

  return (
    <main className="min-h-screen pt-14 xs:pt-[60px] md:pt-[68px]">

      <section className="relative overflow-hidden py-12 xs:py-16 sm:py-20 md:py-24">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/20 to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_50%_40%,_hsl(38_85%_52%_/_0.10),_transparent)]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[400px] rounded-full bg-[#c9890e]/8 blur-[120px] pointer-events-none animate-divine-glow-pulse" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-flex items-center gap-2 text-[10px] xs:text-xs font-semibold tracking-[0.22em] uppercase text-primary/70 mb-3 xs:mb-4">
              <span className="w-6 xs:w-8 h-px bg-gradient-to-r from-transparent to-primary/60" />
              Reach Out
              <span className="w-6 xs:w-8 h-px bg-gradient-to-l from-transparent to-primary/60" />
            </span>
            <h1 className="font-serif font-bold tracking-tight leading-[0.92] text-4xl xs:text-5xl sm:text-6xl md:text-7xl mb-4 xs:mb-5">
              <span className="text-gold-gradient">Get In</span>{" "}
              <span className="text-foreground">Touch</span>
            </h1>
            <p className="text-muted-foreground leading-relaxed max-w-xs xs:max-w-sm sm:max-w-lg md:max-w-2xl mx-auto text-sm xs:text-base sm:text-lg md:text-xl">
              We would love to hear from you. Reach out with any questions, prayer requests, or just to say hello.
            </p>
            <div className="flex justify-center mt-5 xs:mt-6">
              <div className="h-px w-32 xs:w-40 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Main Content: Form + Info ── */}
      <section className="relative overflow-hidden py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/10 via-background to-background" />
        <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full bg-[hsl(240_60%_50%_/_0.04)] blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-[350px] h-[300px] rounded-full bg-[#c9890e]/5 blur-[80px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 xs:gap-8 lg:gap-12">

            {/* ── Form Column ── */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="relative rounded-2xl xs:rounded-3xl overflow-hidden
                bg-card/80 backdrop-blur-sm border border-border/60 shadow-md p-6 xs:p-7 sm:p-8">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,_hsl(38_85%_52%_/_0.05),_transparent)] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

                <div className="relative">
                  <div className="flex items-center gap-3 mb-6 xs:mb-7">
                    <div className="relative flex-shrink-0">
                      <div className="absolute -inset-1.5 rounded-xl bg-[#c9890e]/15 blur-md pointer-events-none" />
                      <div className="relative w-10 h-10 xs:w-11 xs:h-11 rounded-xl bg-[#050505] border border-white/10 flex items-center justify-center">
                        <Mail className="h-4 w-4 xs:h-5 xs:w-5 text-white" />
                      </div>
                    </div>
                    <div>
                      <h2 className="font-serif text-xl xs:text-2xl font-semibold">Send Us a Message</h2>
                      <p className="text-muted-foreground text-xs xs:text-sm">We reply within 24 hours</p>
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4 xs:space-y-5">
                    <div className="space-y-1.5">
                      <Label htmlFor="name" className="text-sm font-medium text-foreground/80">
                        Your Name
                      </Label>
                      <Input
                        id="name"
                        placeholder="Enter your name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                        data-testid="input-contact-name"
                        className="bg-background/50 border-border/60 rounded-xl focus:border-primary/50 focus-visible:ring-primary/30 text-sm xs:text-base h-11 xs:h-12"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="subject" className="text-sm font-medium text-foreground/80">
                        Subject
                      </Label>
                      <Input
                        id="subject"
                        placeholder="How can we help?"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        required
                        data-testid="input-contact-subject"
                        className="bg-background/50 border-border/60 rounded-xl focus:border-primary/50 focus-visible:ring-primary/30 text-sm xs:text-base h-11 xs:h-12"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="message" className="text-sm font-medium text-foreground/80">
                        Message
                      </Label>
                      <Textarea
                        id="message"
                        placeholder="Your message..."
                        rows={5}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        required
                        data-testid="input-contact-message"
                        className="bg-background/50 border-border/60 rounded-xl focus:border-primary/50 focus-visible:ring-primary/30 text-sm xs:text-base resize-none"
                      />
                    </div>

                    <div className="pt-1">
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        data-testid="button-contact-submit"
                        className="relative w-full h-12 xs:h-13 rounded-xl overflow-hidden border-0
                          bg-gradient-to-r from-[#c9890e] via-[#f5c842] to-[#c9890e]
                          bg-[length:200%_100%] bg-left
                          hover:bg-right transition-all duration-500
                          text-white font-semibold text-sm xs:text-base
                          border border-white/10 hover:border-white/20 transition-all duration-300"
                      >
                        <span className="absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_50%_0%,_rgba(255,255,255,0.15),_transparent)] pointer-events-none" />
                        {isSubmitting ? (
                          <span className="flex items-center gap-2">
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            Sending...
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            <Send className="h-4 w-4" />
                            Send Message
                          </span>
                        )}
                      </Button>
                    </div>
                  </form>
                </div>
              </div>
            </motion.div>

            {/* ── Info Column ── */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-60px" }}
              className="space-y-4 xs:space-y-5"
            >
              {/* Location card */}
              <motion.div
                variants={itemVariants}
                className="relative rounded-2xl xs:rounded-3xl overflow-hidden
                  bg-card/80 backdrop-blur-sm border border-border/60 shadow-md p-5 xs:p-6"
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
                <div className="flex items-start gap-3 xs:gap-4">
                  <div className="relative flex-shrink-0">
                    <div className="absolute -inset-1.5 rounded-xl bg-[#c9890e]/15 blur-md pointer-events-none" />
                    <div className="relative w-10 h-10 xs:w-11 xs:h-11 rounded-xl bg-[#050505] border border-white/10 flex items-center justify-center">
                      <MapPin className="h-4 w-4 xs:h-5 xs:w-5 text-white" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif font-semibold text-base xs:text-lg mb-1">Location</h3>
                    <p className="text-muted-foreground text-sm xs:text-base leading-relaxed">
                      Old Time Power Church<br />
                      Warri, Delta State, Nigeria
                    </p>
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${CHURCH_LAT},${CHURCH_LNG}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="link-get-directions"
                      className="inline-flex items-center gap-1.5 mt-2.5 text-primary text-xs xs:text-sm font-medium hover:underline underline-offset-2"
                    >
                      Get Directions
                      <ExternalLink className="h-3 w-3 xs:h-3.5 xs:w-3.5" />
                    </a>
                  </div>
                </div>
              </motion.div>

              {/* Service times card */}
              <motion.div
                variants={itemVariants}
                className="relative rounded-2xl xs:rounded-3xl overflow-hidden
                  bg-card/80 backdrop-blur-sm border border-border/60 shadow-md p-5 xs:p-6"
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
                <div className="flex items-center gap-3 mb-4 xs:mb-5">
                  <div className="relative flex-shrink-0">
                    <div className="absolute -inset-1.5 rounded-xl bg-[#c9890e]/15 blur-md pointer-events-none" />
                    <div className="relative w-10 h-10 xs:w-11 xs:h-11 rounded-xl bg-[#050505] border border-white/10 flex items-center justify-center">
                      <Clock className="h-4 w-4 xs:h-5 xs:w-5 text-white" />
                    </div>
                  </div>
                  <h3 className="font-serif font-semibold text-base xs:text-lg">Service Times</h3>
                </div>
                <div className="space-y-2.5 xs:space-y-3">
                  {serviceTimes.map((s, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between py-2.5 xs:py-3 px-3 xs:px-4 rounded-xl bg-background/50 border border-border/40"
                    >
                      <div>
                        <p className="font-medium text-sm xs:text-base leading-tight">{s.day}</p>
                        <p className="text-muted-foreground text-xs xs:text-sm">{s.name}</p>
                      </div>
                      <span className="text-primary font-semibold text-sm xs:text-base font-serif flex-shrink-0 ml-3">
                        {s.time}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Social links card */}
              <motion.div
                variants={itemVariants}
                className="relative rounded-2xl xs:rounded-3xl overflow-hidden
                  bg-card/80 backdrop-blur-sm border border-border/60 shadow-md p-5 xs:p-6"
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
                <h3 className="font-serif font-semibold text-base xs:text-lg mb-4 xs:mb-5">Connect With Us</h3>

                <div className="space-y-3 xs:space-y-4">
                  {/* Facebook */}
                  <div className="flex items-center gap-3 xs:gap-4">
                    <div className="w-10 h-10 xs:w-11 xs:h-11 rounded-xl bg-[#1877f2]/10 border border-[#1877f2]/20 flex items-center justify-center flex-shrink-0">
                      <SiFacebook className="h-4 w-4 xs:h-5 xs:w-5 text-[#1877f2]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm xs:text-base">Facebook</p>
                      <a
                        href={CHURCH_FB}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1877f2] hover:underline underline-offset-2 text-xs xs:text-sm flex items-center gap-1 w-fit"
                      >
                        Follow us on Facebook
                        <ExternalLink className="h-3 w-3 xs:h-3.5 xs:w-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Telegram */}
                  <div className="flex items-center gap-3 xs:gap-4">
                    <div className="w-10 h-10 xs:w-11 xs:h-11 rounded-xl bg-[#0088cc]/10 border border-[#0088cc]/20 flex items-center justify-center flex-shrink-0">
                      <SiTelegram className="h-4 w-4 xs:h-5 xs:w-5 text-[#0088cc]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm xs:text-base">Telegram</p>
                      <a
                        href="https://t.me/+OTPC_Group"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0088cc] hover:underline underline-offset-2 text-xs xs:text-sm flex items-center gap-1 w-fit"
                      >
                        Join Our Group
                        <ExternalLink className="h-3 w-3 xs:h-3.5 xs:w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Map Section ── */}
      <section className="relative overflow-hidden py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-8 xs:mb-10"
          >
            <span className="inline-flex items-center gap-2 text-[10px] xs:text-xs font-semibold tracking-[0.22em] uppercase text-primary/70 mb-3 xs:mb-4">
              <span className="w-6 xs:w-8 h-px bg-gradient-to-r from-transparent to-primary/60" />
              Find Us
              <span className="w-6 xs:w-8 h-px bg-gradient-to-l from-transparent to-primary/60" />
            </span>
            <h2 className="font-serif font-bold tracking-tight text-2xl xs:text-3xl sm:text-4xl">
              <span className="text-gold-gradient">Our</span>{" "}
              <span className="text-foreground">Location</span>
            </h2>
            <div className="flex justify-center mt-4 xs:mt-5">
              <div className="h-px w-28 xs:w-36 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative rounded-2xl xs:rounded-3xl overflow-hidden border border-border/60 shadow-md"
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent z-10" />
            <div className="aspect-[16/7] bg-muted">
              <iframe
                src={`https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3975.5!2d${CHURCH_LNG}!3d${CHURCH_LAT}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zNcKwMzMnNDkuNyJOIDXCsDQ3JzQwLjgiRQ!5e0!3m2!1sen!2sng!4v1700000000000!5m2!1sen!2sng`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Church location map"
              />
            </div>
            <div className="p-4 xs:p-5 bg-card/80 backdrop-blur-sm border-t border-border/60">
              <Button
                variant="outline"
                className="w-full sm:w-auto rounded-xl border-primary/30 hover:border-primary/60 hover:bg-primary/5 text-primary font-medium"
                asChild
              >
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${CHURCH_LAT},${CHURCH_LNG}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="link-get-directions"
                >
                  <MapPin className="h-4 w-4 mr-2" />
                  Get Directions to Old Time Power Church
                </a>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  );
}
