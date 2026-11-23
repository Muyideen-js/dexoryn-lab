import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "@/components/icons";
import { useI18n } from "../i18n";
import Icon from "../components/Icon";
import Console from "../components/Console";
import { CtaBand, Frame, Head, VideoSlot } from "../components/Blocks";
import { EASE, Reveal, SplitHeading, Stagger, rise, spot } from "../lib/ui";
import { useAuth } from "../lib/auth";
import { MoneyCalc } from "./Tools";
import { Button } from "../components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";

export default function Demo() {
  const { t } = useI18n();
  const d = t.demo;
  const s = t.home.demo;
  const { user } = useAuth();
  const [bot, setBot] = useState("arb");
  return (
    <main className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh] overflow-hidden">
        <div className="bg-grid absolute inset-0" />
      </div>
      <div className="container pb-8 pt-32">
        <div className="mb-10 flex flex-col items-center text-center">
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="eyebrow"><span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" />{d.label}</motion.span>
          <SplitHeading onMount as="h1" text={d.title} delay={0.35} className="mt-5 max-w-4xl text-balance font-display text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[0.98] tracking-[-0.045em]" />
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.7 }} className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">{d.sub}</motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.85 }} className="mt-8">
            <Tabs value={bot} onValueChange={setBot}>
              <TabsList>{["arb", "copy"].map((k) => <TabsTrigger key={k} value={k}><Icon name={k === "arb" ? "swap" : "copy"} size={13} />{d.tabs[k]}</TabsTrigger>)}</TabsList>
            </Tabs>
          </motion.div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
          <motion.div initial={{ opacity: 0, y: 60, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 1.1, ease: EASE, delay: 0.9 }} className="min-w-0">
            <AnimatePresence mode="wait">
              <motion.div key={bot} initial={{ opacity: 0, rotateY: -8, x: 30, filter: "blur(8px)" }} animate={{ opacity: 1, rotateY: 0, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0, rotateY: 8, x: -30, filter: "blur(8px)" }} transition={{ duration: 0.5, ease: EASE }} style={{ transformPerspective: 1400 }}>
                <Frame path={`app.dexorynlabs.com/${bot === "arb" ? "arbitrage" : "copy"}`} tag={t.common.simulated}><Console bot={bot} controls annotate /></Frame>
              </motion.div>
            </AnimatePresence>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, ease: EASE, delay: 1.05 }} className="surface p-6">
            <div className="font-display text-lg font-semibold">{s.legendTitle}</div>
            <ol className="mt-5 grid gap-4">
              {s.legend.map(([h, x], i) => (
                <li key={h} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground shadow-glow">{i + 1}</span>
                  <div><div className="text-sm font-medium">{h}</div><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{x}</p></div>
                </li>
              ))}
            </ol>
            <Button asChild className="mt-6 w-full"><Link to={user ? "/app" : "/signup"}>{d.cta}<ArrowRight className="group-hover/btn:translate-x-0.5" /></Link></Button>
          </motion.div>
        </div>

        <section className="mt-28">
          <Head eyebrow={d.tabs[bot]} title={d.strategy.title} size="md" />
          <AnimatePresence mode="wait">
            <Stagger key={bot} className="grid gap-4 md:grid-cols-3">
              {d.strategy[bot].map(([q, a], i) => (
                <motion.div key={q} variants={rise} onMouseMove={spot} className="spotlight group h-full rounded-2xl border bg-card p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift">
                  <span className="font-display text-2xl font-semibold text-primary/25 transition-colors duration-500 group-hover:text-primary">0{i + 1}</span>
                  <div className="mt-4 font-display text-lg font-semibold tracking-tight">{q}</div>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a}</p>
                </motion.div>
              ))}
            </Stagger>
          </AnimatePresence>
        </section>

        <section className="mt-28 grid gap-10 lg:grid-cols-2">
          <div><Head title={t.home.video.title} sub={t.home.video.sub} size="sm" className="mb-6" /><Reveal><VideoSlot /></Reveal></div>
          <div><Head title={d.mmTitle} sub={t.tools.calc.mm.sub} size="sm" className="mb-6" /><Reveal><MoneyCalc c={t.tools.calc.mm} /></Reveal></div>
        </section>
      </div>
      <CtaBand />
    </main>
  );
}
