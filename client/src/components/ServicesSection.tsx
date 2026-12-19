import { Sun, BookOpen, Flame } from "lucide-react";
import { motion } from "framer-motion";
import { ServiceCard } from "./ServiceCard";

const services = [
  {
    id: "sun",
    name: "Saviour's Exaltation Service",
    day: "Sunday",
    time: "8:00 AM",
    icon: <Sun className="h-5 w-5 xs:h-6 xs:w-6" />,
    highlight: true,
  },
  {
    id: "tue",
    name: "Scripture Expository Service",
    day: "Tuesday",
    time: "5:00 PM",
    icon: <BookOpen className="h-5 w-5 xs:h-6 xs:w-6" />,
    highlight: false,
  },
  {
    id: "fri",
    name: "Spirit Empowerment Service",
    day: "Friday",
    time: "5:00 PM",
    icon: <Flame className="h-5 w-5 xs:h-6 xs:w-6" />,
    highlight: false,
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden:  { opacity: 0, y: 32 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

export function ServicesSection() {
  return (
    <section id="services" className="relative overflow-hidden
      py-10 xs:py-12 sm:py-14 md:py-16">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/30 to-background" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_50%,_hsl(38_85%_52%_/_0.07),_transparent)]" />
      <div className="absolute top-0 left-1/4 w-[300px] sm:w-[500px] h-[200px] sm:h-[350px] rounded-full bg-[hsl(240_60%_50%_/_0.04)] blur-[80px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[300px] sm:w-[500px] h-[200px] sm:h-[350px] rounded-full bg-[#c9890e]/5 blur-[80px] pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

      <div className="relative max-w-7xl 3xl:max-w-[1800px] 4xl:max-w-[2200px] mx-auto
                      px-3 xs:px-4 sm:px-5 lg:px-8 3xl:px-12">

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-8 xs:mb-10 sm:mb-12 lg:mb-14 3xl:mb-20"
        >
          <span className="inline-flex items-center gap-2
            text-[10px] xs:text-xs 3xl:text-sm font-semibold tracking-[0.22em] uppercase text-primary/70 mb-3 xs:mb-4">
            <span className="w-6 xs:w-8 h-px bg-gradient-to-r from-transparent to-primary/60" />
            Weekly Gatherings
            <span className="w-6 xs:w-8 h-px bg-gradient-to-l from-transparent to-primary/60" />
          </span>
          <h2 className="font-serif font-bold tracking-tight leading-[0.92]
            text-3xl xs:text-4xl sm:text-5xl md:text-6xl 3xl:text-7xl 4xl:text-8xl
            mb-3 xs:mb-4 sm:mb-5">
            <span className="text-gold-gradient">Join Our</span>{" "}
            <span className="text-foreground">Services</span>
          </h2>
          <p className="text-muted-foreground leading-relaxed max-w-xs xs:max-w-sm sm:max-w-lg md:max-w-2xl 3xl:max-w-3xl mx-auto
            text-sm xs:text-base sm:text-lg 3xl:text-xl">
            Experience the power of God through our weekly gatherings focused on worship, teaching, and spiritual renewal.
          </p>
          <div className="flex justify-center mt-5 xs:mt-6 sm:mt-7">
            <div className="h-px w-32 xs:w-40 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
          </div>
        </motion.div>

        {/* Cards grid
            fold (280px): 1 col
            sm (640px):   still 1 col (cards are wide enough)
            md (768px):   3 cols
            lg+:          3 cols with more gap
        */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          className="grid grid-cols-1 md:grid-cols-3
            gap-3 xs:gap-4 sm:gap-5 lg:gap-6 3xl:gap-8"
        >
          {services.map((service) => (
            <motion.div key={service.id} variants={itemVariants}>
              <ServiceCard
                name={service.name}
                day={service.day}
                time={service.time}
                icon={service.icon}
                highlight={service.highlight}
              />
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
