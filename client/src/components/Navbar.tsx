import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ThemeToggle } from "./ThemeToggle";

const navItems = [
  { label: "Home",          href: "/" },
  { label: "Sermons",       href: "/sermons" },
  { label: "About Us",      href: "/about" },
  { label: "Contact",       href: "/contact" },
  { label: "Announcements", href: "/announcements" },
];

interface NavbarProps {
  onConnectClick: () => void;
}

export function Navbar({ onConnectClick }: NavbarProps) {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`fixed z-50 w-full flex justify-center transition-all duration-500 ease-out ${
        scrolled ? "top-4 px-4 pointer-events-none" : "top-0 px-0 pointer-events-auto"
      }`}
    >
      <nav 
        className={`pointer-events-auto flex items-center justify-between transition-all duration-500 ease-out
          ${scrolled 
            ? "w-full max-w-6xl h-16 rounded-2xl backdrop-blur-xl bg-background/80 border border-border shadow-lg shadow-black/5 px-4 md:px-6" 
            : "w-full max-w-7xl h-20 bg-transparent border-transparent px-4 md:px-8"
          }
        `}
      >

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 xs:gap-3 group min-w-0 flex-shrink-0" data-testid="link-home-logo">
          <motion.div
            animate={{ scale: scrolled ? 0.88 : 1 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex-shrink-0"
          >
            <img
              src="/images/OTPC-removebg-preview.png"
              alt="Old Time Power Church"
              className="h-8 w-8 xs:h-9 xs:w-9 md:h-11 md:w-11 3xl:h-14 3xl:w-14 object-contain drop-shadow-md"
            />
            {scrolled && (
              <span className="absolute -inset-1 rounded-full bg-primary/10 blur-sm pointer-events-none" />
            )}
          </motion.div>

          {/* Hide text completely on fold (<360px), show abbreviated on xs, full on sm+ */}
          <motion.span className={`font-serif font-bold leading-none tracking-tight transition-all duration-400
            hidden xs:block
            text-sm xs:text-base sm:text-lg 3xl:text-2xl
            ${scrolled ? "text-gold-gradient" : "text-foreground"}`}
          >
            <span className="sm:hidden xs:inline">Old Time</span>
            <span className="hidden sm:inline">Old Time Power</span>
          </motion.span>
        </Link>

        {/* Desktop nav - hidden below lg on fold/phones, show at md */}
        <div className="hidden md:flex items-center gap-0 lg:gap-0.5 3xl:gap-1">
          {navItems.map((item) => {
            const active = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`relative px-3 lg:px-4 3xl:px-5 py-2 rounded-lg
                    text-xs lg:text-sm 3xl:text-base font-medium transition-all duration-200 cursor-pointer
                    ${active
                      ? "text-primary"
                      : "text-foreground/70 hover:text-foreground hover:bg-foreground/5"
                    }`}
                  data-testid={`link-nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
                >
                  {item.label}
                  {active && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-1 left-1/2 -translate-x-1/2 h-0.5 w-4 rounded-full bg-primary shadow-gold-xs"
                      transition={{ type: "spring", stiffness: 350, damping: 30 }}
                    />
                  )}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Right controls */}
        <div className="flex items-center gap-1.5 xs:gap-2 flex-shrink-0">
          <ThemeToggle />

          {/* Connect button - hidden on fold (<360px), icon only on xs, full on sm+ */}
          <button
            onClick={onConnectClick}
            className="hidden xs:inline-flex items-center justify-center relative overflow-hidden
              bg-primary text-primary-foreground
              text-xs sm:text-sm 3xl:text-base font-medium tracking-wide
              px-4 py-1.5 rounded-lg
              shadow-gold-sm hover:shadow-gold-md hover:-translate-y-[1px]
              transition-all duration-300 ease-out active:scale-[0.97]"
            data-testid="button-connect"
          >
            <span className="relative z-10">Connect</span>
            <span className="absolute inset-0 rounded-lg bg-white/0 hover:bg-white/10 transition-colors duration-300 pointer-events-none" />
          </button>

          {/* Hamburger - show on all except md+ */}
          <button
            className="md:hidden p-1.5 xs:p-2 rounded-lg hover:bg-foreground/8 transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="button-mobile-menu"
            aria-label="Toggle menu"
          >
            <AnimatePresence mode="wait">
              {mobileMenuOpen ? (
                <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <X className="h-4 w-4 xs:h-5 xs:w-5" />
                </motion.div>
              ) : (
                <motion.div key="menu" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  <Menu className="h-4 w-4 xs:h-5 xs:w-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>
      </nav>

      {/* Mobile dropdown menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className={`md:hidden absolute left-4 right-4 rounded-2xl backdrop-blur-xl bg-background/95 border border-border shadow-2xl overflow-hidden ${scrolled ? 'top-24' : 'top-20'}`}
          >
            <div className="flex flex-col p-4 gap-1">
              {navItems.map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.3 }}
                >
                  <Link href={item.href}>
                    <div
                      className={`px-3 xs:px-4 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                        location === item.href
                          ? "bg-primary/12 text-primary"
                          : "text-foreground/80 hover:bg-foreground/5 hover:text-foreground"
                      }`}
                      onClick={() => setMobileMenuOpen(false)}
                      data-testid={`link-mobile-nav-${item.label.toLowerCase().replace(/\s/g, "-")}`}
                    >
                      {item.label}
                    </div>
                  </Link>
                </motion.div>
              ))}

              {/* Connect in mobile menu - always show full label here */}
              <motion.div
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: navItems.length * 0.05, duration: 0.3 }}
                className="pt-2"
              >
                <button
                  onClick={() => { setMobileMenuOpen(false); onConnectClick(); }}
                  className="w-full bg-primary text-primary-foreground text-sm font-medium px-5 py-3 rounded-lg shadow-gold-sm active:scale-[0.98] transition-all"
                  data-testid="button-mobile-connect"
                >
                  Connect
                </button>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
