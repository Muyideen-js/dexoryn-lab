import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Play, RotateCcw, Square } from "@/components/icons";
import { useT } from "../i18n";
import { sparkPath, uptime, useSim } from "../lib/sim";
import { EASE } from "../lib/ui";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

const signed = (n) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(2)}`;
const tone = (n) => (n > 0 ? "text-yes" : n < 0 ? "text-no" : "text-muted-foreground");

function eventText(d, bot, e) {
  if (bot === "arb") return d.ev[e.kind](e);
  return e.kind === "open" ? d.ev.open(e) : e.kind === "close" ? d.ev.close(e) : d.ev.blockCopy(e);
}
const evTone = { skip: "text-muted-foreground", block: "text-warn", hedge: "text-no" };

const Anno = ({ n, on }) => (on ? <span className="absolute -right-2 -top-2 z-10 grid h-6 w-6 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground shadow-glow ring-4 ring-card">{n}</span> : null);
const Panel = ({ title, n, annotate, className = "", children }) => (
  <div className={cn("relative min-w-0 rounded-2xl bg-muted/50 p-4", className)}>
    <Anno n={n} on={annotate} />
    <div className="mb-3 text-xs font-medium text-muted-foreground">{title}</div>
    {children}
  </div>
);

/** Spark chart with a soft gradient fill. */
export function Spark({ series, w = 400, h = 110, className = "", positive = true }) {
  const id = useId().replace(/:/g, "");
  const path = sparkPath(series, w, h);
  const color = positive ? "hsl(var(--primary))" : "hsl(var(--no))";
  return (
    <svg className={cn("block w-full overflow-visible", className)} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L${w} ${h} L0 ${h}Z`} fill={`url(#f${id})`} />
      <path d={path} fill="none" stroke={color} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Bot desk on simulated (paper) data. compact: KPIs + chart + events. annotate: numbered markers 1–5. */
export default function Console({ bot = "arb", compact = false, controls = false, annotate = false }) {
  const t = useT();
  const d = t.demo;
  const [running, setRunning] = useState(true);
  const sim = useSim(bot, { running, interval: compact ? 1300 : 1000, warm: 18 });
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, []);

  const win = sim.closed ? Math.round((sim.wins / sim.closed) * 100) : 0;
  const kpis = [[d.kpis[0], signed(sim.pnl), tone(sim.pnl)], [d.kpis[1], sim.trades, ""], [d.kpis[2], `${win}%`, ""], [d.kpis[3], running ? uptime(sim.started) : "--:--", ""]];
  const fills = bot === "arb" ? sim.events.filter((e) => e.kind === "fill") : sim.events.filter((e) => e.kind !== "block");
  const cols = bot === "arb" ? "grid-cols-[64px_1fr_52px_44px_56px]" : "grid-cols-[64px_88px_1fr_70px_56px]";

  return (
    <div className="grid gap-3 p-3 text-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className={cn("inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-medium uppercase tracking-wider", running ? "bg-yes/10 text-yes" : "bg-muted text-muted-foreground")}>
          <span className={cn("h-1.5 w-1.5 rounded-full", running ? "animate-pulsedot bg-yes" : "bg-muted-foreground")} />{running ? d.running : d.stopped}
        </span>
        <span className="font-display font-semibold">{d.tabs[bot]}</span>
        <Badge variant="secondary">{d.paper}</Badge>
        {controls && (
          <div className="ml-auto flex gap-1.5">
            <Button variant="outline" size="xs" onClick={sim.reset}><RotateCcw />{d.reset}</Button>
            <Button variant={running ? "outline" : "default"} size="xs" onClick={() => setRunning(!running)}>{running ? <Square /> : <Play />}{running ? d.stop : d.start}</Button>
          </div>
        )}
      </div>

      <div className="relative grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Anno n={1} on={annotate} />
        {kpis.map(([l, v, c]) => (
          <div key={l} className="rounded-2xl bg-muted/50 px-4 py-3">
            <div className="text-[11px] text-muted-foreground">{l}</div>
            <motion.div key={String(v)} initial={{ y: 6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.4, ease: EASE }} className={cn("mt-1 font-mono text-lg font-medium tabular", c)}>{v}</motion.div>
          </div>
        ))}
      </div>

      <div className="grid gap-2 md:grid-cols-[1.1fr_.9fr]">
        <Panel title={d.chart} n={2} annotate={annotate}>
          <Spark series={sim.series} className={compact ? "h-28" : "h-36"} positive={sim.pnl >= 0} />
        </Panel>
        <Panel title={d.log} n={3} annotate={annotate}>
          <ul className={cn("grid content-start overflow-hidden", compact ? "h-28" : "h-36")}>
            <AnimatePresence initial={false}>
              {sim.events.slice(0, compact ? 5 : 7).map((e) => (
                <motion.li key={e.id} layout initial={{ opacity: 0, x: -14, filter: "blur(4px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}
                  className="flex min-w-0 items-center gap-2 border-b border-dashed border-border py-1 font-mono text-[11px] last:border-0">
                  <span className="text-muted-foreground">{e.t}</span>
                  <span className={cn("min-w-0 flex-1 truncate", evTone[e.kind])}>{eventText(d, bot, e)}</span>
                  {e.pnl !== 0 && <span className={cn("font-medium", tone(e.pnl))}>{signed(e.pnl)}</span>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </Panel>
      </div>

      {!compact && (
        <div className="grid gap-2 md:grid-cols-[.85fr_1.15fr]">
          <Panel title={d.health} n={4} annotate={annotate}>
            <div className="font-mono text-[11px]">
              <div className="grid grid-cols-[1.3fr_.8fr_.6fr_1fr] gap-2 pb-1.5 text-muted-foreground">{d.healthCols.map((c) => <span key={c}>{c}</span>)}</div>
              {sim.health.map((h) => (
                <div key={h.name} className="grid grid-cols-[1.3fr_.8fr_.6fr_1fr] gap-2 border-t py-1.5">
                  <span>{h.name}</span><span className="text-muted-foreground">{h.pid}</span><span>{running ? `${h.ping}ms` : "--"}</span>
                  <span className={running ? "text-yes" : "text-muted-foreground"}>● {running ? d.active : d.stopped}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title={d.fills} n={5} annotate={annotate}>
            <div className="overflow-x-auto font-mono text-[11px]">
              <div className="min-w-[340px]">
                <div className={cn("grid gap-2 pb-1.5 text-muted-foreground", cols)}>{(bot === "arb" ? d.arbCols : d.copyCols).map((c) => <span key={c}>{c}</span>)}</div>
                {fills.slice(0, 5).map((e) => (bot === "arb"
                  ? <div key={e.id} className={cn("grid gap-2 border-t py-1.5", cols)}><span className="text-muted-foreground">{e.t}</span><span className="truncate">{e.market}</span><span>{e.sum.toFixed(2)}</span><span className="text-muted-foreground">{e.shares}</span><span className="text-yes">{signed(e.pnl)}</span></div>
                  : <div key={e.id} className={cn("grid gap-2 border-t py-1.5", cols)}><span className="text-muted-foreground">{e.t}</span><span className="truncate">{e.wallet}</span><span className="truncate">{e.market}</span><span>{d.actions[e.kind]} {e.side}</span><span className={tone(e.pnl)}>{e.pnl ? signed(e.pnl) : "·"}</span></div>))}
              </div>
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}
