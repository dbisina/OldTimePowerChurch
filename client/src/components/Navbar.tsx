import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/site";
import { useTheme } from "@/components/ThemeProvider";
import { EASE } from "@/components/motion";
import { CHURCH } from "@/lib/church";

export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Sermons", href: "/sermons" },
  { label: "Scripture", href: "/scripture" },
  { label: "About", href: "/about" },
  { label: "Announcements", href: "/announcements" },
  { label: "Contact", href: "/contact" },
];

export function Navbar({ onConnectClick }: { onConnectClick: () => void }) {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const overHero = location === "/";

  useEffect(() => setMenuOpen(false), [location]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const isActive = (href: string) => (href === "/" ? location === "/" : location.startsWith(href));

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className={`px-page flex items-center justify-between gap-6 py-[26px] z-30 ${
          overHero ? "absolute inset-x-0 top-0 text-[#F3EBE2]" : "relative"
        }`}
      >
        <div className="flex items-center gap-11">
          <Link href="/" aria-label="Old Time Power Church, home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hide-sm flex items-baseline gap-[26px] text-[13px]">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={`relative py-1 ${
                  isActive(link.href) ? "serif italic text-[15px]" : "lnk opacity-[0.82] hover:opacity-100"
                }`}
              >
                {link.label}
                {isActive(link.href) && (
                  <motion.span
                    layoutId="nav-mark"
                    className="absolute -bottom-0.5 left-0 right-0 h-px bg-[var(--o-ember)]"
                  />
                )}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch between light and dark mode"
            className={`hide-sm flex items-center gap-1.5 border-0 text-[11px] tracking-[0.02em] px-2 py-1 min-h-[26px] whitespace-nowrap ${
              overHero ? "bg-[#F3EBE2] text-[#0C0A09]" : "bg-[var(--o-inv)] text-[var(--o-inv-ink)]"
            }`}
          >
            {theme === "dark" ? "light mode" : "dark mode"}
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[var(--o-ember)]" />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className={`chip show-sm !text-[15px] ${overHero ? "chip-light" : ""}`}
          >
            (menu)
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(0% 0% 100% 0%)" }}
            transition={{ duration: 0.5, ease: EASE }}
            className="fixed inset-0 z-50 flex flex-col gap-8 overflow-y-auto bg-[var(--o-bg)] text-[var(--o-ink)] px-5 pt-[26px] pb-10"
          >
            <div className="flex items-center justify-between">
              <Logo />
              <button type="button" className="chip !text-[15px]" onClick={() => setMenuOpen(false)}>
                (close)
              </button>
            </div>
            <motion.nav
              aria-label="Mobile"
              className="flex flex-col"
              initial="hidden"
              animate="shown"
              variants={{ shown: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } }}
            >
              {NAV_LINKS.map((link) => (
                <motion.div
                  key={link.href}
                  variants={{ hidden: { opacity: 0, x: -24 }, shown: { opacity: 1, x: 0 } }}
                  className="border-b border-[var(--o-line)]"
                >
                  <Link
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className={`serif block text-[38px] leading-[1.15] py-2 ${
                      isActive(link.href) ? "italic text-[var(--o-ember-ink)]" : ""
                    }`}
                  >
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </motion.nav>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="pill"
                onClick={() => {
                  setMenuOpen(false);
                  onConnectClick();
                }}
              >
                Join us
              </button>
              <button type="button" className="pill" onClick={toggleTheme}>
                Switch to {theme === "dark" ? "light" : "dark"} mode
              </button>
            </div>
            <p className="m-0 text-[13px] leading-relaxed text-[var(--o-mute)]">
              Sundays 8:00 AM · Tuesdays &amp; Fridays 5:00 PM
              <br />
              {CHURCH.city}, {CHURCH.country}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
