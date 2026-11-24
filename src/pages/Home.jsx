import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, Compass, Copy, Play, Search, Sparkles, Zap } from "@/components/icons";
import Tour, { startTour } from "../components/Tour";
import { useI18n } from "../i18n";
import Icon from "../components/Icon";
import Console from "../components/Console";
import WalletAvatar from "../components/WalletAvatar";
import { CtaBand, Faq, Frame, Head, PlanCards } from "../components/Blocks";
import { CountUp, EASE, Magnetic, Marquee, Reveal, ScrollWords, SplitHeading, Stagger, rise, spot } from "../lib/ui";
import { cents, usePm, usd } from "../lib/pm";
import { isAddress, shortAddr } from "../lib/wallet";
import { useAuth } from "../lib/auth";
import { PLANS } from "../../shared/plans.js";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/misc";
import { cn } from "@/lib/utils";

function useMedia(q) {
  const [m, setM] = useState(() => typeof window !== "undefined" && matchMedia(q).matches);
  useEffect(() => { const mq = matchMedia(q); const h = () => setM(mq.matches); mq.addEventListener("change", h); return () => mq.removeEventListener("change", h); }, [q]);
  return m;
}


// ── Hero: brand, one line, wallet search ────────────────────
function Hero() {
  const { t } = useI18n();
  const { user } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const lb = usePm("/pm/leaderboard?period=week&limit=3", { every: 300_000 });
  const go = (w) => nav(`/tools?tab=wallet&address=${w}`);
  const submit = (e) => { e.preventDefault(); if (isAddress(q)) go(q.trim()); };

  return (
    <section id="overview" className="relative isolate overflow-hidden pb-14 pt-32 text-center">
      <div className="pointer-events-none absolute left-1/2 top-[-140px] -z-10 h-[460px] w-[760px] max-w-[130vw] -translate-x-1/2 rounded-[100%] bg-[radial-gradient(closest-side,hsl(18_95%_55%/0.22),hsl(150_60%_40%/0.06)_60%,transparent)]" />
      <div className="container">
        <motion.h1 data-tour="title" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}
          className="mx-auto w-fit text-[clamp(2.4rem,5vw,3.5rem)] font-bold leading-tight tracking-[-0.04em]">
          <span className="bg-gradient-to-r from-[hsl(14_95%_62%)] to-[hsl(34_95%_72%)] bg-clip-text text-transparent">Dexoryn Labs</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.1 }} className="mx-auto mt-3 max-w-md text-balance text-[15px] leading-relaxed text-muted-foreground">
          {t.explore.sub}
        </motion.p>

        <motion.form onSubmit={submit} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.15 }} className="relative mx-auto mt-8 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.explore.search} spellCheck="false"
            className="h-12 w-full rounded-lg border bg-card pl-11 pr-28 text-sm placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-[3px] focus:ring-primary/15" />
          <Button type="submit" size="sm" disabled={!isAddress(q)} className="absolute right-2 top-1/2 -translate-y-1/2">{t.explore.go}</Button>
        </motion.form>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{t.explore.examples}:</span>
          {(lb.data || []).map((r) => (
            <button key={r.wallet} onClick={() => go(r.wallet)} className="font-mono text-foreground/80 transition-colors hover:text-primary">{r.name ? r.name.slice(0, 16) : shortAddr(r.wallet)}</button>
          ))}
        </div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.3 }} className="mt-8 flex flex-wrap items-center justify-center gap-2">
          <Button asChild><Link to={user ? "/app" : "/signup"}>{t.v3.hero.cta}<ArrowRight /></Link></Button>
          <Button data-tour="demo" asChild variant="secondary" className="hover:bg-secondary hover:brightness-125"><Link to="/demo"><Play fill="currentColor" />{t.v3.hero.demo}</Link></Button>
          <button onClick={startTour} className="ml-1 inline-flex items-center gap-1.5 px-2 text-xs text-muted-foreground transition-colors hover:text-foreground"><Compass className="h-3.5 w-3.5" />{t.tour.replay}</button>
        </motion.div>
        <motion.ul initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.4 }} className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
          {t.home.hero.facts.map((f) => <li key={f} className="flex items-center gap-1.5"><Check className="h-3 w-3 text-yes" />{f}</li>)}
        </motion.ul>
      </div>
      <Tour />
    </section>
  );
}

/** Live markets on the left, this week's top traders on the right. */
function LiveBoard() {
  const { t } = useI18n();
  const { user } = useAuth();
  const o = t.v3.opps;
  const s = t.v3.traders;
  const mk = usePm("/pm/markets?limit=12&minLiquidity=5000", { every: 30_000 });
  const lb = usePm("/pm/leaderboard?period=week&limit=8", { every: 120_000 });
  const href = (w) => (user ? `/app/copy?wallet=${w}` : `/signup?next=${encodeURIComponent(`/app/copy?wallet=${w}`)}`);
  const Title = ({ icon, children, to, more }) => (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Icon name={icon} size={15} className="text-primary" />{children}<span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" /></h2>
      <Link to={to} className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">{more}<ArrowUpRight className="h-3 w-3" /></Link>
    </div>
  );
  return (
    <section className="container grid gap-8 pb-16 lg:grid-cols-[1.35fr_1fr]">
      <div>
        <Title icon="flame" to="/tools?tab=scanner" more={o.all}>{o.title}</Title>
        <div className="grid gap-3 sm:grid-cols-2">
          {(mk.data || []).slice(0, 6).map((m) => <MarketCard key={m.id} m={m} />)}
          {!mk.data && Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[150px] rounded-lg" />)}
        </div>
      </div>
      <div>
        <Title icon="trophy" to="/tools?tab=leaderboard" more={o.all}>{s.title}</Title>
        <div className="overflow-hidden rounded-lg border bg-card">
          {(lb.data || []).map((r) => (
            <div key={r.wallet} className="flex items-center gap-3 border-b px-4 py-2.5 last:border-0">
              <span className={cn("w-4 font-mono text-xs", r.rank <= 3 ? "text-primary" : "text-muted-foreground")}>{r.rank}</span>
              <WalletAvatar wallet={r.wallet} size={26} />
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{r.name || shortAddr(r.wallet)}</span>
              <span className="font-mono text-xs text-yes">{usd(r.pnl)}</span>
              <Button asChild size="xs" variant="outline"><Link to={href(r.wallet)}><Copy />{s.copy}</Link></Button>
            </div>
          ))}
          {!lb.data && <div className="grid gap-2 p-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-9 rounded-md" />)}</div>}
        </div>
      </div>
    </section>
  );
}

/** The two bots, as two small cards with price and one button. */
function BotCards() {
  const { t } = useI18n();
  const { user } = useAuth();
  const p = t.home.products;
  const b = t.v3.bots;
  const bots = [["arb", "swap", p.arb, "/bots/arbitrage", "/app/arbitrage"], ["copy", "copy", p.copy, "/bots/copy-trading", "/app/copy"]];
  return (
    <section id="bots" className="container scroll-mt-24 pb-20">
      <div className="mb-3 flex items-end justify-between">
        <h2 className="text-[15px] font-semibold">{b.title}</h2>
        <span className="text-xs text-muted-foreground">{b.sub}</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {bots.map(([k, icon, d, page, app]) => (
          <div key={k} className="flex flex-col rounded-lg border bg-card p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-md bg-primary/10 text-primary"><Icon name={icon} size={17} /></span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[15px] font-semibold">{d.name}{k === "copy" && <Badge variant="yes">{b.free}</Badge>}</div>
                <div className="truncate text-xs text-muted-foreground">{d.tagline}</div>
              </div>
              <span className="text-lg font-semibold tabular">${PLANS[k].price}<span className="text-xs font-normal text-muted-foreground">{b.perMonth}</span></span>
            </div>
            <div className="mt-4 flex gap-2">
              <Button asChild size="sm" className="flex-1"><Link to={user ? app : "/signup"}>{b.trial}</Link></Button>
              <Button asChild size="sm" variant="secondary"><Link to={page}>{b.more}</Link></Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** The live desk tilts up from the floor as it scrolls into view. */
function Showcase() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.25"] });
  const sp = useSpring(scrollYProgress, { stiffness: 90, damping: 22, mass: 0.4 });
  const rotateX = useTransform(sp, [0, 1], [32, 0]);
  const scale = useTransform(sp, [0, 1], [0.82, 1]);
  const y = useTransform(sp, [0, 1], [120, 0]);
  const glow = useTransform(sp, [0, 1], [0, 1]);
  return (
    <section ref={ref} className="container relative -mt-10 pb-10" style={{ perspective: 1600 }}>
      <motion.div style={{ opacity: glow }} className="pointer-events-none absolute inset-x-[10%] top-[10%] -z-10 h-2/3 rounded-full bg-gradient-to-r from-primary/30 via-violet-500/30 to-cyan-400/30 blur-[90px]" />
      <motion.div style={{ rotateX, scale, y }} className="origin-bottom will-change-transform">
        <Frame path="app.dexorynlabs.com/arbitrage" tag="PAPER">
          <Console bot="arb" controls />
        </Frame>
      </motion.div>
    </section>
  );
}

// ── Live data strip ─────────────────────────────────────────
function LiveStrip() {
  const { t } = useI18n();
  const { data } = usePm("/pm/summary", { every: 30_000 });
  const L = t.ed.marquee;
  const items = [
    [L[0], data ? String(data.markets) : null],
    [L[1], data?.widest ? `${data.widest.pairEdge.toFixed(2)}%` : null],
    [L[2], data?.whale ? `${usd(data.whale.usdc)} · ${data.whale.name || shortAddr(data.whale.wallet)}` : null],
    [L[3], data?.leader ? `${usd(data.leader.pnl)} · ${data.leader.name || shortAddr(data.leader.wallet)}` : null],
  ];
  return (
    <section className="relative border-y bg-card/50 py-6 backdrop-blur">
      <Marquee duration={45}>
        {items.concat(items).map(([l, v], i) => (
          <div key={i} className="flex items-center gap-4 px-8">
            <span className="h-2 w-2 animate-pulsedot rounded-full bg-yes" />
            <span className="whitespace-nowrap text-sm text-muted-foreground">{l}</span>
            {v ? <span className="whitespace-nowrap font-display text-2xl font-semibold tracking-tight">{v}</span> : <Skeleton className="h-7 w-24" />}
            <Sparkles className="ml-4 h-4 w-4 text-primary/50" />
          </div>
        ))}
      </Marquee>
    </section>
  );
}

function Statement() {
  const { t } = useI18n();
  return (
    <section className="container py-28 md:py-40">
      <Reveal blur={false} className="eyebrow mb-8 justify-center text-center"><span className="h-1.5 w-1.5 rounded-full bg-primary" />Dexoryn Labs</Reveal>
      <ScrollWords text={t.home.hero.sub} className="mx-auto max-w-5xl text-balance text-center font-display text-[clamp(1.35rem,2.4vw,2rem)] font-medium leading-[1.2] tracking-[-0.03em]" />
    </section>
  );
}

// ── Products: sticky stacked cards ──────────────────────────
function Bar({ label, value, pct, tone, delay }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  return (
    <div ref={ref} className="grid gap-1.5">
      <div className="flex justify-between text-xs"><span className="text-muted-foreground">{label}</span><span className="font-mono font-medium">{value}</span></div>
      <div className="h-3 overflow-hidden rounded-full bg-muted">
        <motion.div initial={{ width: 0 }} animate={inView ? { width: `${pct}%` } : {}} transition={{ duration: 1.2, ease: EASE, delay }} className={cn("h-full rounded-full", tone)} />
      </div>
    </div>
  );
}

function ArbViz({ v }) {
  return (
    <div className="grid gap-4 rounded-3xl border bg-card p-6 shadow-soft">
      <Bar label={v.yes} value="$0.47" pct={47} tone="bg-yes" delay={0.1} />
      <Bar label={v.no} value="$0.50" pct={50} tone="bg-no" delay={0.25} />
      <div className="my-1 border-t border-dashed" />
      <Bar label={v.cost} value="$0.97" pct={97} tone="bg-gradient-to-r from-primary to-violet-500" delay={0.45} />
      <Bar label={v.payout} value="$1.00" pct={100} tone="bg-ink" delay={0.6} />
      <motion.div initial={{ scale: 0.6, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: "spring", stiffness: 260, damping: 16, delay: 1.3 }}
        className="mt-1 flex items-center justify-between rounded-2xl bg-yes/10 px-4 py-3 text-yes">
        <span className="text-sm font-medium">{v.profit}</span><span className="font-display text-2xl font-semibold">+$0.03</span>
      </motion.div>
    </div>
  );
}

function CopyViz({ v }) {
  return (
    <div className="relative grid gap-6 py-2">
      <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur">
        <WalletAvatar wallet="0x2ecb3a1fecb8" size={44} className="ring-white/10" />
        <div className="min-w-0 flex-1"><div className="text-xs opacity-60">{v.leader}</div><div className="font-mono text-sm">0x2ecb…ecb8</div></div>
        <Badge variant="yes">{v.bought}</Badge>
      </div>
      <div className="relative mx-auto h-16 w-px bg-gradient-to-b from-white/30 to-white/5">
        <motion.span animate={{ y: [0, 56], opacity: [0, 1, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} className="absolute -left-1.5 top-0 h-3 w-3 rounded-full bg-primary shadow-glow" />
      </div>
      <div className="flex items-center gap-3 rounded-3xl bg-primary p-4 text-primary-foreground shadow-glow">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15"><Zap className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1"><div className="text-xs opacity-75">{v.you}</div><div className="font-medium">{v.copied}</div></div>
        <Check className="h-5 w-5" />
      </div>
    </div>
  );
}

function ToolsViz({ items }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {items.map(([icon, name, , tab], i) => (
        <motion.div key={tab} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, ease: EASE, delay: i * 0.06 }}>
          <Link to={`/tools?tab=${tab}`} className="group flex h-full items-center gap-3 rounded-2xl border bg-card p-3.5 shadow-soft transition-all duration-500 ease-soft hover:-translate-y-1 hover:border-primary/30 hover:shadow-lift">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-transform duration-500 group-hover:rotate-[-10deg] group-hover:scale-110"><Icon name={icon} size={16} /></span>
            <span className="text-[13px] font-medium leading-tight">{name}</span>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

function StackCard({ i, n, progress, className, children }) {
  const target = 1 - (n - 1 - i) * 0.05;
  const scale = useTransform(progress, [i / n, 1], [1, target]);
  const dim = useTransform(progress, [i / n, 1], [0, (n - 1 - i) * 0.12]);
  return (
    <div className="sticky top-24 flex h-auto items-start pb-6 md:h-[78vh] md:min-h-[560px]" style={{ top: `calc(6rem + ${i * 26}px)` }}>
      <motion.div style={{ scale }} className={cn("relative w-full origin-top overflow-hidden rounded-2xl border shadow-lift", className)}>
        {children}
        <motion.div style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-black" />
      </motion.div>
    </div>
  );
}

function Products() {
  const { t } = useI18n();
  const { user } = useAuth();
  const p = t.home.products;
  const tl = t.home.tools;
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const cards = [
    { k: "arb", d: p.arb, to: "/bots/arbitrage", app: "/app/arbitrage", cls: "bg-card", viz: <ArbViz v={p.arb.viz} /> },
    { k: "copy", d: p.copy, to: "/bots/copy-trading", app: "/app/copy", cls: "border-white/[0.08] bg-panel text-panel-foreground", viz: <CopyViz v={p.copy.viz} />, dark: true },
    { k: "tools", d: { name: tl.title, tagline: tl.sub, points: tl.items.slice(0, 3).map((x) => x[2]) }, to: "/tools", cls: "bg-gradient-to-br from-primary/[0.07] via-card to-violet-500/[0.08] bg-card", viz: <ToolsViz items={tl.items} />, free: true },
  ];

  return (
    <section id="bots" className="container scroll-mt-28 py-16">
      <Head eyebrow={p.label} title={t.ed.products} sub={p.sub} size="lg" />
      <div ref={ref} className="relative">
        {cards.map((c, i) => (
          <StackCard key={c.k} i={i} n={cards.length} progress={scrollYProgress} className={c.cls}>
            <div className="grid h-full gap-10 p-7 md:grid-cols-2 md:items-center md:p-12">
              <div>
                <div className="flex items-center gap-3">
                  <span className={cn("grid h-12 w-12 place-items-center rounded-2xl", c.dark ? "bg-white/10" : "bg-primary/10 text-primary")}><Icon name={c.k === "arb" ? "swap" : c.k === "copy" ? "copy" : "grid"} size={20} /></span>
                  <span className="font-mono text-xs opacity-60">0{i + 1} / 0{cards.length}</span>
                  {c.k === "copy" && <Badge variant="yes">{p.freeBadge}</Badge>}
                  {c.free && <Badge variant="yes">{tl.free}</Badge>}
                </div>
                <h3 className="mt-6 font-display text-[clamp(1.5rem,2.6vw,2.25rem)] font-semibold leading-[1.02] tracking-[-0.04em]">{c.d.name}</h3>
                <p className={cn("mt-3 max-w-md text-[15px] leading-relaxed", c.dark ? "text-panel-foreground/65" : "text-muted-foreground")}>{c.d.tagline}</p>
                <ul className="mt-6 grid gap-3">
                  {c.d.points.map((x) => (
                    <li key={x} className={cn("flex gap-3 text-sm", c.dark ? "text-panel-foreground/80" : "text-muted-foreground")}>
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-yes/15 text-yes"><Check className="h-3 w-3" /></span>{x}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  {c.app ? (
                    <Button asChild variant={c.dark ? "default" : "ink"}><Link to={user ? c.app : "/signup"}>{p.trial}<ArrowRight className="group-hover/btn:translate-x-0.5" /></Link></Button>
                  ) : (
                    <Button asChild variant="ink"><Link to={c.to}>{tl.cta}<ArrowRight className="group-hover/btn:translate-x-0.5" /></Link></Button>
                  )}
                  {c.app && <Button asChild variant="ghost" className={c.dark ? "text-panel-foreground/70 hover:bg-white/10 hover:text-panel-foreground dark:hover:bg-black/10" : ""}><Link to={c.to}>{p.more}</Link></Button>}
                  {c.app && <span className="ml-auto font-display text-3xl font-semibold tracking-tight">${PLANS[c.k].price}<span className="text-sm font-normal opacity-60">{p.perMonth}</span></span>}
                </div>
              </div>
              <div>{c.viz}</div>
            </div>
          </StackCard>
        ))}
      </div>
    </section>
  );
}

// ── Live opportunities ──────────────────────────────────────
function Ring({ value }) {
  const r = 17, c = 2 * Math.PI * r;
  const tone = value >= 50 ? "hsl(var(--yes))" : "hsl(var(--no))";
  return (
    <div className="relative grid h-12 w-12 shrink-0 place-items-center">
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="3.5" />
        <motion.circle cx="20" cy="20" r={r} fill="none" stroke={tone} strokeWidth="3.5" strokeLinecap="round" strokeDasharray={c}
          initial={{ strokeDashoffset: c }} whileInView={{ strokeDashoffset: c * (1 - value / 100) }} viewport={{ once: true }} transition={{ duration: 1.4, ease: EASE }} />
      </svg>
      <span className="font-mono text-[11px] font-semibold">{value}%</span>
    </div>
  );
}

export const MarketCard = forwardRef(function MarketCard({ m }, ref) {
  const { t } = useI18n();
  const o = t.v3.opps;
  const chance = Math.round(((m.bid + m.ask) / 2) * 100);
  return (
    <motion.a ref={ref} layout variants={rise} initial="hidden" animate="show" exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
      href={m.url} target="_blank" rel="noreferrer" onMouseMove={spot}
      whileHover={{ y: -6 }} transition={{ type: "spring", stiffness: 320, damping: 26 }}
      className="spotlight group flex flex-col rounded-3xl border bg-card p-4 shadow-soft transition-shadow duration-500 hover:shadow-lift">
      <div className="flex items-start gap-3">
        {m.icon ? <img src={m.icon} alt="" loading="lazy" className="h-11 w-11 shrink-0 rounded-xl bg-muted object-cover" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : <span className="h-11 w-11 shrink-0 rounded-xl bg-muted" />}
        <div className="line-clamp-2 min-w-0 flex-1 text-[14px] font-medium leading-snug">{m.question}</div>
        <Ring value={chance} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <span className="flex h-10 items-center justify-between rounded-xl bg-yes/10 px-3 text-[13px] font-semibold text-yes transition-colors duration-300 group-hover:bg-yes/15">Yes<span className="font-mono">{cents(m.bid)}</span></span>
        <span className="flex h-10 items-center justify-between rounded-xl bg-no/10 px-3 text-[13px] font-semibold text-no transition-colors duration-300 group-hover:bg-no/15">No<span className="font-mono">{cents(1 - m.ask)}</span></span>
      </div>
      <div className="mt-3.5 flex items-center gap-3 text-[11.5px] text-muted-foreground">
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary"><Zap className="h-3 w-3" />{o.lock} {m.pairEdge.toFixed(2)}%</span>
        <span>{usd(m.volume24h)} {o.vol}</span>
        <ArrowUpRight className="ml-auto h-4 w-4 -translate-x-1 translate-y-1 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" />
      </div>
    </motion.a>
  );
});

function Opportunities() {
  const { t } = useI18n();
  const o = t.v3.opps;
  const q = usePm("/pm/markets?limit=24&minLiquidity=5000", { every: 30_000 });
  const [cat, setCat] = useState("all");
  const cats = ["all", "crypto", "sports", "politics", "economy", "other"];
  const rows = (q.data || []).filter((m) => cat === "all" || m.category === cat).slice(0, 8);
  return (
    <section id="opps" className="container scroll-mt-28 py-20 md:py-28">
      <Head eyebrow={t.common.live} title={o.title} sub={o.sub} action={<Button asChild variant="outline"><Link to="/tools?tab=scanner">{o.all}<ArrowRight className="group-hover/btn:translate-x-0.5" /></Link></Button>} />
      <Reveal blur={false} className="no-scrollbar -mx-4 mb-6 flex gap-1.5 overflow-x-auto px-4">
        {cats.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={cn("relative h-9 shrink-0 rounded-full px-4 text-[13px] font-medium transition-colors duration-300", cat === c ? "text-ink-foreground" : "text-muted-foreground hover:text-foreground")}>
            {cat === c && <motion.span layoutId="opp-cat" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
            <span className="relative">{t.tools.cats[c]}</span>
          </button>
        ))}
      </Reveal>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {rows.map((m) => <MarketCard key={m.id} m={m} />)}
        </AnimatePresence>
        {!q.data && Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-[168px] rounded-3xl" />)}
      </div>
      {q.data && !rows.length && <p className="py-16 text-center text-sm text-muted-foreground">{t.tools.empty}</p>}
    </section>
  );
}

// ── How it works: horizontal scroll on desktop ──────────────
const stepIcons = ["user", "wallet", "shield", "play"];

function StepCard({ i, h, d, className = "" }) {
  return (
    <div onMouseMove={spot} className={cn("spotlight group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-8 shadow-soft", className)}>
      <span className="pointer-events-none absolute -right-4 -top-10 font-display text-[7rem] font-bold leading-none tracking-tighter text-foreground/[0.04] transition-transform duration-700 ease-soft group-hover:-translate-y-2 group-hover:scale-105">0{i + 1}</span>
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary transition-transform duration-500 ease-soft group-hover:rotate-[-8deg] group-hover:scale-110"><Icon name={stepIcons[i]} size={22} /></span>
      <div className="relative mt-10">
        <div className="font-mono text-xs text-muted-foreground">STEP 0{i + 1}</div>
        <h3 className="mt-2 font-display text-3xl font-semibold tracking-tight">{h}</h3>
        <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-muted-foreground">{d}</p>
      </div>
    </div>
  );
}

function How() {
  const { t } = useI18n();
  const steps = t.home.how.steps;
  const wide = useMedia("(min-width: 1024px)");
  const ref = useRef(null);
  const track = useRef(null);
  const dist = useMotionValue(0);
  const [distPx, setDistPx] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const x = useTransform([scrollYProgress, dist], ([p, d]) => -p * d);
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useLayoutEffect(() => {
    if (!wide) return;
    const measure = () => { const d = Math.max(0, track.current.scrollWidth - window.innerWidth + 48); dist.set(d); setDistPx(d); };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [wide, dist, t]);

  if (!wide) {
    return (
      <section id="how" className="container scroll-mt-28 py-20">
        <Head eyebrow={t.home.how.label} title={t.ed.steps} size="lg" />
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {steps.map(([h, d], i) => <motion.div key={h} variants={rise}><StepCard i={i} h={h} d={d} className="min-h-[280px]" /></motion.div>)}
        </Stagger>
      </section>
    );
  }

  return (
    <section id="how" ref={ref} className="relative scroll-mt-0" style={{ height: `calc(100vh + ${distPx}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <motion.div ref={track} style={{ x }} className="flex w-max items-stretch gap-6 pl-[max(1.5rem,calc((100vw-1240px)/2+1.5rem))] pr-12 will-change-transform">
          <div className="flex w-[min(40vw,520px)] shrink-0 flex-col justify-center pr-8">
            <Head eyebrow={t.home.how.label} title={t.ed.steps} size="lg" className="mb-6" />
            <p className="max-w-sm text-muted-foreground">{t.home.how.title}</p>
          </div>
          {steps.map(([h, d], i) => <StepCard key={h} i={i} h={h} d={d} className="h-[min(64vh,560px)] w-[min(34vw,460px)] shrink-0" />)}
        </motion.div>
        <div className="container mt-10">
          <div className="h-1 overflow-hidden rounded-full bg-muted"><motion.div style={{ scaleX: bar }} className="h-full origin-left rounded-full bg-gradient-to-r from-primary to-violet-500" /></div>
        </div>
      </div>
    </section>
  );
}

// ── Features bento ──────────────────────────────────────────
function Features() {
  const { t } = useI18n();
  const f = t.home.features;
  return (
    <section className="container py-20 md:py-28">
      <Head eyebrow={f.label} title={f.title} size="md" />
      <Stagger className="grid auto-rows-[minmax(200px,auto)] gap-4 md:grid-cols-3" gap={0.07}>
        {f.items.map(([icon, h, d], i) => (
          <motion.div key={h} variants={rise} onMouseMove={spot}
            className={cn("spotlight group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-7 shadow-soft transition-shadow duration-500 hover:shadow-lift",
              i === 0 ? "bg-panel text-panel-foreground md:col-span-2 md:row-span-1" : "bg-card", i === 3 && "md:col-span-2")}>
            <span className={cn("relative grid h-12 w-12 place-items-center rounded-2xl transition-transform duration-500 ease-soft group-hover:scale-110 group-hover:rotate-[-8deg]", i === 0 ? "bg-white/10" : "bg-primary/10 text-primary")}><Icon name={icon} size={20} /></span>
            <div className="relative mt-8">
              <h3 className="font-display text-2xl font-semibold tracking-tight">{h}</h3>
              <p className={cn("mt-2 max-w-md text-sm leading-relaxed", i === 0 ? "text-panel-foreground/65" : "text-muted-foreground")}>{d}</p>
            </div>
          </motion.div>
        ))}
      </Stagger>
    </section>
  );
}

// ── Top traders ─────────────────────────────────────────────
function Traders() {
  const { t } = useI18n();
  const { user } = useAuth();
  const s = t.v3.traders;
  const fc = t.home.freeCopy;
  const q = usePm("/pm/leaderboard?period=week&limit=8", { every: 120_000 });
  const href = (w) => (user ? `/app/copy?wallet=${w}` : `/signup?next=${encodeURIComponent(`/app/copy?wallet=${w}`)}`);
  return (
    <section id="traders" className="container scroll-mt-28 py-20 md:py-28">
      <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Head eyebrow={fc.label} title={t.ed.copy} sub={fc.sub} className="mb-6" />
          <Stagger as="ul" className="grid gap-3">
            {fc.points.map((x) => (
              <motion.li key={x} variants={rise} className="flex gap-3 text-sm text-muted-foreground"><span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-yes/15 text-yes"><Check className="h-3 w-3" /></span>{x}</motion.li>
            ))}
          </Stagger>
          <Reveal delay={0.2} className="mt-8"><Magnetic><Button asChild size="lg" variant="ink"><Link to={user ? "/app/copy" : "/signup"}>{fc.cta}<ArrowRight className="group-hover/btn:translate-x-0.5" /></Link></Button></Magnetic></Reveal>
        </div>
        <Reveal>
          <div className="surface overflow-hidden p-2">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="font-display font-semibold">{s.title}</span>
              <span className="inline-flex items-center gap-1.5 text-xs text-yes"><span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" />{t.common.live}</span>
            </div>
            <Stagger gap={0.05}>
              {(q.data || []).map((r) => (
                <motion.div key={r.wallet} variants={rise} className="group grid grid-cols-[28px_1fr_auto_auto] items-center gap-3 rounded-2xl px-4 py-3 transition-colors duration-300 hover:bg-accent sm:grid-cols-[28px_1fr_110px_110px_auto]">
                  <span className={cn("font-display text-sm font-semibold", r.rank <= 3 ? "text-primary" : "text-muted-foreground")}>{r.rank}</span>
                  <div className="flex min-w-0 items-center gap-3">
                    <WalletAvatar wallet={r.wallet} />
                    <div className="min-w-0"><div className="truncate text-sm font-medium">{r.name || shortAddr(r.wallet)}</div><div className="font-mono text-[11px] text-muted-foreground">{shortAddr(r.wallet)}</div></div>
                  </div>
                  <span className="text-right font-mono text-sm font-medium text-yes">{usd(r.pnl)}</span>
                  <span className="hidden text-right font-mono text-sm text-muted-foreground sm:block">{usd(r.volume)}</span>
                  <Button asChild size="xs" variant="outline" className="opacity-80 group-hover:opacity-100"><Link to={href(r.wallet)}><Copy />{s.copy}</Link></Button>
                </motion.div>
              ))}
            </Stagger>
            {!q.data && <div className="grid gap-2 p-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14 rounded-2xl" />)}</div>}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function BigStats() {
  const { t } = useI18n();
  const { data } = usePm("/pm/summary", { every: 30_000 });
  const h = t.v3.hero;
  const stats = [
    [h.stats[0], data?.markets, (n) => Math.round(n).toLocaleString("en-US")],
    [h.stats[1], data?.widest?.pairEdge, (n) => `${n.toFixed(2)}%`],
    [h.stats[2], data?.leader?.pnl, (n) => usd(n)],
  ];
  return (
    <section className="container py-10">
      <Stagger className="grid gap-4 md:grid-cols-3">
        {stats.map(([l, v, f]) => (
          <motion.div key={l} variants={rise} className="surface p-8">
            <div className="text-sm text-muted-foreground">{l}</div>
            <div className="mt-3 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-semibold leading-none tracking-[-0.04em]">
              {Number.isFinite(v) ? <CountUp value={v} format={f} duration={2} /> : <Skeleton className="h-14 w-40" />}
            </div>
          </motion.div>
        ))}
      </Stagger>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <Hero />
      <LiveBoard />
      <BotCards />
    </main>
  );
}
