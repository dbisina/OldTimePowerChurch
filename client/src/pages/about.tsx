import { Sun, BookOpen, Flame, Heart, Users, Target } from "lucide-react";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

const logoImage = "/images/OTPC-removebg-preview.png";

const coreBeliefs = [
  {
    title: "The Holy Bible",
    description:
      "We believe the Bible is the inspired, infallible Word of God and our final authority in all matters of faith and practice.",
  },
  {
    title: "Salvation by Grace",
    description:
      "We believe that salvation is by grace through faith in Jesus Christ alone, not by works.",
  },
  {
    title: "The Holy Spirit",
    description:
      "We believe in the baptism and empowerment of the Holy Spirit for every believer.",
  },
  {
    title: "The Second Coming",
    description:
      "We believe in the literal, physical return of Jesus Christ to establish His kingdom.",
  },
];

const teamMembers = [
  {
    name: "Pastor John Bisina",
    role: "Senior Pastor",
    initials: "PJ",
  },
  {
    name: "Oluranti Rosemary Bisina",
    role: "Women Coordinator",
    initials: "ORB",
  },
];

const visionCards = [
  {
    icon: <Target className="h-7 w-7 text-white" />,
    title: "Our Vision",
    body: "To see a generation awakened to the power of revival and transformed by the presence of God.",
  },
  {
    icon: <Heart className="h-7 w-7 text-white" />,
    title: "Our Mission",
    body: "To make disciples through Scripture-centred teaching, Spirit empowerment, and loving community.",
  },
  {
    icon: <Users className="h-7 w-7 text-white" />,
    title: "Our Community",
    body: "A diverse family united by faith, growing together in love and service to one another.",
  },
];

const services = [
  {
    id: "sun",
    name: "Saviour's Exaltation Service",
    day: "Sunday",
    time: "8:00 AM",
    image: "/images/generated_images/service_exaltation.png",
    highlight: true,
  },
  {
    id: "tue",
    name: "Scripture Expository Service",
    day: "Tuesday",
    time: "5:00 PM",
    image: "/images/generated_images/service_expository.png",
    highlight: false,
  },
  {
    id: "fri",
    name: "Spirit Empowerment Service",
    day: "Friday",
    time: "5:00 PM",
    image: "/images/generated_images/service_empowerment.png",
    highlight: false,
  },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

function SectionHeader({
  eyebrow,
  headline,
  goldPart,
  body,
}: {
  eyebrow: string;
  headline: string;
  goldPart?: string;
  body?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="text-center mb-10 xs:mb-12 sm:mb-14"
    >
      <span className="inline-flex items-center gap-2 text-[10px] xs:text-xs font-semibold tracking-[0.22em] uppercase text-primary/70 mb-3 xs:mb-4">
        <span className="w-6 xs:w-8 h-px bg-gradient-to-r from-transparent to-primary/60" />
        {eyebrow}
        <span className="w-6 xs:w-8 h-px bg-gradient-to-l from-transparent to-primary/60" />
      </span>
      <h2 className="font-serif font-bold tracking-tight leading-[0.92] text-3xl xs:text-4xl sm:text-5xl md:text-6xl mb-3 xs:mb-4">
        {goldPart && <span className="text-gold-gradient">{goldPart} </span>}
        <span className="text-foreground">{headline}</span>
      </h2>
      {body && (
        <p className="text-muted-foreground leading-relaxed max-w-xs xs:max-w-sm sm:max-w-lg md:max-w-2xl mx-auto text-sm xs:text-base sm:text-lg">
          {body}
        </p>
      )}
      <div className="flex justify-center mt-5 xs:mt-6">
        <div className="h-px w-32 xs:w-40 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      </div>
    </motion.div>
  );
}

export default function AboutPage() {
  return (
    <main className="min-h-screen pt-14 xs:pt-[60px] md:pt-[68px]">

      <section className="relative overflow-hidden py-12 xs:py-16 sm:py-20 md:py-24">
        {/* Backgrounds */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/20 to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_70%_at_50%_40%,_hsl(38_85%_52%_/_0.10),_transparent)]" />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#c9890e]/8 blur-[120px] pointer-events-none animate-divine-glow-pulse" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.88 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6 xs:mb-8"
          >
            <div className="relative inline-block">
              <div className="absolute -inset-4 rounded-full bg-[#c9890e]/15 blur-xl pointer-events-none" />
              <img
                src={logoImage}
                alt="Old Time Power Church"
                className="relative h-24 w-24 xs:h-28 xs:w-28 sm:h-32 sm:w-32 mx-auto drop-shadow-[0_0_24px_hsl(38_85%_52%_/_0.35)]"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            <span className="inline-flex items-center gap-2 text-[10px] xs:text-xs font-semibold tracking-[0.22em] uppercase text-primary/70 mb-3 xs:mb-4">
              <span className="w-6 xs:w-8 h-px bg-gradient-to-r from-transparent to-primary/60" />
              Old Time Power Church
              <span className="w-6 xs:w-8 h-px bg-gradient-to-l from-transparent to-primary/60" />
            </span>
            <h1 className="font-serif font-bold tracking-tight leading-[0.92] text-4xl xs:text-5xl sm:text-6xl md:text-7xl mb-4 xs:mb-5">
              <span className="text-gold-gradient">About</span>{" "}
              <span className="text-foreground">Our Church</span>
            </h1>
            <p className="text-muted-foreground leading-relaxed max-w-xs xs:max-w-sm sm:max-w-lg md:max-w-2xl mx-auto text-sm xs:text-base sm:text-lg md:text-xl">
              Preparing the Way for the Lord
            </p>
            <div className="flex justify-center mt-5 xs:mt-6">
              <div className="h-px w-32 xs:w-40 bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Vision / Mission / Community ── */}
      <section className="relative overflow-hidden py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/10 to-background" />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[300px] rounded-full bg-[hsl(240_60%_50%_/_0.04)] blur-[80px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8">
          <SectionHeader
            eyebrow="Who We Are"
            goldPart="Our"
            headline="Purpose"
            body="Rooted in Scripture, empowered by the Spirit, united in love."
          />

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4 xs:gap-5 lg:gap-6 max-w-5xl mx-auto"
          >
            {visionCards.map((card, i) => (
              <motion.div
                key={i}
                variants={itemVariants}
                whileHover={{ y: -6, scale: 1.015 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="group relative rounded-2xl xs:rounded-3xl overflow-hidden
                  bg-card/80 backdrop-blur-sm border border-border/60 shadow-md
                  p-6 xs:p-7 text-center"
              >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,_hsl(38_85%_52%_/_0.06),_transparent)] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl xs:rounded-3xl bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,_hsl(var(--primary)_/_0.04),_transparent)]" />

                <div className="relative">
                  <div className="relative inline-flex mb-4 xs:mb-5">
                    <div className="absolute -inset-2 rounded-full bg-[#c9890e]/15 blur-md pointer-events-none" />
                    <div className="relative w-14 h-14 rounded-full bg-[#050505] flex items-center justify-center border border-white/10">
                      {card.icon}
                    </div>
                  </div>
                  <h3 className="font-serif text-xl xs:text-2xl font-semibold mb-2 xs:mb-3">
                    {card.title}
                  </h3>
                  <p className="text-muted-foreground text-sm xs:text-base leading-relaxed">
                    {card.body}
                  </p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Core Beliefs ── */}
      <section className="relative overflow-hidden py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/20 via-background to-muted/10" />
        <div className="absolute top-0 right-1/4 w-[400px] h-[300px] rounded-full bg-[#c9890e]/5 blur-[80px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8">
          <SectionHeader
            eyebrow="Foundation"
            goldPart="Our Core"
            headline="Beliefs"
            body="The foundational truths that guide our faith and practice."
          />

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-1 md:grid-cols-2 gap-4 xs:gap-5 max-w-4xl mx-auto"
          >
            {coreBeliefs.map((belief, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                className="group relative rounded-2xl overflow-hidden
                  bg-card/80 backdrop-blur-sm border border-border/60 shadow-md
                  p-5 xs:p-6"
              >
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,_hsl(var(--primary)_/_0.04),_transparent)]" />

                <div className="relative flex gap-4">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white flex items-center justify-center mt-0.5">
                    <span className="text-black text-xs font-bold font-serif">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-5 h-px bg-gradient-to-r from-primary/50 to-transparent" />
                      <h3 className="font-serif text-base xs:text-lg font-semibold text-foreground">
                        {belief.title}
                      </h3>
                    </div>
                    <p className="text-muted-foreground text-sm xs:text-base leading-relaxed">
                      {belief.description}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Leadership ── */}
      <section className="relative overflow-hidden py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-muted/20 to-background" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8">
          <SectionHeader
            eyebrow="Leadership"
            goldPart="Our"
            headline="Shepherds"
            body="Meet the dedicated team serving our church family."
          />

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="flex flex-wrap justify-center gap-5 xs:gap-6 max-w-3xl mx-auto"
          >
            {teamMembers.map((member, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ y: -6, scale: 1.02 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="group relative rounded-2xl xs:rounded-3xl overflow-hidden
                  bg-card/80 backdrop-blur-sm border border-border/60 shadow-md
                  p-6 xs:p-8 text-center w-full sm:w-[220px] xs:w-[200px]"
              >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,_hsl(38_85%_52%_/_0.06),_transparent)] pointer-events-none" />
                <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl xs:rounded-3xl bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,_hsl(var(--primary)_/_0.05),_transparent)]" />

                <div className="relative">
                  {/* Gradient ring avatar */}
                  <div className="relative inline-block mb-4 xs:mb-5">
                    <div className="absolute -inset-[1px] rounded-full border border-white/10" />
                    <Avatar className="relative w-20 h-20 xs:w-22 xs:h-22 ring-2 ring-background">
                      <AvatarFallback className="bg-gradient-to-br from-[#221672] to-[#583922] text-white text-lg xs:text-xl font-semibold font-serif">
                        {member.initials}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <h3 className="font-serif font-semibold text-base xs:text-lg mb-1 leading-snug">
                    {member.name}
                  </h3>
                  <p className="text-muted-foreground text-xs xs:text-sm">{member.role}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── Service Schedule ── */}
      <section className="relative overflow-hidden py-10 xs:py-12 sm:py-14 md:py-16">
        <div className="absolute inset-0 bg-gradient-to-b from-muted/20 via-background to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_50%,_hsl(38_85%_52%_/_0.07),_transparent)]" />
        <div className="absolute top-0 left-1/4 w-[300px] sm:w-[500px] h-[200px] sm:h-[350px] rounded-full bg-[hsl(240_60%_50%_/_0.04)] blur-[80px] pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-[300px] sm:w-[500px] h-[200px] sm:h-[350px] rounded-full bg-[#c9890e]/5 blur-[80px] pointer-events-none" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border/60 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-3 xs:px-4 sm:px-5 lg:px-8">
          <SectionHeader
            eyebrow="Weekly Gatherings"
            goldPart="Join Our"
            headline="Services"
            body="Experience the power of God through our weekly gatherings focused on worship, teaching, and spiritual renewal."
          />

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            className="grid grid-cols-1 md:grid-cols-3 gap-3 xs:gap-4 sm:gap-5 lg:gap-6 max-w-5xl mx-auto"
          >
            {services.map((service) => (
              <motion.div
                key={service.id}
                variants={itemVariants}
                whileHover={{ y: -6, scale: 1.015 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="relative group rounded-2xl xs:rounded-3xl overflow-hidden cursor-default aspect-[4/5] md:aspect-auto md:h-[400px]"
                data-testid={`card-service-${service.day.toLowerCase()}`}
              >
                <div 
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105"
                  style={{ backgroundImage: `url(${service.image})` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#FDFBF7] via-[#FDFBF7]/80 to-transparent dark:from-[#050505] dark:via-[#050505]/80 dark:to-transparent z-10" />
                <div className="absolute inset-0 ring-1 ring-inset ring-black/5 dark:ring-white/10 rounded-2xl xs:rounded-3xl z-20 pointer-events-none" />

                <div className="relative z-20 h-full flex flex-col justify-end p-5 xs:p-6 sm:p-7">
                  <div className="flex items-start justify-between mb-4">
                    {service.highlight && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-black/5 dark:bg-white/10 border border-black/5 dark:border-white/10 backdrop-blur-md text-foreground text-[10px] font-semibold tracking-wide uppercase">
                        Featured
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1 xs:mb-2 text-foreground/80">
                      <span className="text-sm font-medium tracking-wide uppercase">{service.day}</span>
                      <span className="text-sm font-medium">{service.time}</span>
                    </div>
                    <h3 className="text-lg xs:text-xl font-bold font-serif leading-tight text-foreground group-hover:text-primary transition-colors duration-300">
                      {service.name}
                    </h3>
                  </div>
                </div>

                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl xs:rounded-3xl ${service.highlight ? "bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,_hsl(38_85%_52%_/_0.06),_transparent)]" : "bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,_hsl(var(--primary)_/_0.04),_transparent)]"}`} />
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </main>
  );
}
