/**
 * The site's motion vocabulary. Everything animates opacity and transform only,
 * and <MotionConfig reducedMotion="user"> in App switches movement off for
 * visitors who ask for that.
 */
import { useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useScroll, useTransform, type Variants } from "framer-motion";

export const EASE = [0.2, 0.7, 0.2, 1] as const;

const rise: Variants = {
  hidden: { opacity: 0, y: 28 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
};

const viewport = { once: true, margin: "0px 0px -80px 0px" } as const;

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewport}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({
  children,
  className,
  gap = 0.09,
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={viewport}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: gap } } }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={rise}>
      {children}
    </motion.div>
  );
}

/** Headline that lifts in word by word from behind a mask. */
export function Headline({ text, className, italicFrom }: { text: string; className?: string; italicFrom?: number }) {
  const words = text.split(" ");
  return (
    <motion.h1
      className={className}
      aria-label={text}
      initial="hidden"
      animate="shown"
      variants={{ hidden: {}, shown: { transition: { staggerChildren: 0.09, delayChildren: 0.15 } } }}
    >
      {words.map((word, i) => (
        <span key={i} aria-hidden="true" className="inline-block overflow-hidden align-top pb-[0.08em] mr-[0.22em]">
          <motion.span
            className={`inline-block ${italicFrom !== undefined && i >= italicFrom ? "italic" : ""}`}
            variants={{ hidden: { y: "110%" }, shown: { y: "0%", transition: { duration: 0.95, ease: EASE } } }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </motion.h1>
  );
}

/** Background image that drifts and settles as the page scrolls past it. */
export function ParallaxImage({
  src,
  alt = "",
  position = "center",
  strength = 80,
  eager,
}: {
  src: string;
  alt?: string;
  position?: string;
  strength?: number;
  eager?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-strength, strength]);

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      <motion.img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        className="absolute left-0 w-full object-cover"
        style={{ y, top: -strength, height: `calc(100% + ${strength * 2}px)`, objectPosition: position }}
        initial={{ scale: 1.14 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.8, ease: EASE }}
      />
    </div>
  );
}

/** Image that is unveiled upward the first time it is seen. */
export function Unveil({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <motion.div
      className={`ph ${className ?? ""}`}
      initial={{ opacity: 0, clipPath: "inset(18% 0% 0% 0%)" }}
      whileInView={{ opacity: 1, clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={viewport}
      transition={{ duration: 1.1, ease: EASE }}
    >
      <img src={src} alt={alt} loading="lazy" />
    </motion.div>
  );
}

/** Height-animated disclosure. */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
          style={{ overflow: "hidden" }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Cross-fade between the items of a pager or a tab panel. */
export function Swap({ id, children, className }: { id: string | number; children: ReactNode; className?: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={id}
        className={className}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.32, ease: EASE }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
