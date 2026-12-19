import { Clock, Calendar, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface ServiceCardProps {
  name: string;
  day: string;
  time: string;
  icon: React.ReactNode;
  highlight?: boolean;
}

export function ServiceCard({ name, day, time, icon, highlight }: ServiceCardProps) {
  let imagePath = "";
  if (name.includes("Exaltation")) imagePath = "/images/generated_images/service_exaltation.png";
  else if (name.includes("Expository")) imagePath = "/images/generated_images/service_expository.png";
  else if (name.includes("Empowerment")) imagePath = "/images/generated_images/service_empowerment.png";
  else imagePath = "/images/generated_images/service_exaltation.png"; // Fallback

  return (
    <motion.div
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
      className="relative group rounded-3xl overflow-hidden cursor-default
        p-2
        bg-[#050505]
        border border-white/10
        transition-all duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
      data-testid={`card-service-${day.toLowerCase()}`}
    >
      {/* Inner Bezel (Content Core) */}
      <div className="relative h-full w-full rounded-2xl overflow-hidden bg-[#050505] p-4 xs:p-5 sm:p-6 3xl:p-8 ring-1 ring-white/10">
        
        {/* Background Image with dark tint always */}
        <div className="absolute inset-0 z-0 bg-black/40">
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/60 to-transparent z-10" />
          <img src={imagePath} alt={name} className="w-full h-full object-cover object-top opacity-60 grayscale-[20%] group-hover:scale-105 transition-transform duration-1000 ease-[cubic-bezier(0.32,0.72,0,1)]" />
        </div>

        <div className="relative z-20 flex flex-col h-full gap-12 xs:gap-16">
          {/* Top section: Icon */}
          <div className="flex items-start justify-between">
            <div className="relative flex-shrink-0
              w-10 h-10 xs:w-12 xs:h-12 3xl:w-14 3xl:h-14
              rounded-lg flex items-center justify-center
              bg-white/10 text-white backdrop-blur-sm
              transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 ring-1 ring-white/10"
            >
              {icon}
            </div>

            {highlight && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md
                bg-white/10 border border-white/10 backdrop-blur-md
                text-white text-[10px] tracking-[0.1em] font-semibold uppercase">
                Featured
              </span>
            )}
          </div>

          {/* Bottom section: Content */}
          <div className="space-y-3">
            <h3 className="font-serif font-bold leading-tight tracking-tight
              text-xl xs:text-2xl sm:text-3xl text-white">
              {name}
            </h3>

            <div className="flex flex-col gap-2
              text-sm xs:text-base text-white/70 font-medium tracking-wide">
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 flex-shrink-0 opacity-70" />
                <span>{day}</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4 flex-shrink-0 opacity-70" />
                <span>{time}</span>
              </div>
            </div>

            <div className="pt-4 flex items-center gap-2 text-sm font-medium
              transition-all duration-700 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0
              text-white">
              <span>Join us</span>
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center group-hover:translate-x-1 transition-transform duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]">
                <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
