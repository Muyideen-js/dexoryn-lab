import { useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Check, ChevronRight, Clock, ShieldAlert, ShieldCheck, Wallet } from "@/components/icons";
import { useI18n } from "../i18n";
import Icon from "../components/Icon";
import Console from "../components/Console";
import { CtaBand, Frame, Head, VideoSlot } from "../components/Blocks";
import { CountUp, EASE, Reveal, SplitHeading, Stagger, rise, spot, toast } from "../lib/ui";
import { useAuth } from "../lib/auth";
import { errorText } from "../lib/api";
import { PLANS } from "../../shared/plans.js";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { cn } from "@/lib/utils";

function BuyCard({ b, bot }) {
  const { t } = useI18n();
  const { user, ent, startTrial } = useAuth();
  const nav = useNavigate();
  const buy = t.bots.buy;
  const plan = PLANS[b.plan];
  const appPath = bot === "arb" ? "/app/arbitrage" : "/app/copy";
  const billing = `/app/billing?plan=${b.plan}`;
  const trial = async () => {
    if (!user) return nav(`/signup?next=${encodeURIComponent(appPath)}`);
    if (!ent.trial.used) {
      try { await startTrial(); toast(t.app.overview.trialRunning); } catch (e) { toast(errorText(t.app.errors, e)); }
    }
    nav(appPath);
  };
  return (
    <motion.div initial={{ opacity: 0, y: 40, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1, ease: EASE, delay: 0.6 }}
      className="relative overflow-hidden rounded-2xl border bg-card p-6 shadow-lift">
      <div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon name={bot === "arb" ? "swap" : "copy"} size={18} /></span>
        <div><div className="font-display font-semibold">{b.name}</div><div className="text-xs text-muted-foreground">{t.pricing.plans[b.plan].name}</div></div>
      </div>
      <div className="relative mt-6 flex items-baseline gap-1"><span className="font-display text-3xl font-semibold tracking-tight">$<CountUp value={plan.price} /></span><span className="text-sm text-muted-foreground">{t.pricing.perMonth}</span></div>
      <Badge variant="yes" className="mt-3"><Clock />{buy.trial}</Badge>
      <div className="relative mt-6 grid gap-2">
        <Button size="lg" onClick={trial}>{buy.start}<ArrowRight className="group-hover/btn:translate-x-1" /></Button>
        <Button asChild size="lg" variant="outline"><Link to={user ? billing : `/signup?next=${encodeURIComponent(billing)}`}><Wallet />{buy.pay}</Link></Button>
        {bot === "copy" && <Button asChild size="lg" variant="secondary"><Link to={user ? "/app/copy" : "/signup"}>{buy.free}</Link></Button>}
      </div>
      {bot === "copy" && <p className="mt-2 text-center text-xs text-muted-foreground">{buy.freeNote}</p>}
      <div className="eyebrow mt-6 border-t pt-5">{buy.included}</div>
      <ul className="mt-3 grid gap-2.5 text-sm">{t.pricing.plans[b.plan].f.map((x) => <li key={x} className="flex gap-2.5 text-muted-foreground"><Check className="mt-0.5 h-4 w-4 shrink-0 text-yes" />{x}</li>)}</ul>
      <p className="mt-5 flex items-center gap-2 rounded-2xl bg-yes/10 px-3 py-2.5 text-xs text-yes"><ShieldCheck className="h-4 w-4" />{buy.note}</p>
    </motion.div>
  );
}

/** Vertical timeline whose line draws itself as you scroll. */
function Pipeline({ steps }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.75", "end 0.55"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });
  return (
    <div ref={ref} className="relative pl-12">
      <div className="absolute bottom-6 left-[19px] top-6 w-0.5 rounded-full bg-border" />
      <motion.div style={{ scaleY }} className="absolute bottom-6 left-[19px] top-6 w-0.5 origin-top rounded-full bg-gradient-to-b from-primary to-violet-500" />
      <div className="grid gap-4">
        {steps.map(([h, d], i) => (
          <Reveal key={h} delay={0.05} className="relative">
            <span className="absolute -left-12 top-5 grid h-10 w-10 place-items-center rounded-full border-4 border-background bg-primary font-mono text-xs font-semibold text-primary-foreground shadow-glow">{i + 1}</span>
            <div className="rounded-3xl border bg-card p-5 shadow-soft transition-all duration-500 ease-soft hover:translate-x-1 hover:shadow-lift">
              <div className="font-display text-lg font-semibold tracking-tight">{h}</div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function DeskReveal({ children }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.35"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [18, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  return <div ref={ref} style={{ perspective: 1400 }}><motion.div style={{ rotateX, scale }} className="origin-bottom">{children}</motion.div></div>;
}

const Block = ({ title, sub, children, eyebrow }) => (
  <section className="mt-24">
    <Head eyebrow={eyebrow} title={title} sub={sub} size="sm" className="mb-8" />
    {children}
  </section>
);

export default function BotPage({ kind }) {
  const { t } = useI18n();
  const b = t.bots[kind];
  const s = t.bots.sections;
  const bot = kind === "arbitrage" ? "arb" : "copy";
  return (
    <main className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[80vh] overflow-hidden">
        <div className="bg-grid absolute inset-0" />
      </div>
      <div className="container pb-8 pt-32">
        <motion.nav initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.3 }} className="mb-8 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/" className="transition-colors hover:text-foreground">{t.bots.crumb}</Link><ChevronRight className="h-3.5 w-3.5" /><span className="text-foreground">{b.name}</span>
        </motion.nav>
        <div className="grid gap-12 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="min-w-0">
            <SplitHeading onMount as="h1" text={b.title} delay={0.35} className="max-w-4xl text-balance font-display text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[0.98] tracking-[-0.045em]" />
            <motion.p initial={{ opacity: 0, y: 16, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, ease: EASE, delay: 0.7 }} className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">{b.sub}</motion.p>
            <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.85 } } }} className="mt-8 flex flex-wrap gap-2">
              {t.bots.specs.map(([k, v]) => (
                <motion.div key={k} variants={rise} className="rounded-2xl border bg-card px-4 py-2.5 shadow-soft"><div className="text-[11px] text-muted-foreground">{k}</div><div className="text-sm font-semibold">{v}</div></motion.div>
              ))}
            </motion.div>

            <Block title={s.what} eyebrow="01">
              <Stagger className="grid gap-4 md:grid-cols-3">
                {b.what.map(([h, d], i) => (
                  <motion.div key={h} variants={rise} onMouseMove={spot} className="spotlight group h-full rounded-2xl border bg-card p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift">
                    <span className="font-display text-2xl font-semibold text-primary/25 transition-colors duration-500 group-hover:text-primary">0{i + 1}</span>
                    <div className="mt-4 font-display text-lg font-semibold tracking-tight">{h}</div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
                  </motion.div>
                ))}
              </Stagger>
            </Block>

            <Block title={s.desk} sub={t.bots.deskNote} eyebrow="02">
              <DeskReveal><Frame path={`app.dexorynlabs.com/${bot === "arb" ? "arbitrage" : "copy"}`} tag={t.common.simulated}><Console bot={bot} controls annotate /></Frame></DeskReveal>
              <Stagger as="ol" className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-xs text-muted-foreground">
                {t.home.demo.legend.map(([h], i) => <motion.li key={h} variants={rise} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">{i + 1}</span>{h}</motion.li>)}
              </Stagger>
            </Block>

            <Block title={s.pipeline} eyebrow="03"><Pipeline steps={b.pipeline} /></Block>

            <Block title={s.adv} eyebrow="04">
              <Stagger className="grid gap-4 md:grid-cols-2">
                {b.adv.map(([icon, h, d]) => (
                  <motion.div key={h} variants={rise} onMouseMove={spot} className="spotlight group flex h-full gap-4 rounded-2xl border bg-card p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary transition-transform duration-500 ease-soft group-hover:rotate-[-8deg] group-hover:scale-110"><Icon name={icon} size={18} /></span>
                    <div><div className="font-display text-lg font-semibold tracking-tight">{h}</div><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p></div>
                  </motion.div>
                ))}
              </Stagger>
            </Block>

            <Block title={s.risk} eyebrow="05">
              <Stagger className="grid gap-4 md:grid-cols-2">
                {b.risk.map(([h, d]) => (
                  <motion.div key={h} variants={rise} className="flex gap-4 rounded-2xl border border-warn/20 bg-warn/[0.04] p-6">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-warn/10 text-warn"><ShieldAlert className="h-4 w-4" /></span>
                    <div><div className="font-display font-semibold tracking-tight">{h}</div><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p></div>
                  </motion.div>
                ))}
              </Stagger>
            </Block>

            <Block title={s.video} eyebrow="06"><Reveal><VideoSlot /></Reveal></Block>
          </div>
          <aside className={cn("lg:sticky lg:top-28")}><BuyCard b={b} bot={bot} /></aside>
        </div>
      </div>
      <CtaBand />
    </main>
  );
}
