import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Check, ListChecks, Zap } from "@/components/icons";
import { useI18n } from "../i18n";
import Icon from "../components/Icon";
import { splitMs, useAuth } from "../lib/auth";
import { api, errorText } from "../lib/api";
import { EASE, fmt, toast } from "../lib/ui";
import { shortAddr } from "../lib/wallet";
import { TRIAL_MS } from "../../shared/plans.js";
import { PageHead, Section, openWalletModal } from "./AppLayout";
import { Button } from "../components/ui/button";
import { cn } from "@/lib/utils";

const MONTH_MS = 30 * 24 * 3600 * 1000;
const list = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } } };

function Start() {
  const { t } = useI18n();
  const o = t.app.overview;
  const { startTrial } = useAuth();
  const start = async () => { try { await startTrial(); toast(o.trialRunning); } catch (e) { toast(errorText(t.app.errors, e)); } };
  return (
    <motion.div variants={item}>
      <Section title={o.startTitle} desc={o.startSub}>
        <div className="grid gap-3 md:grid-cols-2">
          <button onClick={start} className="group flex items-start gap-3 rounded-md border border-primary/40 bg-primary/[0.07] p-4 text-left transition-colors hover:bg-primary/[0.12]">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Zap className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{o.startT}</span><span className="mt-0.5 block text-xs text-muted-foreground">{o.startD}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary">{o.startCta}<ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" /></span></span>
          </button>
          <Link to="/app/copy" className="group flex items-start gap-3 rounded-md border p-4 transition-colors hover:bg-accent">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border bg-background"><Icon name="copy" size={15} /></span>
            <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{o.freeT}</span><span className="mt-0.5 block text-xs text-muted-foreground">{o.freeD}</span>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium">{o.freeCta}<ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" /></span></span>
          </Link>
        </div>
      </Section>
    </motion.div>
  );
}

export default function Overview() {
  const { t, lang } = useI18n();
  const o = t.app.overview;
  const { user, ent } = useAuth();
  const [arb, setArb] = useState(null);
  const [copy, setCopy] = useState(null);
  useEffect(() => {
    api("/bots/arbitrage").then(setArb).catch(() => {});
    api("/bots/copy").then(setCopy).catch(() => {});
  }, []);

  const now = Date.now();
  const trialLeft = ent.trial.active ? ent.trial.endsAt - now : 0;
  const { h, m } = splitMs(trialLeft);
  const progress = ent.trial.active ? trialLeft / TRIAL_MS : ent.plan ? Math.min(1, (ent.plan.expiresAt - now) / MONTH_MS) : 0;
  const date = (ms) => new Date(ms).toLocaleDateString(lang === "zh" ? "zh-CN" : "en-US", { year: "numeric", month: "short", day: "numeric" });
  const pmOn = !!(user.pm && user.pm.connected);
  const tasks = [ent.trial.used || !!ent.plan, pmOn, !!(arb && arb.saved) || !!(copy && copy.follows.length), !!((arb && arb.running) || (copy && copy.running))];
  const done = tasks.filter(Boolean).length;
  const running = [arb && arb.running, copy && copy.running].filter(Boolean).length;

  const planName = ent.trial.active ? t.app.billing.trial : ent.plan ? t.pricing.plans[ent.plan.id].name : t.pricing.plans.free.name;
  const stats = [
    [t.app.billing.current, planName, ent.trial.active ? o.endsIn(h, m) : ent.plan ? o.until(date(ent.plan.expiresAt)) : t.pricing.plans.free.d, progress],
    [t.app.settings.wallet, pmOn ? `$${fmt(user.pm.balance ?? 0)}` : "—", pmOn ? `${t.app.pm.balance} · ${shortAddr(user.pm.address)}` : t.app.wallet.off],
    [o.bots, `${running} / 2`, running ? o.running : o.idle],
    [o.checklist, `${done} / 4`, o.tasks[tasks.findIndex((x) => !x)] || "✓", done / 4],
  ];

  const bots = [
    ["/app/arbitrage", "swap", t.app.nav.arbitrage, !ent.arbitrage ? o.locked : arb && arb.running ? o.running : o.idle, !ent.arbitrage ? "warn" : arb && arb.running ? "yes" : "idle"],
    ["/app/copy", "copy", t.app.nav.copy, copy ? `${o.follows(copy.follows.length)} · ${copy.running ? o.running : o.idle}` : "…", copy && copy.running ? "yes" : "idle"],
  ];
  const dot = { yes: "bg-yes", warn: "bg-warn", idle: "bg-muted-foreground/50" };

  return (
    <>
      <PageHead title={o.hello(user.name || user.email.split("@")[0])} sub={o.sub}>
        {!pmOn && <Button size="sm" variant="outline" onClick={openWalletModal}><Icon name="wallet" size={14} />{t.app.wallet.connect}</Button>}
        {(!ent.plan || ent.trial.active) && <Button asChild size="sm"><Link to="/app/billing">{o.upgrade}</Link></Button>}
      </PageHead>

      <motion.div initial="hidden" animate="show" variants={list} className="grid gap-6">
        {ent.tier === "free" && !ent.trial.used && <Start />}

        {/* Stat strip: one bordered block split into cells */}
        <motion.div variants={item} className="grid overflow-hidden rounded-lg border bg-card sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(([label, value, note, bar], i) => (
            <div key={label} className={cn("flex flex-col gap-1 p-5", i > 0 && "border-t sm:border-t-0", i % 2 === 1 && "sm:border-l", i >= 2 && "sm:border-t lg:border-t-0", i === 2 && "lg:border-l")}>
              <span className="text-xs text-muted-foreground">{label}</span>
              <span className="truncate text-xl font-semibold tracking-[-0.02em] tabular">{value}</span>
              <span className="truncate text-xs text-muted-foreground">{note}</span>
              {bar !== undefined && (
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(1, bar)) * 100}%` }} transition={{ duration: 1, ease: EASE, delay: 0.2 }} className="h-full rounded-full bg-primary" />
                </div>
              )}
            </div>
          ))}
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <motion.div variants={item}>
            <Section title={o.bots} bodyClass="-mx-5 -mb-5 border-t">
              {bots.map(([to, icon, name, status, tone]) => (
                <Link key={to} to={to} className="group flex items-center gap-3 border-b px-5 py-3.5 transition-colors last:border-0 hover:bg-accent/60">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border bg-background text-muted-foreground group-hover:text-foreground"><Icon name={icon} size={15} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium">{name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><span className={cn("h-1.5 w-1.5 rounded-full", dot[tone], tone === "yes" && "animate-pulsedot")} />{status}</span>
                  </span>
                  <span className="text-xs text-muted-foreground transition-colors group-hover:text-foreground">{o.open}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </Link>
              ))}
            </Section>
          </motion.div>

          <motion.div variants={item}>
            <Section title={o.checklist} desc={`${done} / 4`}>
              <ul className="grid gap-2.5">
                {o.tasks.map((x, i) => (
                  <li key={x} className={cn("flex items-center gap-2.5 text-[13px]", tasks[i] ? "text-muted-foreground" : "text-foreground")}>
                    <span className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-full border", tasks[i] ? "border-yes bg-yes text-white" : "border-muted-foreground/40")}>{tasks[i] && <Check className="h-2.5 w-2.5" />}</span>
                    {i === 1 && !tasks[1] ? <button className="font-medium text-primary hover:underline" onClick={openWalletModal}>{x}</button> : <span className={cn(tasks[i] && "line-through decoration-muted-foreground/40")}>{x}</span>}
                  </li>
                ))}
              </ul>
            </Section>
          </motion.div>
        </div>

        <motion.div variants={item}>
          <Section title={o.activity}>
            <div className="flex flex-col items-center gap-2 rounded-md border border-dashed px-6 py-10 text-center">
              <ListChecks className="h-5 w-5 text-muted-foreground" />
              <p className="max-w-sm text-[13px] text-muted-foreground">{o.activityEmpty}</p>
            </div>
          </Section>
        </motion.div>
      </motion.div>
    </>
  );
}
