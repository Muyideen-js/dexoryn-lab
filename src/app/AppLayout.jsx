import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Calculator, House, LogOut, Play, Zap } from "@/components/icons";
import { SoftOutlet } from "../components/PageTransition";
import WalletModal from "../components/WalletModal";
import { LogoMark } from "../components/Logo";
import { LangSwitch, useT } from "../i18n";
import { ThemeToggle } from "../lib/theme";
import { splitMs, useAuth } from "../lib/auth";
import { shortAddr } from "../lib/wallet";
import { EASE, fmt } from "../lib/ui";
import { Avatar, AvatarFallback } from "../components/ui/misc";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const displayName = (user) => user.name || user.email.split("@")[0];

function UserAvatar({ user, className = "" }) {
  return (
    <Avatar className={className}>
      <AvatarFallback className="bg-gradient-to-br from-primary to-violet-500 text-[11px] font-semibold text-white">{displayName(user)[0].toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

function UserMenu() {
  const t = useT();
  const a = t.app;
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button aria-label={displayName(user)} className="rounded-full outline-none ring-offset-2 ring-offset-background transition-shadow focus-visible:ring-2 focus-visible:ring-ring">
          <UserAvatar user={user} className="h-7 w-7" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel><div className="font-medium">{displayName(user)}</div><div className="truncate text-xs font-normal text-muted-foreground">{user.email}</div></DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><Link to="/tools"><Calculator />{a.nav.tools}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/demo"><Play />{a.nav.demo}</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/"><House />{a.back}</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-no focus:text-no [&_svg]:text-no" onSelect={() => logout().then(() => nav("/"))}><LogOut />{a.logout}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Small chip next to the account name: free / trial countdown / paid plan. */
function PlanChip() {
  const t = useT();
  const a = t.app;
  const { ent } = useAuth();
  if (!ent) return null;
  const { h, m } = splitMs(ent.trial.active ? ent.trial.endsAt - Date.now() : 0);
  const paid = !!ent.plan && !ent.trial.active;
  const text = ent.trial.active ? a.chips.trial(h, m) : paid ? t.pricing.plans[ent.plan.id].name : a.chips.free;
  return (
    <Link to="/app/billing" className={cn("hidden h-5 items-center rounded-full border px-2 text-[11px] font-medium transition-colors sm:inline-flex",
      paid ? "border-primary/30 bg-primary/10 text-primary" : ent.trial.active ? "border-yes/30 bg-yes/10 text-yes" : "text-muted-foreground hover:text-foreground")}>
      {text}
    </Link>
  );
}

const Slash = () => (
  <svg width="16" height="24" viewBox="0 0 16 24" aria-hidden="true" className="shrink-0 text-border"><path d="M11 3 5 21" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
);

export default function AppLayout() {
  const t = useT();
  const a = t.app;
  const { user, ent } = useAuth();
  const { pathname } = useLocation();
  const [walletOpen, setWalletOpen] = useState(false);
  const [hover, setHover] = useState(null);
  // other pages can ask for the wallet dialog (e.g. when a bot needs a wallet)
  useEffect(() => { const h = () => setWalletOpen(true); addEventListener("dx:wallet", h); return () => removeEventListener("dx:wallet", h); }, []);

  const tabs = [["/app", a.nav.overview], ["/app/arbitrage", a.nav.arbitrage], ["/app/copy", a.nav.copy], ["/app/billing", a.nav.billing], ["/app/settings", a.nav.settings]];
  const isActive = (to) => (to === "/app" ? pathname === "/app" : pathname.startsWith(to));
  const paid = ent && ent.plan && !ent.trial.active;
  const pmOn = !!(user.pm && user.pm.connected);

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-xl">
        <div className="flex h-14 items-center gap-1 px-4 md:px-6">
          <Link to="/app" aria-label="Dexoryn Labs" className="grid h-8 w-8 place-items-center rounded-md transition-colors hover:bg-accent"><LogoMark size={24} /></Link>
          <Slash />
          <div className="flex min-w-0 items-center gap-2">
            <UserAvatar user={user} className="h-5 w-5" />
            <span className="truncate text-[13px] font-medium">{displayName(user)}</span>
            <PlanChip />
          </div>

          <div className="ml-auto flex items-center gap-1">
            {!paid && <Link to="/app/billing" className="mr-1 hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium text-primary transition-colors hover:bg-primary/10 md:inline-flex"><Zap className="h-3.5 w-3.5" />{a.overview.upgrade}</Link>}
            <Link to="/" className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:inline-flex">{a.back}<ArrowUpRight className="h-3 w-3" /></Link>
            <button onClick={() => setWalletOpen(true)} title={pmOn ? a.wallet.on : a.wallet.off}
              className={cn("mx-1 inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-[12px] transition-colors", pmOn ? "bg-background hover:bg-accent" : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15")}>
              <span className={cn("h-1.5 w-1.5 rounded-full", pmOn ? "bg-yes shadow-[0_0_0_3px_hsl(var(--yes)/0.2)]" : "bg-primary")} />
              {pmOn ? <span className="font-mono">${fmt(user.pm.balance ?? 0)}<span className="ml-2 hidden text-muted-foreground sm:inline">{shortAddr(user.pm.address)}</span></span> : <span className="font-medium">{a.wallet.connect}</span>}
            </button>
            <LangSwitch className="hidden sm:inline-flex" />
            <ThemeToggle />
            <span className="ml-1"><UserMenu /></span>
          </div>
        </div>

        <nav className="no-scrollbar -mb-px flex overflow-x-auto px-2 md:px-4" aria-label="Dashboard" onMouseLeave={() => setHover(null)}>
          {tabs.map(([to, text]) => (
            <NavLink key={to} to={to} end={to === "/app"} onMouseEnter={() => setHover(to)}
              className={cn("relative shrink-0 px-3 pb-3 pt-2 text-[13px] transition-colors duration-200", isActive(to) ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
              {hover === to && <motion.span layoutId="tab-hover" className="absolute inset-x-0 bottom-1.5 top-0.5 rounded-md bg-accent" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className="relative">{text}</span>
              {isActive(to) && <motion.span layoutId="tab-line" className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-foreground" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 pb-16 pt-8 md:px-6">
        <SoftOutlet />
      </main>

      {walletOpen && <WalletModal onClose={() => setWalletOpen(false)} />}
    </div>
  );
}

export const openWalletModal = () => window.dispatchEvent(new Event("dx:wallet"));

export function PageHead({ title, sub, children }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <motion.h1 initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="text-2xl font-semibold tracking-[-0.03em]">{title}</motion.h1>
        {sub && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45, ease: EASE, delay: 0.06 }} className="mt-1 text-[13px] text-muted-foreground">{sub}</motion.p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/** Vercel-style settings block: title, description, body, and an optional footer bar for hints and the action. */
export function Section({ as: As = "section", title, desc, footer, children, className = "", bodyClass = "", ...rest }) {
  return (
    <As className={cn("overflow-hidden rounded-lg border bg-card", className)} {...rest}>
      <div className="p-5">
        {title && <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>}
        {desc && <p className="mt-1 text-[13px] text-muted-foreground">{desc}</p>}
        {children && <div className={cn((title || desc) && "mt-4", bodyClass)}>{children}</div>}
      </div>
      {footer && <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-t bg-muted/40 px-5 py-2.5 text-[13px] text-muted-foreground">{footer}</div>}
    </As>
  );
}

export function Pending() {
  const t = useT();
  return (
    <div className="mb-6 flex gap-3 rounded-lg border border-primary/25 bg-primary/[0.06] px-4 py-3 text-[13px]">
      <Zap className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div><div className="font-medium">{t.app.pending}</div><div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t.app.pendingD}</div></div>
    </div>
  );
}
