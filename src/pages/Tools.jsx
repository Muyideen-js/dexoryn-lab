import { useId, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, Calculator, Check, Copy, Gauge, Info, RefreshCw, Search, TrendingUp, X } from "@/components/icons";
import { useI18n } from "../i18n";
import { EASE, SplitHeading, fmt } from "../lib/ui";
import { cents, timeAgo, useAgo, usePm, usd } from "../lib/pm";
import { isAddress, shortAddr } from "../lib/wallet";
import { useAuth } from "../lib/auth";
import { CtaBand } from "../components/Blocks";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Skeleton, Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/misc";
import { cn } from "@/lib/utils";

const TABS = ["scanner", "events", "whales", "leaderboard", "wallet", "calc"];
const CATS = ["all", "crypto", "sports", "politics", "economy", "other"];

function Status({ q, tt }) {
  const ago = useAgo(q.at);
  if (q.loading && !q.data) return <span className="text-xs text-muted-foreground">{tt.loading}</span>;
  if (q.error && !q.data) return <span className="flex items-center gap-2 text-xs text-no">{tt.error}<Button size="xs" variant="outline" onClick={q.reload}><RefreshCw />{tt.retry}</Button></span>;
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-yes"><span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" />{tt.live} · {tt.updated(ago)}</span>;
}

const Thumb = ({ src }) => (src ? <img className="h-8 w-8 shrink-0 rounded-xl bg-muted object-cover" src={src} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} /> : <span className="h-8 w-8 shrink-0 rounded-xl bg-muted" />);

function Chips({ value, options, onChange, labels }) {
  const id = useId();
  return (
    <div className="flex flex-wrap gap-1 rounded-full bg-muted/70 p-1">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={cn("relative h-8 rounded-full px-3.5 text-xs font-medium transition-colors duration-300", value === o ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
          {value === o && <motion.span layoutId={`chip-${id}`} className="absolute inset-0 rounded-full bg-card shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <span className="relative">{labels ? labels[o] : o}</span>
        </button>
      ))}
    </div>
  );
}

const PanelHead = ({ title, sub, right }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
    <div><h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2><p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{sub}</p></div>
    {right}
  </div>
);

/** Simple data table: cols = header labels, grid = tailwind grid template. */
function Table({ cols, grid, minW = "min-w-[720px]", children, empty, loading }) {
  return (
    <div className="overflow-x-auto rounded-2xl border" data-lenis-prevent-wheel>
      <div className={minW}>
        <div className={cn("grid gap-3 border-b bg-muted/50 px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground", grid)}>{cols.map((c, i) => <span key={i}>{c}</span>)}</div>
        {children}
        {loading && <div className="grid gap-2 p-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-11 rounded-xl" />)}</div>}
        {empty && <div className="p-8 text-center text-sm text-muted-foreground">{empty}</div>}
      </div>
    </div>
  );
}
const rowCls = (grid) => cn("grid items-center gap-3 border-b px-4 py-3 text-sm last:border-0 transition-colors duration-300 hover:bg-accent", grid);
const Note = ({ children }) => <p className="mt-4 flex gap-2 rounded-2xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />{children}</p>;

function Scanner({ tt }) {
  const s = tt.scanner;
  const [cat, setCat] = useState("all");
  const [minLiq, setMinLiq] = useState(5000);
  const q = usePm(`/pm/markets?limit=40&minLiquidity=${minLiq}${cat === "all" ? "" : `&category=${cat}`}`, { every: 30_000 });
  const grid = "grid-cols-[minmax(220px,2.6fr)_1.1fr_.7fr_.9fr_.9fr_.9fr]";
  return (
    <>
      <PanelHead title={s.title} sub={s.sub} right={<Status q={q} tt={tt} />} />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Chips value={cat} options={CATS} onChange={setCat} labels={tt.cats} />
        <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">{s.minLiq}
          <select value={minLiq} onChange={(e) => setMinLiq(+e.target.value)} className="h-9 rounded-full border bg-card px-3 text-xs text-foreground shadow-soft">{[0, 1000, 5000, 25000, 100000].map((v) => <option key={v} value={v}>{v ? usd(v) : "–"}</option>)}</select>
        </label>
      </div>
      <Table cols={s.cols} grid={grid} loading={!q.data} empty={q.data && !q.data.length ? tt.empty : null}>
        {(q.data || []).map((m) => (
          <a key={m.id} href={m.url} target="_blank" rel="noreferrer" className={rowCls(grid)}>
            <span className="flex min-w-0 items-center gap-2.5"><Thumb src={m.icon} /><span className="truncate">{m.question}</span></span>
            <span className="font-mono text-xs"><span className="text-yes">{cents(m.bid)}</span> / <span className="text-no">{cents(m.ask)}</span></span>
            <span className="font-mono text-xs">{cents(m.spread)}</span>
            <span className={cn("font-mono text-xs", m.pairEdge >= 2 && "text-yes")}>{m.pairEdge.toFixed(2)}%</span>
            <span className="font-mono text-xs text-muted-foreground">{usd(m.liquidity)}</span>
            <span className="font-mono text-xs text-muted-foreground">{usd(m.volume24h)}</span>
          </a>
        ))}
      </Table>
      <Note>{s.note}</Note>
    </>
  );
}

function Events({ tt }) {
  const s = tt.events;
  const q = usePm("/pm/events?limit=40", { every: 30_000 });
  const grid = "grid-cols-[minmax(220px,2.6fr)_.7fr_1fr_1.6fr_.9fr]";
  return (
    <>
      <PanelHead title={s.title} sub={s.sub} right={<Status q={q} tt={tt} />} />
      <Table cols={s.cols} grid={grid} loading={!q.data} empty={q.data && !q.data.length ? tt.empty : null}>
        {(q.data || []).map((e) => (
          <a key={e.id} href={e.url} target="_blank" rel="noreferrer" className={rowCls(grid)}>
            <span className="flex min-w-0 items-center gap-2.5"><Thumb src={e.icon} /><span className="truncate">{e.title}</span></span>
            <span className="font-mono text-xs text-muted-foreground">{e.outcomes}</span>
            <span className="font-mono text-xs">${e.sumAsk.toFixed(3)}</span>
            <span>
              {e.gap > 0 && e.complete && <Badge variant="yes">+{e.gap.toFixed(2)}% · {s.arb}</Badge>}
              {e.gap > 0 && !e.complete && <Tooltip><TooltipTrigger asChild><span><Badge variant="warn">{e.gap.toFixed(2)}% · {s.incomplete}</Badge></span></TooltipTrigger><TooltipContent>{s.incompleteTip}</TooltipContent></Tooltip>}
              {e.gap <= 0 && <span className="font-mono text-xs text-muted-foreground">{e.gap.toFixed(2)}%</span>}
            </span>
            <span className="font-mono text-xs text-muted-foreground">{usd(e.volume24h)}</span>
          </a>
        ))}
      </Table>
      <Note>{s.note}</Note>
    </>
  );
}

function Whales({ tt, lang }) {
  const s = tt.whales;
  const [min, setMin] = useState(1000);
  const q = usePm(`/pm/whales?min=${min}`, { every: 15_000 });
  const grid = "grid-cols-[.8fr_1.1fr_.6fr_.9fr_minmax(200px,2.2fr)_.8fr]";
  return (
    <>
      <PanelHead title={s.title} sub={s.sub} right={<Status q={q} tt={tt} />} />
      <div className="mb-3 flex items-center gap-3"><span className="text-xs text-muted-foreground">{s.min}</span><Chips value={min} options={[1000, 5000, 10000, 50000]} onChange={setMin} labels={{ 1000: "$1K", 5000: "$5K", 10000: "$10K", 50000: "$50K" }} /></div>
      <Table cols={s.cols} grid={grid} minW="min-w-[820px]" loading={!q.data} empty={q.data && !q.data.length ? tt.empty : null}>
        {(q.data || []).map((w, i) => (
          <a key={`${w.tx}-${i}`} href={w.url} target="_blank" rel="noreferrer" className={rowCls(grid)}>
            <span className="text-xs text-muted-foreground">{timeAgo(w.ts, lang)}</span>
            <span className="truncate">{w.name || shortAddr(w.wallet)}</span>
            <span><Badge variant={w.side === "BUY" ? "yes" : "no"}>{w.side === "BUY" ? (lang === "zh" ? "买入" : "Buy") : (lang === "zh" ? "卖出" : "Sell")}</Badge></span>
            <span className="truncate text-xs">{w.outcome}</span>
            <span className="flex min-w-0 items-center gap-2.5"><Thumb src={w.icon} /><span className="truncate">{w.title}</span></span>
            <span className="font-mono text-xs">{usd(w.usdc)}</span>
          </a>
        ))}
      </Table>
    </>
  );
}

function Leaderboard({ tt, onLookup }) {
  const s = tt.leaderboard;
  const { user } = useAuth();
  const [period, setPeriod] = useState("week");
  const q = usePm(`/pm/leaderboard?period=${period}&limit=30`, { every: 120_000 });
  const copyHref = (w) => (user ? `/app/copy?wallet=${w}` : `/signup?next=${encodeURIComponent(`/app/copy?wallet=${w}`)}`);
  const grid = "grid-cols-[40px_minmax(150px,2fr)_1fr_1fr_150px]";
  return (
    <>
      <PanelHead title={s.title} sub={s.sub} right={<Status q={q} tt={tt} />} />
      <div className="mb-3"><Chips value={period} options={["day", "week", "month", "all"]} onChange={setPeriod} labels={s.periods} /></div>
      <Table cols={s.cols} grid={grid} minW="min-w-[620px]" loading={!q.data}>
        {(q.data || []).map((r) => (
          <div key={r.wallet} className={rowCls(grid)}>
            <span className="font-mono text-xs text-muted-foreground">{r.rank}</span>
            <span className="min-w-0"><span className="block truncate font-medium">{r.name || shortAddr(r.wallet)}</span><span className="font-mono text-[11px] text-muted-foreground">{shortAddr(r.wallet)}</span></span>
            <span className={cn("font-mono text-xs", r.pnl >= 0 ? "text-yes" : "text-no")}>{usd(r.pnl)}</span>
            <span className="font-mono text-xs text-muted-foreground">{usd(r.volume)}</span>
            <span className="flex justify-end gap-1.5">
              <Button size="xs" variant="ghost" onClick={() => onLookup(r.wallet)}>{tt.open}</Button>
              <Button asChild size="xs" variant="outline"><Link to={copyHref(r.wallet)}><Copy />{tt.copy}</Link></Button>
            </span>
          </div>
        ))}
      </Table>
    </>
  );
}

function WalletLookup({ tt, initial, lang }) {
  const s = tt.wallet;
  const { user } = useAuth();
  const [input, setInput] = useState(initial || "");
  const [addr, setAddr] = useState(isAddress(initial) ? initial : "");
  const q = usePm(addr ? `/pm/wallet/${addr}` : null, { every: 60_000, enabled: !!addr });
  const d = q.data;
  const grid = "grid-cols-[minmax(200px,2.4fr)_.9fr_.6fr_.6fr_.8fr_.8fr]";
  return (
    <>
      <PanelHead title={s.title} sub={s.sub} right={addr ? <Status q={q} tt={tt} /> : null} />
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (isAddress(input)) setAddr(input.trim().toLowerCase()); }}>
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={s.placeholder} spellCheck="false" className="font-mono" />
        <Button type="submit" disabled={!isAddress(input)}><Search />{s.search}</Button>
      </form>
      {input && !isAddress(input) && <p className="mt-2 text-xs text-no">{s.invalid}</p>}
      {addr && d && (
        <div className="mt-4 grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card className="p-5"><div className="text-xs text-muted-foreground">{s.value}</div><div className="mt-2 font-display text-3xl font-semibold tracking-tight">{usd(d.value)}</div></Card>
            <Card className="p-5"><div className="text-xs text-muted-foreground">{s.openPnl}</div><div className={cn("mt-2 font-display text-3xl font-semibold tracking-tight", d.openPnl >= 0 ? "text-yes" : "text-no")}>{usd(d.openPnl)}</div></Card>
            <Card className="flex flex-col justify-between gap-2 p-5">
              <div className="font-mono text-xs text-muted-foreground">{shortAddr(d.address)}</div>
              <Button asChild size="sm"><Link to={user ? `/app/copy?wallet=${d.address}` : `/signup?next=${encodeURIComponent(`/app/copy?wallet=${d.address}`)}`}><Copy />{s.copyThis}</Link></Button>
            </Card>
          </div>
          <div>
            <div className="mb-2 text-sm font-medium">{s.positions}</div>
            <Table cols={s.cols} grid={grid} empty={!d.positions.length ? s.none : null}>
              {d.positions.map((p, i) => (
                <a key={i} href={p.url || "#"} target="_blank" rel="noreferrer" className={rowCls(grid)}>
                  <span className="truncate">{p.title}</span><span className="truncate text-xs">{p.outcome}</span>
                  <span className="font-mono text-xs text-muted-foreground">{cents(p.avgPrice)}</span><span className="font-mono text-xs">{cents(p.price)}</span>
                  <span className="font-mono text-xs">{usd(p.value)}</span><span className={cn("font-mono text-xs", p.pnl >= 0 ? "text-yes" : "text-no")}>{usd(p.pnl)}</span>
                </a>
              ))}
            </Table>
          </div>
          {d.activity.length > 0 && (
            <div>
              <div className="mb-2 text-sm font-medium">{s.activity}</div>
              <Card>
                {d.activity.map((a, i) => (
                  <div key={i} className="grid grid-cols-[80px_auto_1fr_auto] items-center gap-3 border-b px-3 py-2 text-sm last:border-0">
                    <span className="text-xs text-muted-foreground">{timeAgo(a.ts, lang)}</span>
                    <Badge variant={a.side === "BUY" ? "yes" : "no"}>{a.side || a.type}</Badge>
                    <span className="truncate">{a.title}</span>
                    <span className="font-mono text-xs">{usd(a.usdc)}</span>
                  </div>
                ))}
              </Card>
            </div>
          )}
        </div>
      )}
    </>
  );
}

// ── Calculators ─────────────────────────────────────────────
function Num({ label, value, onChange, suffix, step = "any" }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex h-11 items-center gap-2 rounded-xl border border-input bg-card px-3.5 transition-[border-color,box-shadow] duration-300 hover:border-foreground/20 focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/15">
        <input type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)} className="w-0 min-w-0 flex-1 bg-transparent font-mono text-sm outline-none" />
        {suffix && <span className="text-xs text-muted-foreground">{suffix}</span>}
      </div>
    </label>
  );
}
const Out = ({ label, value, tone = "", big = false }) => (
  <div className={cn("rounded-2xl bg-muted/50 p-3.5 transition-colors duration-300", big && "col-span-2 bg-gradient-to-br from-primary/[0.08] to-violet-500/[0.08]")}>
    <div className="text-[11px] text-muted-foreground">{label}</div>
    <motion.div key={value} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE }} className={cn("mt-1 truncate font-medium", big ? "font-display text-2xl tracking-tight" : "font-mono text-sm", tone)}>{value}</motion.div>
  </div>
);
const CalcCard = ({ icon: I, title, children }) => (
  <Card className="grid content-start gap-5 p-6">
    <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 text-primary"><I className="h-4 w-4" /></span><h3 className="font-display text-lg font-semibold tracking-tight">{title}</h3></div>
    {children}
  </Card>
);

function PairCalc({ c }) {
  const [v, set] = useState({ yes: "0.47", no: "0.50", shares: "200", fee: "0" });
  const u = (k) => (x) => set({ ...v, [k]: x });
  const Y = +v.yes, N = +v.no, S = +v.shares, f = +v.fee / 100;
  const cost = (Y + N) * S * (1 + f), profit = S - cost, ok = profit > 0;
  return (
    <CalcCard icon={ArrowLeftRight} title={c.t}>
      <div className="grid grid-cols-2 gap-3"><Num label={c.yes} value={v.yes} onChange={u("yes")} suffix="$" step="0.01" /><Num label={c.no} value={v.no} onChange={u("no")} suffix="$" step="0.01" /><Num label={c.shares} value={v.shares} onChange={u("shares")} /><Num label={c.fee} value={v.fee} onChange={u("fee")} suffix="%" /></div>
      <div className="grid grid-cols-2 gap-2">
        <Out big label={c.profit} value={`${profit >= 0 ? "+" : "−"}$${fmt(Math.abs(profit))}`} tone={ok ? "text-yes" : "text-no"} />
        <Out label={c.cost} value={`$${fmt(cost)}`} /><Out label={c.payout} value={`$${fmt(S)}`} />
        <Out label={c.roi} value={`${fmt((profit / cost) * 100)}%`} tone={ok ? "text-yes" : "text-no"} />
      </div>
      <Badge variant={ok ? "yes" : "no"} className="justify-self-start">{ok ? <Check /> : <X />}{ok ? c.good : c.bad}</Badge>
    </CalcCard>
  );
}

function PayCalc({ c }) {
  const [v, set] = useState({ price: "0.42", stake: "50" });
  const u = (k) => (x) => set({ ...v, [k]: x });
  const P = +v.price, K = +v.stake, shares = P > 0 ? K / P : NaN, profit = shares - K;
  return (
    <CalcCard icon={TrendingUp} title={c.t}>
      <div className="grid grid-cols-2 gap-3"><Num label={c.price} value={v.price} onChange={u("price")} suffix="$" step="0.01" /><Num label={c.stake} value={v.stake} onChange={u("stake")} suffix="USDC" /></div>
      <div className="grid grid-cols-2 gap-2">
        <Out big label={c.win} value={`$${fmt(shares)}`} tone="text-yes" />
        <Out label={c.shares} value={fmt(shares)} /><Out label={c.profit} value={`+$${fmt(profit)}`} tone="text-yes" />
        <Out label={c.implied} value={`${fmt(P * 100, 1)}%`} /><Out label={c.roi} value={`${fmt((profit / K) * 100)}%`} />
      </div>
    </CalcCard>
  );
}

// Kelly for a binary share bought at price P with win probability q: f* = (q − P) / (1 − P)
function EvCalc({ c }) {
  const [v, set] = useState({ price: "0.42", you: "55", bank: "1000" });
  const u = (k) => (x) => set({ ...v, [k]: x });
  const P = +v.price, q = +v.you / 100, B = +v.bank;
  const edge = (q - P) * 100, ev = P > 0 ? q / P - 1 : NaN, kelly = P < 1 ? Math.max(0, (q - P) / (1 - P)) : 0;
  return (
    <CalcCard icon={Gauge} title={c.t}>
      <div className="grid grid-cols-3 gap-3"><Num label={c.price} value={v.price} onChange={u("price")} suffix="$" step="0.01" /><Num label={c.you} value={v.you} onChange={u("you")} suffix="%" /><Num label={c.bankroll} value={v.bank} onChange={u("bank")} suffix="USDC" /></div>
      <div className="grid grid-cols-2 gap-2">
        <Out big label={c.half} value={`$${fmt((B * kelly) / 2)}`} tone={kelly > 0 ? "text-yes" : ""} />
        <Out label={c.edge} value={`${edge >= 0 ? "+" : ""}${fmt(edge, 1)} pts`} tone={edge >= 0 ? "text-yes" : "text-no"} />
        <Out label={c.evPer} value={`${ev >= 0 ? "+" : "−"}$${fmt(Math.abs(ev), 3)}`} tone={ev >= 0 ? "text-yes" : "text-no"} />
        <Out label={c.kelly} value={`$${fmt(B * kelly)}`} />
      </div>
      <p className="text-xs text-muted-foreground">{c.note}</p>
    </CalcCard>
  );
}

// Starting settings by risk profile (% of balance; gap in %)
const PROFILES = { safe: { mpm: 3, dl: 1.5, gap: 3, pw: 10, pt: 10, stop: 15 }, mid: { mpm: 5, dl: 3, gap: 2, pw: 20, pt: 15, stop: 25 }, bold: { mpm: 8, dl: 5, gap: 1.5, pw: 30, pt: 20, stop: 35 } };
export function MoneyCalc({ c }) {
  const [bal, setBal] = useState("2000");
  const [prof, setProf] = useState("mid");
  const B = Math.max(0, +bal || 0), p = PROFILES[prof], per = (B * p.pw) / 100;
  const rows = [[c.out.maxPerMarket, `$${fmt((B * p.mpm) / 100)}`], [c.out.dailyLoss, `$${fmt((B * p.dl) / 100)}`], [c.out.minEdge, `${p.gap}%`], [c.out.perWallet, `$${fmt(per)}`], [c.out.perTrade, `$${fmt((per * p.pt) / 100)}`], [c.out.stop, `${p.stop}%`]];
  return (
    <CalcCard icon={Calculator} title={c.t}>
      <Num label={c.balance} value={bal} onChange={setBal} suffix="USDC" />
      <Tabs value={prof} onValueChange={setProf}><TabsList className="grid w-full grid-cols-3">{Object.keys(PROFILES).map((k) => <TabsTrigger key={k} value={k}>{c.profiles[k]}</TabsTrigger>)}</TabsList></Tabs>
      <div className="grid grid-cols-2 gap-2">{rows.map(([l, v]) => <Out key={l} label={l} value={v} />)}</div>
    </CalcCard>
  );
}

function Calculators({ tt }) {
  const c = tt.calc;
  return <div className="grid gap-4 lg:grid-cols-2"><PairCalc c={c.pair} /><PayCalc c={c.pay} /><EvCalc c={c.ev} /><MoneyCalc c={c.mm} /></div>;
}

export default function Tools() {
  const { t, lang } = useI18n();
  const tt = t.tools;
  const [params, setParams] = useSearchParams();
  const tab = TABS.includes(params.get("tab")) ? params.get("tab") : "scanner";
  const lookup = params.get("address") || "";
  const go = (k, extra = {}) => setParams({ tab: k, ...extra }, { replace: true });

  return (
    <main className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60vh] overflow-hidden">
        <div className="bg-grid absolute inset-0" />
      </div>
      <div className="container pb-8 pt-32">
        <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }} className="eyebrow"><span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" />{tt.label} · {tt.live}</motion.span>
        <SplitHeading onMount as="h1" text={t.ed.tools} delay={0.35} className="mt-5 max-w-4xl text-balance font-display text-[clamp(2rem,4.4vw,3.25rem)] font-semibold leading-[0.98] tracking-[-0.045em]" />
        <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: EASE, delay: 0.65 }} className="mb-10 mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground">{tt.sub}</motion.p>
        <Tabs value={tab} onValueChange={(k) => go(k)}>
          <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
            <TabsList>{TABS.map((k) => <TabsTrigger key={k} value={k}>{tt.tabs[k]}</TabsTrigger>)}</TabsList>
          </div>
        </Tabs>
        <AnimatePresence mode="wait">
          <motion.div key={tab + lookup} initial={{ opacity: 0, y: 24, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -10, filter: "blur(6px)" }} transition={{ duration: 0.45, ease: EASE }} className="mt-6">
            {tab === "calc" ? <Calculators tt={tt} /> : (
              <Card className="p-5 md:p-7">
                {tab === "scanner" && <Scanner tt={tt} />}
                {tab === "events" && <Events tt={tt} />}
                {tab === "whales" && <Whales tt={tt} lang={lang} />}
                {tab === "leaderboard" && <Leaderboard tt={tt} onLookup={(w) => go("wallet", { address: w })} />}
                {tab === "wallet" && <WalletLookup tt={tt} initial={lookup} lang={lang} />}
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <CtaBand />
    </main>
  );
}
