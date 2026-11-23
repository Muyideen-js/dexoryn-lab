import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Check, ExternalLink, Terminal, Wallet } from "@/components/icons";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import { api, errorText } from "../lib/api";
import { toast } from "../lib/ui";
import { PAID_PLANS, PLANS } from "../../shared/plans.js";
import { PageHead } from "./AppLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { cn } from "@/lib/utils";

export default function Billing() {
  const { t, lang } = useI18n();
  const b = t.app.billing;
  const s = t.pricing;
  const { ent, apply } = useAuth();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);
  const [devPayment, setDevPayment] = useState(null);
  const highlight = params.get("plan");

  const load = () => api("/billing").then(setData).catch((e) => toast(errorText(t.app.errors, e)));
  useEffect(() => {
    load();
    const st = params.get("status");
    if (st === "success") toast(b.success);
    if (st === "cancel") toast(b.cancel);
    if (st) setParams(highlight ? { plan: highlight } : {}, { replace: true });
  }, []);

  const pay = async (plan) => {
    setBusy(plan);
    try {
      const r = await api("/billing/checkout", { method: "POST", body: { plan } });
      if (r.url) { location.href = r.url; return; }
      if (r.dev) { setDevPayment({ id: r.paymentId, plan }); load(); }
    } catch (e) { toast(errorText(t.app.errors, e)); }
    setBusy(null);
  };
  const simulate = async () => {
    try { const me = await api(`/billing/dev/complete/${devPayment.id}`, { method: "POST" }); apply(me); setDevPayment(null); toast(b.devDone); load(); } catch (e) { toast(errorText(t.app.errors, e)); }
  };

  const date = (ms) => new Date(ms).toLocaleString(lang === "zh" ? "zh-CN" : "en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  const currentName = ent.plan ? s.plans[ent.plan.id].name : ent.trial.active ? b.trial : b.free;
  const endsAt = ent.plan ? ent.plan.expiresAt : ent.trial.active ? ent.trial.endsAt : null;
  const tone = (st) => (st === "finished" ? "yes" : ["failed", "expired", "refunded"].includes(st) ? "no" : "warn");

  return (
    <>
      <PageHead title={b.title} sub={b.sub} />
      <Card className="mb-8 flex flex-wrap items-center gap-x-10 gap-y-3 p-5">
        <div><div className="text-xs text-muted-foreground">{b.current}</div><div className="mt-1 text-xl font-semibold tracking-[-0.02em]">{currentName}</div></div>
        {endsAt && <div><div className="text-xs text-muted-foreground">{b.ends}</div><div className="mt-1.5 font-mono text-[13px]">{date(endsAt)}</div></div>}
        <div className="ml-auto max-w-xs font-mono text-[11px] leading-relaxed text-muted-foreground">{s.coins}</div>
      </Card>

      {data && data.devPayments && devPayment && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-primary/30 bg-primary/[0.06] px-4 py-3 text-[13px]">
          <Terminal className="h-4 w-4 text-primary" />
          <div className="flex-1"><div className="font-medium">{b.devTitle} · {s.plans[devPayment.plan].name}</div><div className="text-xs text-muted-foreground">{b.devNote}</div></div>
          <Button size="xs" onClick={simulate}>{b.devPay}</Button>
        </div>
      )}

      <h2 className="mb-3 text-[15px] font-semibold">{b.plans}</h2>
      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {PAID_PLANS.map((id) => {
          const p = PLANS[id];
          const active = ent.plan && ent.plan.id === id;
          return (
            <Card key={id} className={cn("flex flex-col gap-3 p-5 hover:border-foreground/20", (highlight === id || (!highlight && p.popular)) && "border-primary/60 shadow-[0_0_0_1px_hsl(var(--primary)/0.4)]")}>
              <div className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">{s.plans[id].name}{active && <Badge variant="yes">{s.current}</Badge>}</div>
              <p className="text-xs text-muted-foreground">{s.plans[id].d}</p>
              <div className="flex items-baseline gap-1.5"><span className="text-3xl font-semibold tracking-[-0.03em] tabular">${p.price}</span><span className="text-xs text-muted-foreground">{s.perMonth}</span>{p.was && <s className="text-xs text-muted-foreground">${p.was}</s>}</div>
              <ul className="grid gap-1.5 text-xs text-muted-foreground">{s.plans[id].f.map((x) => <li key={x} className="flex gap-2"><Check className="h-3.5 w-3.5 shrink-0 text-yes" />{x}</li>)}</ul>
              <Button className="mt-auto" disabled={!!busy} onClick={() => pay(id)}><Wallet />{busy === id ? b.paying : b.pay}</Button>
            </Card>
          );
        })}
      </div>

      <Card className="p-5">
        <div className="mb-4 text-[15px] font-semibold tracking-[-0.01em]">{b.history}</div>
        {!data || !data.payments.length ? <p className="text-sm text-muted-foreground">{b.historyEmpty}</p> : (
          <div className="overflow-x-auto rounded-md border">
            <div className="min-w-[560px]">
              <div className="grid grid-cols-[1.3fr_1fr_1fr_1.6fr] gap-3 border-b bg-muted/50 px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{b.cols.map((c) => <span key={c}>{c}</span>)}</div>
              {data.payments.map((p) => (
                <div key={p.id} className="grid grid-cols-[1.3fr_1fr_1fr_1.6fr] items-center gap-3 border-b px-4 py-2.5 text-[13px] transition-colors duration-150 last:border-0 hover:bg-accent/60">
                  <span className="font-mono text-xs text-muted-foreground">{date(p.createdAt)}</span>
                  <span>{s.plans[p.plan].name}</span>
                  <span className="font-mono text-xs">${p.amount}{p.payCurrency ? ` · ${p.payCurrency.toUpperCase()}` : ""}</span>
                  <span className="flex items-center gap-2"><Badge variant={tone(p.status)}>{b.status[p.status] || p.status}</Badge>{p.url && <a className="inline-flex items-center gap-1 text-xs text-primary hover:underline" href={p.url}>{b.continue}<ExternalLink className="h-3 w-3" /></a>}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
    </>
  );
}
