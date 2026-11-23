import { motion } from "framer-motion";
import { CompareTable, CtaBand, Faq, Head, PlanCards } from "../components/Blocks";
import { EASE, SplitHeading } from "../lib/ui";
import { useT } from "../i18n";

export default function PricingPage() {
  const t = useT();
  return (
    <main className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70vh] overflow-hidden">
        <div className="bg-grid absolute inset-0" />
      </div>
      <div className="container pb-8 pt-32">
        <div className="mb-14 flex flex-col items-center text-center">
          <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="eyebrow"><span className="h-1.5 w-1.5 rounded-full bg-primary" />{t.pricing.label}</motion.span>
          <SplitHeading onMount as="h1" text={t.ed.plans} delay={0.35} className="mt-5 max-w-4xl text-balance font-display text-[clamp(2rem,4.6vw,3.5rem)] font-semibold leading-[0.95] tracking-[-0.05em]" />
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.65 }} className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground">{t.pricing.sub}</motion.p>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="mt-4 font-mono text-[11px] text-muted-foreground/80">{t.pricing.coins}</motion.p>
        </div>
        <PlanCards />
        <section className="mt-28">
          <Head title={t.home.compare.title} size="md" />
          <CompareTable />
        </section>
      </div>
      <Faq id="billing-faq" eyebrow={t.pricing.label} title={t.pricing.faqTitle} items={t.pricing.faq} />
      <CtaBand />
    </main>
  );
}
