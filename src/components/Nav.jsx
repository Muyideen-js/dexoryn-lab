import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowUpRight, Search } from "@/components/icons";
import Logo from "./Logo";
import { LangSwitch, useT } from "../i18n";
import { ThemeToggle } from "../lib/theme";
import { useAuth } from "../lib/auth";
import { isAddress } from "../lib/wallet";
import { EASE, EASE_IN_OUT, Magnetic } from "../lib/ui";
import { pauseScroll } from "../lib/scroll";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

const TOUR_IDS = { "/bots/arbitrage": "arb", "/bots/copy-trading": "copy", "/tools": "tools" };

function WalletSearch({ className = "", onDone, ...rest }) {
  const t = useT();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const ok = isAddress(q);
  return (
    <form {...rest} className={cn("group relative", className)} onSubmit={(e) => { e.preventDefault(); if (ok) { nav(`/tools?tab=wallet&address=${q.trim()}`); setQ(""); onDone?.(); } }}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.v3.nav.search} spellCheck="false"
        className="h-8 w-full rounded-md border bg-muted/50 pl-8 pr-9 text-[13px] transition-all duration-200 placeholder:text-muted-foreground focus:border-foreground/30 focus:bg-background focus:outline-none focus:ring-[3px] focus:ring-foreground/10" />
      <AnimatePresence>{ok && <motion.button type="submit" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute right-1 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded bg-primary text-primary-foreground"><ArrowUpRight className="h-3.5 w-3.5" /></motion.button>}</AnimatePresence>
    </form>
  );
}

function Burger({ open, onClick }) {
  return (
    <button onClick={onClick} aria-label="Menu" className="relative grid h-8 w-8 place-items-center rounded-md border text-foreground lg:hidden">
      <span className="relative block h-3 w-4">
        <motion.span animate={open ? { rotate: 45, y: 5 } : { rotate: 0, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="absolute left-0 top-0 h-[1.5px] w-4 rounded bg-current" />
        <motion.span animate={open ? { rotate: -45, y: -5 } : { rotate: 0, y: 0 }} transition={{ duration: 0.4, ease: EASE }} className="absolute bottom-0 left-0 h-[1.5px] w-4 rounded bg-current" />
      </span>
    </button>
  );
}

export default function Nav() {
  const t = useT();
  const n = t.v3.nav;
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hover, setHover] = useState(null);
  const { scrollY } = useScroll();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => { pauseScroll(open); document.body.style.overflow = open ? "hidden" : ""; }, [open]);
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 320 && y > prev + 2 && !open);
    if (y < prev - 2) setHidden(false);
  });

  const links = [["/", n.home], ["/bots/arbitrage", n.arb], ["/bots/copy-trading", n.copy], ["/demo", n.demo], ["/tools", n.tools], ["/pricing", n.pricing]];
  const active = (to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <>
      <motion.header
        animate={{ y: hidden ? -110 : 0 }}
        transition={{ duration: 0.5, ease: EASE }}
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-3"
      >
        <div className={cn("flex w-full max-w-[1240px] items-center gap-3 rounded-xl border px-3 py-2 transition-all duration-500 ease-soft md:gap-4",
          scrolled || open ? "glass border-border/80 shadow-soft" : "border-transparent bg-transparent")}>
          <Logo className="pl-1.5" />
          <nav className="mx-auto hidden items-center lg:flex" aria-label="Primary" onMouseLeave={() => setHover(null)}>
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"} onMouseEnter={() => setHover(to)} data-tour={TOUR_IDS[to]}
                className={cn("relative rounded-md px-3 py-1.5 text-[13px] transition-colors duration-200", active(to) ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                {hover === to && <motion.span layoutId="nav-hover" className="absolute inset-0 rounded-md bg-accent" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                <span className="relative z-10">{label}</span>
                {active(to) && <motion.span layoutId="nav-dot" className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <WalletSearch className="hidden w-52 xl:block" data-tour="search" />
            <LangSwitch className="hidden sm:inline-flex" />
            <ThemeToggle />
            {user ? (
              <Magnetic><Button asChild size="sm" variant="ink"><Link to="/app">{n.dashboard}<ArrowUpRight /></Link></Button></Magnetic>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex"><Link to="/login">{n.login}</Link></Button>
                <Magnetic><Button asChild size="sm"><Link to="/signup">{n.signup}</Link></Button></Magnetic>
              </>
            )}
            <Burger open={open} onClick={() => setOpen(!open)} />
          </div>
        </div>
      </motion.header>

      {/* Mobile menu: full-screen panel, links rise in one by one */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: "circle(0% at calc(100% - 44px) 36px)" }}
            animate={{ clipPath: "circle(150% at calc(100% - 44px) 36px)", transition: { duration: 0.8, ease: EASE_IN_OUT } }}
            exit={{ clipPath: "circle(0% at calc(100% - 44px) 36px)", transition: { duration: 0.55, ease: EASE_IN_OUT } }}
            className="fixed inset-0 z-40 flex flex-col bg-background px-5 pb-8 pt-24 lg:hidden"
            data-lenis-prevent
          >
            <WalletSearch onDone={() => setOpen(false)} />
            <nav className="mt-8 grid gap-1">
              {links.map(([to, label], i) => (
                <div key={to} className="overflow-hidden">
                  <motion.div initial={{ y: "110%" }} animate={{ y: 0, transition: { delay: 0.25 + i * 0.05, duration: 0.7, ease: EASE } }} exit={{ y: "110%", transition: { duration: 0.25 } }}>
                    <Link to={to} className={cn("flex items-baseline gap-3 py-1.5 font-display text-3xl font-semibold tracking-tight", active(to) ? "text-foreground" : "text-muted-foreground")}>
                      <span className="font-mono text-xs font-normal text-muted-foreground">0{i + 1}</span>{label}
                    </Link>
                  </motion.div>
                </div>
              ))}
            </nav>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.6 } }} className="mt-auto grid gap-3">
              <div className="flex items-center gap-2"><LangSwitch /></div>
              <div className="grid grid-cols-2 gap-2">
                {user
                  ? <Button asChild size="lg" className="col-span-2"><Link to="/app">{n.dashboard}</Link></Button>
                  : <><Button asChild size="lg" variant="outline"><Link to="/login">{n.login}</Link></Button><Button asChild size="lg"><Link to="/signup">{n.signup}</Link></Button></>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
