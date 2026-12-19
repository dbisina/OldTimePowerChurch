import { MapPin, Clock } from "lucide-react";
import { SiFacebook, SiTelegram } from "react-icons/si";
import { motion } from "framer-motion";
import { Link } from "wouter";

const CHURCH_FB = "https://www.facebook.com/OLDTIMEPOWERCHURCH/";
const CHURCH_TELEGRAM = "https://t.me/+OTPC_Group";

const quickLinks = [
  { label: "Home",          href: "/" },
  { label: "Sermons",       href: "/sermons" },
  { label: "About Us",      href: "/about" },
  { label: "Contact",       href: "/contact" },
  { label: "Announcements", href: "/announcements" },
];

const serviceTimes = [
  { day: "Sunday 8:00 AM",   name: "Saviour's Exaltation Service" },
  { day: "Tuesday 5:00 PM",  name: "Scripture Expository Service" },
  { day: "Friday 5:00 PM",   name: "Spirit Empowerment Service" },
];

const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const colVariants = {
  hidden:  { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
};

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-[hsl(240_32%_4%)] text-white border-t border-white/6">
      {/* Ambient gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_20%_120%,_hsl(38_85%_52%_/_0.08),_transparent)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_40%_at_80%_110%,_hsl(240_60%_50%_/_0.06),_transparent)] pointer-events-none" />
      <div className="h-px w-full bg-gradient-to-r from-transparent via-[#c9890e]/40 to-transparent" />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-60px" }}
        className="relative max-w-7xl 3xl:max-w-[1800px] 4xl:max-w-[2200px] mx-auto
                   px-3 xs:px-4 sm:px-5 lg:px-8 3xl:px-12
                   py-10 xs:py-12 sm:py-14 md:py-16 lg:py-20 3xl:py-28 4xl:py-32"
      >
        {/*
          Grid layout:
          fold (280px):  1 col (stacked)
          xs (360px):    1 col
          sm (640px):    2 col (brand + links | times + location)
          lg (1024px):   4 col
        */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4
          gap-8 xs:gap-9 sm:gap-10 lg:gap-12 3xl:gap-16 4xl:gap-20">

          {/* Brand */}
          <motion.div variants={colVariants} className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2.5 xs:gap-3 mb-4 xs:mb-5">
              <div className="relative flex-shrink-0">
                <img
                  src="/images/OTPC-removebg-preview.png"
                  alt="Old Time Power Church"
                  className="h-12 w-12 xs:h-14 xs:w-14 3xl:h-16 3xl:w-16 object-contain drop-shadow-xl"
                />
                <div className="absolute -inset-1.5 rounded-full bg-[#c9890e]/10 blur-md pointer-events-none" />
              </div>
              <div>
                <h3 className="font-serif font-bold leading-none tracking-tight
                  text-lg xs:text-xl 3xl:text-2xl">
                  Old Time Power
                </h3>
                <p className="text-white/50 text-xs xs:text-sm mt-0.5 xs:mt-1">Church</p>
              </div>
            </div>

            <p className="text-white/55 leading-relaxed mb-5 xs:mb-6
              text-xs xs:text-sm 3xl:text-base max-w-xs">
              Preparing the Way for the Lord through revival services, Scripture teaching, and Spirit empowerment.
            </p>

            <div className="flex gap-3 xs:gap-4 flex-wrap">
              <a
                href={CHURCH_FB}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 xs:gap-2 text-xs xs:text-sm text-white/60 hover:text-[#f5c842] transition-colors duration-200"
                data-testid="link-footer-facebook"
              >
                <span className="p-1.5 xs:p-2 rounded-lg bg-white/6 group-hover:bg-[#c9890e]/15 transition-colors duration-200">
                  <SiFacebook className="h-3.5 w-3.5 xs:h-4 xs:w-4" />
                </span>
                Facebook
              </a>
              <a
                href={CHURCH_TELEGRAM}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 xs:gap-2 text-xs xs:text-sm text-white/60 hover:text-[#0088cc] transition-colors duration-200"
                data-testid="link-footer-telegram"
              >
                <span className="p-1.5 xs:p-2 rounded-lg bg-white/6 group-hover:bg-[#0088cc]/15 transition-colors duration-200">
                  <SiTelegram className="h-3.5 w-3.5 xs:h-4 xs:w-4" />
                </span>
                Telegram
              </a>
            </div>
          </motion.div>

          {/* Quick Links */}
          <motion.div variants={colVariants}>
            <h4 className="font-serif font-semibold text-white/90 tracking-tight mb-4 xs:mb-5
              text-sm xs:text-base 3xl:text-lg">
              Quick Links
            </h4>
            <ul className="space-y-2 xs:space-y-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="group flex items-center gap-1.5 xs:gap-2 text-white/55 hover:text-[#f5c842] transition-colors duration-200 text-xs xs:text-sm 3xl:text-base"
                    data-testid={`link-footer-${link.label.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <span className="w-1 h-1 rounded-full bg-[#c9890e]/50 group-hover:bg-[#f5c842] transition-colors duration-200 flex-shrink-0" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Service Times */}
          <motion.div variants={colVariants}>
            <h4 className="font-serif font-semibold text-white/90 tracking-tight mb-4 xs:mb-5
              text-sm xs:text-base 3xl:text-lg">
              Service Times
            </h4>
            <ul className="space-y-3 xs:space-y-4">
              {serviceTimes.map(({ day, name }) => (
                <li key={day} className="flex items-start gap-2.5 xs:gap-3">
                  <span className="mt-0.5 p-1 xs:p-1.5 rounded-lg bg-[#c9890e]/12 flex-shrink-0">
                    <Clock className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-[#f5c842]" />
                  </span>
                  <div>
                    <p className="font-semibold text-xs xs:text-sm 3xl:text-base text-white/90">{day}</p>
                    <p className="text-white/50 text-[10px] xs:text-xs 3xl:text-sm mt-0.5">{name}</p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Location */}
          <motion.div variants={colVariants}>
            <h4 className="font-serif font-semibold text-white/90 tracking-tight mb-4 xs:mb-5
              text-sm xs:text-base 3xl:text-lg">
              Location
            </h4>
            <div className="flex items-start gap-2.5 xs:gap-3">
              <span className="mt-0.5 p-1 xs:p-1.5 rounded-lg bg-[#c9890e]/12 flex-shrink-0">
                <MapPin className="h-3 w-3 xs:h-3.5 xs:w-3.5 text-[#f5c842]" />
              </span>
              <address className="not-italic text-white/55 leading-relaxed text-xs xs:text-sm 3xl:text-base">
                Old Time Power Church<br />
                Warri, Delta State<br />
                Nigeria
              </address>
            </div>
          </motion.div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 xs:mt-12 sm:mt-14 pt-5 xs:pt-6 border-t border-white/8
          flex flex-col xs:flex-row items-center justify-between gap-2 xs:gap-3
          text-white/35 text-[10px] xs:text-xs 3xl:text-sm">
          <p>&copy; {new Date().getFullYear()} Old Time Power Church. All rights reserved.</p>
          <p className="text-white/20">Preparing the Way for the Lord</p>
        </div>
      </motion.div>
    </footer>
  );
}
