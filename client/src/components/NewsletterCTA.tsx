import { useState } from "react";
import { Mail, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export function NewsletterCTA() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    toast({ title: "Subscribed!", description: "Thank you for subscribing to our newsletter." });
    setEmail("");
    setIsSubmitting(false);
  };

  return (
    <section className="relative overflow-hidden
      py-8 xs:py-10 sm:py-12 md:py-14">

      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0d0b2e] via-[#1a0e08] to-[#0d0b2e]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
        w-[280px] xs:w-[350px] sm:w-[450px] md:w-[500px] 3xl:w-[700px]
        h-[200px] xs:h-[250px] sm:h-[300px] md:h-[350px] 3xl:h-[450px]
        rounded-full bg-[#c9890e]/8 blur-[80px] md:blur-[120px] pointer-events-none animate-divine-glow-pulse" />
      <div className="hidden xs:block absolute top-0 left-1/4 w-[200px] sm:w-[300px] h-[200px] sm:h-[300px]
        rounded-full bg-[hsl(240_60%_50%_/_0.06)] blur-[80px] sm:blur-[100px] pointer-events-none" />
      <div className="hidden xs:block absolute bottom-0 right-1/4 w-[200px] sm:w-[300px] h-[200px] sm:h-[300px]
        rounded-full bg-[#c9890e]/5 blur-[80px] sm:blur-[100px] pointer-events-none" />

      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9890e]/35 to-transparent" />

      <div className="relative z-10
        max-w-xs xs:max-w-sm sm:max-w-lg md:max-w-xl lg:max-w-2xl 3xl:max-w-3xl 4xl:max-w-4xl
        mx-auto px-3 xs:px-4 sm:px-6 3xl:px-8 text-center">

        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-5 xs:space-y-6 sm:space-y-7 3xl:space-y-9"
        >
          {/* Icon */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-10 h-10 xs:w-12 xs:h-12 sm:w-14 sm:h-14 3xl:w-16 3xl:h-16
                rounded-xl xs:rounded-2xl
                bg-gradient-to-br from-[#c9890e] to-[#f5c842]
                flex items-center justify-center shadow-gold-md">
                <Mail className="h-4 w-4 xs:h-5 xs:w-5 sm:h-6 sm:w-6 3xl:h-7 3xl:w-7 text-white" />
              </div>
              <div className="absolute -inset-2 rounded-2xl bg-[#c9890e]/15 blur-xl pointer-events-none animate-divine-glow-pulse" />
            </div>
          </div>

          {/* Eyebrow */}
          <span className="inline-flex items-center gap-1.5 xs:gap-2
            text-[10px] xs:text-xs 3xl:text-sm
            font-semibold tracking-[0.2em] uppercase text-[#f5c842]/70">
            Stay Connected
          </span>

          <h2 className="font-serif font-bold text-white leading-tight tracking-tight
            text-2xl xs:text-3xl sm:text-4xl 3xl:text-5xl">
            Never Miss a Word
          </h2>

          {/* Body */}
          <p className="text-white/60 leading-relaxed mx-auto
            text-sm xs:text-base sm:text-lg 3xl:text-xl
            max-w-[260px] xs:max-w-sm sm:max-w-lg 3xl:max-w-xl">
            Subscribe to receive weekly sermon summaries, announcements, and spiritual encouragement directly in your inbox.
          </p>

          {/* Form - stack on fold, row on xs+ */}
          <motion.form
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSubmit}
            className="flex flex-col xs:flex-row gap-2.5 xs:gap-3
              max-w-[260px] xs:max-w-xs sm:max-w-md 3xl:max-w-lg mx-auto"
          >
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/45
                focus:border-[#f5c842]/60 focus:bg-white/14 focus:ring-0
                h-10 xs:h-11 sm:h-12 3xl:h-14
                rounded-full text-sm xs:text-sm 3xl:text-base px-5
                transition-all duration-200"
              data-testid="input-newsletter-email"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold px-4 xs:px-5 sm:px-6 3xl:px-8
                h-9 xs:h-10 sm:h-11 3xl:h-12
                text-sm xs:text-sm 3xl:text-base whitespace-nowrap
                disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              data-testid="button-newsletter-subscribe"
            >
              <span className="relative z-10 flex items-center gap-2">
                {isSubmitting ? "Subscribing..." : (
                  <>Subscribe <ArrowRight className="h-3.5 w-3.5 xs:h-4 xs:w-4" /></>
                )}
              </span>
            </button>
          </motion.form>

          <p className="text-white/30 text-[10px] xs:text-xs 3xl:text-sm">
            We respect your privacy. Unsubscribe at any time.
          </p>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#c9890e]/20 to-transparent" />
    </section>
  );
}
