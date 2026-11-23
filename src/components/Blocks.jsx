// Shared page blocks: section heading, window frame, video slot, plans, compare table, FAQ, CTA band.
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, Minus, Play, Sparkles, Video } from "@/components/icons";
import { useI18n } from "../i18n";
import { CountUp, EASE, Magnetic, Reveal, SplitHeading, Stagger, rise, spot, toast } from "../lib/ui";
import { PLANS, PLAN_ORDER } from "../../shared/plans.js";
import { useAuth } from "../lib/auth";
import { errorText } from "../lib/api";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "./ui/accordion";
import { cn } from "@/lib/utils";

/** Section heading: optional eyebrow, a split-reveal title (supports *emphasis*), sub and an action on the right. */
export function Head({ eyebrow, title, sub, action, as = "h2", size = "md", align = "left", className = "" }) {
  const sizes = {
    xl: "text-[clamp(2rem,4.4vw,3.25rem)] leading-[0.95]",
    lg: "text-[clamp(1.75rem,3.6vw,2.75rem)] leading-[1]",
    md: "text-[clamp(1.5rem,3vw,2.25rem)] leading-[1.05]",
    sm: "text-2xl md:text-[28px] leading-tight",
  };
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5", align === "center" && "flex-col items-center text-center", className)}>
      <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
        {eyebrow && <Reveal y={10} blur={false} className="eyebrow mb-4"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{eyebrow}</Reveal>}
        <SplitHeading as={as} text={title} className={cn("text-balance font-display font-semibold tracking-[-0.035em]", sizes[size])} />
        {sub && <Reveal delay={0.15} className={cn("mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground md:text-base", align === "center" && "mx-auto")}>{sub}</Reveal>}
      </div>
      {action && <Reveal delay={0.2} blur={false}>{action}</Reveal>}
    </div>
  );
}

/** App-window frame around the bot desk. */
export function Frame({ path, tag, children, className = "" }) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-card shadow-lift", className)}>
      <div className="flex h-12 items-center gap-3 border-b bg-muted/40 px-4">
        <div className="flex gap-1.5">{["bg-[#ff5f57]", "bg-[#febc2e]", "bg-[#28c840]"].map((c) => <span key={c} className={cn("h-3 w-3 rounded-full", c)} />)}</div>
        <span className="mx-auto flex h-7 max-w-[60%] items-center gap-2 truncate rounded-full bg-card px-4 font-mono text-[11px] text-muted-foreground shadow-[inset_0_0_0_1px_hsl(var(--border))]">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-yes" />{path}
        </span>
        {tag ? <Badge variant="secondary" className="hidden sm:inline-flex">{tag}</Badge> : <span className="w-12" />}
      </div>
      {children}
    </div>
  );
}

/** Product video slot. Swap the inner block for a <video> when the video is ready. */
export function VideoSlot() {
  const { t } = useI18n();
  const v = t.home.video;
  return (
    <div className="group relative grid aspect-video place-items-center overflow-hidden rounded-2xl border bg-panel shadow-lift">
      <Badge variant="secondary" className="absolute left-4 top-4 bg-white/10 text-white backdrop-blur"><Video />{v.tag}</Badge>
      <span className="relative grid h-20 w-20 place-items-center rounded-full bg-white text-black shadow-lift transition-transform duration-700 ease-soft group-hover:scale-110">
        <span className="absolute inset-0 animate-ping rounded-full bg-white/40 [animation-duration:2.4s]" />
        <Play className="relative ml-1 h-7 w-7" fill="currentColor" />
      </span>
      <span className="absolute bottom-4 font-mono text-xs uppercase tracking-[0.2em] text-white/60">{v.soon}</span>
    </div>
  );
}

export function PlanCards() {
  const { t } = useI18n();
  const s = t.pricing;
  const { user, ent, startTrial } = useAuth();
  const nav = useNavigate();
  const trial = async () => {
    if (!user) return nav("/signup");
    if (!ent.trial.used) {
      try { await startTrial(); toast(t.app.overview.trialRunning); } catch (e) { toast(errorText(t.app.errors, e)); }
    }
    nav("/app");
  };
  const payHref = (id) => (user ? `/app/billing?plan=${id}` : `/signup?next=${encodeURIComponent(`/app/billing?plan=${id}`)}`);
  return (
    <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" gap={0.09}>
      {PLAN_ORDER.map((id) => {
        const p = PLANS[id];
        const d = s.plans[id];
        const hot = p.popular;
        const current = ent && ((id === "free" && ent.tier === "free") || (ent.plan && ent.plan.id === id));
        return (
          <motion.div key={id} variants={rise} whileHover={{ y: -8 }} transition={{ type: "spring", stiffness: 300, damping: 24 }} className="h-full">
            <div onMouseMove={spot} className={cn("spotlight relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift",
              hot ? "border-white/[0.08] bg-panel text-panel-foreground" : "bg-card")}>
              {hot && <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/50 blur-3xl" />}
              <div className="relative flex items-center gap-2">
                <span className="font-display text-lg font-semibold">{d.name}</span>
                {hot && <Badge className="bg-primary text-primary-foreground"><Sparkles />{s.popular}</Badge>}
                {current && <Badge variant="yes">{s.current}</Badge>}
              </div>
              <p className={cn("relative mt-2 min-h-[40px] text-[13px] leading-relaxed", hot ? "text-panel-foreground/65" : "text-muted-foreground")}>{d.d}</p>
              <div className="relative mt-6 flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-semibold tracking-tight">$<CountUp value={p.price} /></span>
                {p.price > 0 && <span className={cn("text-sm", hot ? "text-panel-foreground/60" : "text-muted-foreground")}>{s.perMonth}</span>}
                {p.was && <s className={cn("text-sm", hot ? "text-panel-foreground/45" : "text-muted-foreground")}>${p.was}</s>}
              </div>
              <div className="relative mt-6 grid gap-2">
                {p.price > 0 ? (
                  <>
                    <Button variant={hot ? "default" : "ink"} onClick={trial} className="w-full">{s.startTrial}<ArrowRight className="group-hover/btn:translate-x-0.5" /></Button>
                    <Button asChild variant="link" size="sm" className={cn("h-7", hot && "text-panel-foreground/80")}><Link to={payHref(id)}>{s.payCrypto}</Link></Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="outline" className="w-full"><Link to={user ? "/app/copy" : "/signup"}>{s.startFree}</Link></Button>
                    <span className="h-7" />
                  </>
                )}
              </div>
              <ul className={cn("relative mt-4 grid gap-2.5 border-t pt-5 text-[13px]", hot && "border-white/10")}>
                {p.price > 0 && <li className="flex gap-2.5 font-medium"><span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-2.5 w-2.5" /></span>{s.trial}</li>}
                {d.f.map((x) => <li key={x} className={cn("flex gap-2.5", hot ? "text-panel-foreground/75" : "text-muted-foreground")}><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yes" />{x}</li>)}
              </ul>
            </div>
          </motion.div>
        );
      })}
    </Stagger>
  );
}

export function CompareTable() {
  const { t } = useI18n();
  const c = t.home.compare;
  const cell = (v) => (v === "yes" ? <span className="mx-auto grid h-6 w-6 place-items-center rounded-full bg-yes/12 text-yes"><Check className="h-3.5 w-3.5" /></span> : v === "no" || v === "–" ? <Minus className="mx-auto h-4 w-4 text-muted-foreground/40" /> : <span className="font-mono font-medium">{v}</span>);
  return (
    <Reveal>
      <Card className="overflow-x-auto p-2">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground">
              <th className="px-5 py-4 font-medium">{c.feature}</th>
              {PLAN_ORDER.map((id) => <th key={id} className={cn("px-5 py-4 text-center font-display text-sm font-semibold text-foreground", PLANS[id].popular && "rounded-t-2xl bg-primary/[0.06] text-primary")}>{t.pricing.plans[id].name}</th>)}
            </tr>
          </thead>
          <tbody>
            {c.rows.map(([label, ...vals], r) => (
              <tr key={label} className="transition-colors hover:bg-accent/60">
                <td className="rounded-l-2xl px-5 py-3.5 text-muted-foreground">{label}</td>
                {vals.map((v, i) => <td key={i} className={cn("px-5 py-3.5 text-center", PLANS[PLAN_ORDER[i]].popular && "bg-primary/[0.06]", PLANS[PLAN_ORDER[i]].popular && r === c.rows.length - 1 && "rounded-b-2xl", i === vals.length - 1 && "rounded-r-2xl")}>{cell(v)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Reveal>
  );
}

export function Faq({ title, items, id = "faq", eyebrow }) {
  return (
    <section id={id} className="container scroll-mt-28 py-20 md:py-28">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Head eyebrow={eyebrow || "FAQ"} title={title} className="mb-0" />
        </div>
        <Reveal>
          <Accordion type="single" collapsible defaultValue="0" className="surface px-6 md:px-8">
            {items.map(([q, a], i) => (
              <AccordionItem key={q} value={String(i)} className="last:border-0">
                <AccordionTrigger>{q}</AccordionTrigger>
                <AccordionContent>{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

export function CtaBand() {
  const { t } = useI18n();
  const c = t.v3.cta;
  const { user } = useAuth();
  return (
    <section className="container py-16">
      <motion.div
        initial={{ clipPath: "inset(12% 10% 12% 10% round 48px)" }}
        whileInView={{ clipPath: "inset(0% 0% 0% 0% round 36px)" }}
        viewport={{ once: true, margin: "0px 0px -15% 0px" }}
        transition={{ duration: 1.2, ease: EASE }}
        className="relative overflow-hidden bg-panel px-6 py-20 text-center text-panel-foreground md:py-28"
      >
        <div className="relative mx-auto max-w-4xl">
          <SplitHeading text={t.ed.cta} className="text-balance font-display text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[0.98] tracking-[-0.04em]" />
          <Reveal delay={0.2} className="mx-auto mt-5 max-w-lg text-base text-panel-foreground/65">{c.sub}</Reveal>
          <Reveal delay={0.3} blur={false} className="mt-9 flex flex-wrap justify-center gap-3">
            <Magnetic><Button asChild size="lg"><Link to={user ? "/app" : "/signup"}>{c.button}<ArrowRight className="group-hover/btn:translate-x-1" /></Link></Button></Magnetic>
            <Magnetic><Button asChild size="lg" variant="outline" className="border-white/15 bg-white/5 text-panel-foreground hover:bg-white/10"><Link to="/demo"><Play />{t.v3.hero.demo}</Link></Button></Magnetic>
          </Reveal>
        </div>
      </motion.div>
    </section>
  );
}
