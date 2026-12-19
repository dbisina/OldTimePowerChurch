import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { Link } from "wouter";

const heroSlide1 = "/images/generated_images/subtle_golden_radial_glow_background.png";
const heroSlide2 = "/images/generated_images/worship_prayer_blurred_silhouettes.png";
const heroSlide3 = "/images/generated_images/bible_with_dove_light_ray.png";

interface Slide {
  image: string;
  eyebrow: string;
  headline: string;
  subheadline: string;
  ctaPrimary: { text: string; href?: string; action?: string };
  ctaSecondary?: { text: string; href?: string };
}

interface HeroCarouselProps {
  onConnectClick: () => void;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 80 : -80,
    opacity: 0,
    scale: 0.96,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x:       { type: "spring", stiffness: 200, damping: 26 },
      opacity: { duration: 0.6 },
      scale:   { duration: 0.6 },
    },
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -80 : 80,
    opacity: 0,
    scale: 0.96,
    transition: {
      x:       { type: "spring", stiffness: 200, damping: 26 },
      opacity: { duration: 0.45 },
    },
  }),
};

const textContainerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const textItemVariants = {
  hidden:  { opacity: 0, y: 40, filter: "blur(12px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] } },
};

export function HeroCarousel({ onConnectClick }: HeroCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);

  const slides: Slide[] = [
    {
      image: heroSlide1,
      eyebrow: "Welcome to Old Time Power Church",
      headline: "Old Time Revival",
      subheadline: "Preparing the Way for the Lord",
      ctaPrimary:   { text: "Join a Service", href: "#services" },
      ctaSecondary: { text: "Watch Latest Sermon", href: "/sermons" },
    },
    {
      image: heroSlide2,
      eyebrow: "Sunday 8:00 AM",
      headline: "Saviour's Exaltation",
      subheadline: "A time of praise, proclamation and revival",
      ctaPrimary: { text: "Plan Your Visit", href: "/contact" },
    },
    {
      image: heroSlide3,
      eyebrow: "Scripture · Spirit · Community",
      headline: "Preparing the Way",
      subheadline: "Scripture-centred teaching, Spirit empowerment and community renewal",
      ctaPrimary: { text: "Subscribe for Sermons", action: "openConnect" },
    },
  ];

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setDirection(1);
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 7000);
    return () => clearInterval(interval);
  }, [isPaused, slides.length]);

  const nextSlide = () => { setDirection(1);  setCurrentSlide((p) => (p + 1) % slides.length); };
  const prevSlide = () => { setDirection(-1); setCurrentSlide((p) => (p - 1 + slides.length) % slides.length); };
  const goToSlide = (i: number) => { setDirection(i > currentSlide ? 1 : -1); setCurrentSlide(i); };

  const slide = slides[currentSlide];

  const PrimaryButton = ({ slide }: { slide: Slide }) => {
    const cls = `
      relative overflow-hidden group
      inline-flex items-center justify-center gap-3
      bg-[#FDFBF7] text-[#050505]
      font-medium tracking-wide
      text-sm 3xl:text-base
      pl-6 pr-2 py-2
      w-full xs:w-auto
      rounded-md
      ring-1 ring-black/5
      transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]
      active:scale-[0.97]
    `;
    const inner = (
      <>
        <span className="relative z-10">
          {slide.ctaPrimary.text}
        </span>
        <div className="w-8 h-8 rounded-md bg-black/5 flex items-center justify-center group-hover:translate-x-1 group-hover:-translate-y-[0.5px] group-hover:scale-105 transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
          <ArrowRight className="w-4 h-4 text-[#050505]" />
        </div>
      </>
    );
    if (slide.ctaPrimary.action === "openConnect")
      return <button onClick={onConnectClick} className={cls} data-testid="button-hero-primary">{inner}</button>;
    if (slide.ctaPrimary.href?.startsWith("#"))
      return <a href={slide.ctaPrimary.href} className={cls} data-testid="button-hero-primary">{inner}</a>;
    return (
      <Link href={slide.ctaPrimary.href || "/"} className={cls} data-testid="button-hero-primary">
        {inner}
      </Link>
    );
  };

  return (
    <div
      className="relative h-svh min-h-[560px] w-full overflow-hidden bg-[#050310]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      role="region"
      aria-live="polite"
      aria-label="Hero carousel"
      data-testid="hero-carousel"
    >
      {/* Background image layers - always dark */}
      {slides.map((s, index) => (
        <motion.div
          key={index}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: index === currentSlide ? 1 : 0 }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
        >
          <div
            className="absolute inset-0 bg-cover bg-center brightness-[0.4] saturate-[1.2] transition-transform duration-[8000ms] ease-out"
            style={{
              backgroundImage: `url(${s.image})`,
              transform: index === currentSlide ? "scale(1.04)" : "scale(1.1)",
            }}
          />
          {/* Layered dark overlays */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/80" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,_hsl(38_85%_52%_/_0.08),_transparent)]" />
        </motion.div>
      ))}

      {/* Gold ambient orbs */}
      <div className="absolute top-1/4 left-1/3 w-[400px] md:w-[700px] 3xl:w-[1000px] h-[400px] md:h-[700px] 3xl:h-[1000px]
        rounded-full bg-[hsl(38_85%_52%_/_0.05)] blur-[100px] md:blur-[160px] pointer-events-none animate-divine-glow-pulse" />
      <div className="hidden sm:block absolute bottom-1/4 right-1/4 w-[300px] md:w-[500px] h-[300px] md:h-[500px]
        rounded-full bg-[hsl(240_50%_60%_/_0.04)] blur-[80px] md:blur-[120px] pointer-events-none" />

      {/* Content */}
      <div className="relative h-full flex items-center justify-center
                      px-4 xs:px-5 sm:px-8 lg:px-12 3xl:px-16
                      pt-16 xs:pt-20 md:pt-0">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentSlide}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="max-w-xs xs:max-w-md sm:max-w-2xl md:max-w-3xl lg:max-w-5xl xl:max-w-6xl 3xl:max-w-7xl 4xl:max-w-[90rem] w-full text-center"
          >
            <motion.div
              variants={textContainerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-4 xs:space-y-5 sm:space-y-7 md:space-y-8 3xl:space-y-10"
            >
              {/* Eyebrow */}
              <motion.div variants={textItemVariants} className="flex justify-center">
                <span className="inline-flex items-center gap-2
                  text-white/60 text-[10px] tracking-[0.22em] uppercase font-semibold">
                  <span className="w-6 h-px bg-white/20" />
                  {slide.eyebrow}
                  <span className="w-6 h-px bg-white/20" />
                </span>
              </motion.div>

              {/* Headline */}
              <motion.h1
                variants={textItemVariants}
                className="font-serif font-bold leading-[0.9] tracking-tighter
                  text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl
                  3xl:text-[8rem] 4xl:text-[10rem] text-white
                  drop-shadow-2xl"
              >
                  {slide.headline}
              </motion.h1>

              {/* Subheadline */}
              <motion.p
                variants={textItemVariants}
                className="text-white/65 font-light leading-relaxed
                  text-sm xs:text-base sm:text-lg md:text-xl lg:text-2xl
                  3xl:text-3xl 4xl:text-4xl
                  max-w-[280px] xs:max-w-sm sm:max-w-xl md:max-w-2xl lg:max-w-3xl mx-auto"
              >
                {slide.subheadline}
              </motion.p>

              {/* CTAs */}
              <motion.div
                variants={textItemVariants}
                className="flex flex-col xs:flex-row gap-3 xs:gap-4 justify-center items-center pt-2 xs:pt-3"
              >
                <PrimaryButton slide={slide} />

                {slide.ctaSecondary && (
                  <Link href={slide.ctaSecondary.href || "/"}>
                    <button
                      className="relative overflow-hidden group
                        inline-flex items-center justify-center
                        w-full xs:w-auto
                        border border-white/10
                        bg-white/5 backdrop-blur-md
                        text-white font-medium tracking-wide
                        text-sm 3xl:text-base
                        px-5 py-2
                        rounded-md
                        transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]"
                      data-testid="button-hero-secondary"
                    >
                      <span className="relative z-10">{slide.ctaSecondary.text}</span>
                    </button>
                  </Link>
                )}
              </motion.div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Prev/Next arrows */}
      {[
        { onClick: prevSlide, side: "left-4 md:left-8", icon: <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />, label: "Previous slide", testId: "button-carousel-prev" },
        { onClick: nextSlide, side: "right-4 md:right-8", icon: <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />, label: "Next slide", testId: "button-carousel-next" },
      ].map(({ onClick, side, icon, label, testId }) => (
        <button
          key={testId}
          onClick={onClick}
          className={`absolute ${side} top-1/2 -translate-y-1/2
            hidden md:flex items-center justify-center
            w-11 h-11 3xl:w-13 3xl:h-13
            rounded-xl
            border border-white/20 hover:border-white/50
            bg-white/10 hover:bg-white/20 backdrop-blur-md
            text-white/80 hover:text-white
            transition-all duration-300 ease-out hover:-translate-y-[2px] active:scale-[0.96] shadow-lg
            group`}
          aria-label={label}
          data-testid={testId}
        >
          {icon}
        </button>
      ))}

      {/* Slide dots */}
      <div className="absolute bottom-8 xs:bottom-10 md:bottom-12 3xl:bottom-16 left-1/2 -translate-x-1/2 flex gap-2 xs:gap-3 items-center">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className="relative"
            aria-label={`Go to slide ${index + 1}`}
            data-testid={`button-carousel-dot-${index}`}
          >
            <motion.div
              animate={{
                width:           index === currentSlide ? 24 : 6,
                backgroundColor: index === currentSlide ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.2)",
              }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="h-1.5 xs:h-2 rounded-full"
            />
          </button>
        ))}
      </div>

      {/* Progress bar */}
      {!isPaused && (
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/5">
          <motion.div
            key={currentSlide}
            className="h-full bg-white/30"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 7, ease: "linear" }}
          />
        </div>
      )}

      {/* Bottom fade into page */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#050310] to-transparent pointer-events-none" />
    </div>
  );
}
