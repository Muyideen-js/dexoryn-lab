import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Play, Square } from "@/components/icons";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import { api, errorText } from "../lib/api";
import { toast } from "../lib/ui";
import { cents, usePm, usd } from "../lib/pm";
import { PageHead, Pending, openWalletModal } from "./AppLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Skeleton } from "../components/ui/misc";
import { cn } from "@/lib/utils";

const CATS = ["crypto", "sports", "politics", "economy", "other"];
const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Arbitrage() {
  const { t } = useI18n();
  const a = t.app.arb;
  const { ent, startTrial } = useAuth();
  const [bot, setBot] = useState(null);
  const [cfg, setCfg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { api("/bots/arbitrage").then((d) => { setBot(d); setCfg(d.config); }).catch((e) => toast(errorText(t.app.errors, e))); }, []);
  const opps = usePm(cfg ? `/pm/markets?limit=60&minLiquidity=${cfg.minLiquidity}` : null, { every: 30_000, enabled: !!cfg });

  const fail = (e) => { if (e.code === "wallet_required") openWalletModal(); toast(errorText(t.app.errors, e)); };
  const save = async () => { try { const d = await api("/bots/arbitrage/config", { method: "PUT", body: cfg }); setCfg(d.config); setBot((b) => ({ ...b, saved: true })); toast(a.saved); } catch (e) { fail(e); } };
  const start = async () => {
    setBusy(true);
    try { await api("/bots/arbitrage/config", { method: "PUT", body: cfg }); await api("/bots/arbitrage/start", { method: "POST" }); setBot((b) => ({ ...b, running: true })); } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const stop = async () => { try { await api("/bots/arbitrage/stop", { method: "POST" }); setBot((b) => ({ ...b, running: false })); } catch (e) { fail(e); } };

  if (!bot || !cfg) return <div className="grid gap-4"><Skeleton className="h-9 w-64 rounded-md" /><Skeleton className="h-72 rounded-lg" /></div>;
  const rows = (opps.data || []).filter((m) => cfg.categories.includes(m.category) && m.pairEdge >= cfg.minEdge).slice(0, 12);

  return (
    <>
      <PageHead title={a.title} sub={a.sub}>
        <Button variant="outline" size="sm" onClick={save}>{a.save}</Button>
        {bot.running
          ? <Button variant="outline" size="sm" onClick={stop}><Square />{a.stop}</Button>
          : <Button size="sm" onClick={start} disabled={busy || !ent.arbitrage}><Play />{a.start}</Button>}
      </PageHead>
      {!ent.arbitrage && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-warn/30 bg-warn/[0.06] px-4 py-3 text-[13px]">
          <Lock className="h-4 w-4 text-warn" /><span className="flex-1 font-medium">{a.locked}</span>
          {!ent.trial.used
            ? <Button size="xs" onClick={() => startTrial().catch((e) => fail(e))}>{a.lockedCta}</Button>
            : <Button asChild size="xs"><Link to="/app/billing?plan=arb">{t.pricing.payCrypto}</Link></Button>}
        </div>
      )}
      {!bot.integrated && <Pending />}

      <div className="grid gap-4 lg:grid-cols-[340px_1fr] lg:items-start">
        <Card className="grid gap-5 p-5">
          <div className="text-[15px] font-semibold tracking-[-0.01em]">{a.config}</div>
          <div className="grid gap-2">
            <Label>{a.categories}</Label>
            <div className="flex flex-wrap gap-1.5">
              {CATS.map((c) => (
                <button key={c} onClick={() => setCfg({ ...cfg, categories: toggle(cfg.categories, c) })} className={cn("h-7 rounded-md border px-2.5 text-xs font-medium transition-colors duration-150", cfg.categories.includes(c) ? "border-foreground/30 bg-accent text-foreground" : "bg-background text-muted-foreground hover:text-foreground")}>{t.tools.cats[c]}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[["minEdge", a.minEdge, 0.1], ["maxPerMarket", a.maxPerMarket, 10], ["dailyLoss", a.dailyLoss, 10], ["minLiquidity", a.minLiquidity, 500]].map(([k, l, st]) => (
              <div key={k} className="grid gap-1.5"><Label htmlFor={k}>{l}</Label><Input id={k} className="font-mono" type="number" step={st} min="0" value={cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: e.target.value === "" ? "" : +e.target.value })} /></div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div><div className="text-[15px] font-semibold tracking-[-0.01em]">{a.opps}</div><p className="text-xs text-muted-foreground">{a.oppsSub}</p></div>
            <span className="inline-flex items-center gap-1.5 text-xs text-yes"><span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" />{t.common.live}</span>
          </div>
          <div className="overflow-x-auto rounded-md border">
            <div className="min-w-[520px]">
              <div className="grid grid-cols-[minmax(200px,2.4fr)_.7fr_.8fr_.9fr] gap-3 border-b bg-muted/50 px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{a.cols.map((c) => <span key={c}>{c}</span>)}</div>
              {rows.map((m) => (
                <a key={m.id} href={m.url} target="_blank" rel="noreferrer" className="grid grid-cols-[minmax(200px,2.4fr)_.7fr_.8fr_.9fr] items-center gap-3 border-b px-4 py-2.5 text-[13px] transition-colors duration-150 last:border-0 hover:bg-accent/60">
                  <span className="truncate">{m.question}</span><span className="font-mono text-xs">{cents(m.spread)}</span><span><span className="rounded-full bg-yes/10 px-2 py-0.5 font-mono text-xs font-medium text-yes">{m.pairEdge.toFixed(2)}%</span></span><span className="font-mono text-xs text-muted-foreground">{usd(m.liquidity)}</span>
                </a>
              ))}
              {opps.data && !rows.length && <div className="p-8 text-center text-sm text-muted-foreground">{t.tools.empty}</div>}
              {!opps.data && <div className="grid gap-2 p-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-11 rounded-xl" />)}</div>}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
