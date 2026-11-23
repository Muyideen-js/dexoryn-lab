import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Copy, Eye, Play, Plus, Square, Wallet } from "@/components/icons";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import { api, errorText } from "../lib/api";
import { toast } from "../lib/ui";
import { usePm, usd } from "../lib/pm";
import { isAddress, shortAddr } from "../lib/wallet";
import { PageHead, Pending, openWalletModal } from "./AppLayout";
import { Card } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Skeleton } from "../components/ui/misc";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import WalletAvatar from "../components/WalletAvatar";
import { cn } from "@/lib/utils";

function FollowModal({ initial, onClose, onSave, c, t }) {
  const editing = !!initial.id;
  const [f, setF] = useState({ wallet: initial.wallet || "", label: initial.label || "", budget: initial.budget ?? 100, maxPerTrade: initial.maxPerTrade ?? 20, stopLoss: initial.stopLoss ?? 25 });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = isAddress(f.wallet);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{editing ? c.edit : c.add}</DialogTitle><DialogDescription className="font-mono">{f.wallet ? shortAddr(f.wallet) : " "}</DialogDescription></DialogHeader>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (ok) onSave(f); }}>
          <div className="grid gap-1.5"><Label>{c.address}</Label><Input className="font-mono" value={f.wallet} onChange={set("wallet")} disabled={editing} placeholder="0x…" spellCheck="false" /></div>
          <div className="grid gap-1.5"><Label>{c.label}</Label><Input value={f.label} onChange={set("label")} maxLength={40} /></div>
          <div className="grid grid-cols-3 gap-3">
            <div className="grid gap-1.5"><Label>{c.budget}</Label><Input className="font-mono" type="number" min="1" value={f.budget} onChange={set("budget")} /></div>
            <div className="grid gap-1.5"><Label>{c.maxPerTrade}</Label><Input className="font-mono" type="number" min="1" value={f.maxPerTrade} onChange={set("maxPerTrade")} /></div>
            <div className="grid gap-1.5"><Label>{c.stopLoss}</Label><Input className="font-mono" type="number" min="1" max="100" value={f.stopLoss} onChange={set("stopLoss")} /></div>
          </div>
          <DialogFooter className="mt-2"><Button type="button" variant="outline" onClick={onClose}>{c.cancel}</Button><Button type="submit" disabled={!ok}>{editing ? t.app.settings.save : c.confirm}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function CopyTrading() {
  const { t } = useI18n();
  const c = t.app.copy;
  const { ent } = useAuth();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [modal, setModal] = useState(null);
  const leaders = usePm("/pm/leaderboard?period=week&limit=15", { every: 120_000 });

  const fail = (e) => { if (e.code === "wallet_required") openWalletModal(); toast(errorText(t.app.errors, e)); };
  const load = () => api("/bots/copy").then(setData).catch(fail);
  useEffect(() => { load(); }, [ent.copyLimit]);
  // /app/copy?wallet=0x… (from the leaderboard or wallet lookup) opens the add dialog prefilled
  useEffect(() => {
    const w = params.get("wallet");
    if (w && isAddress(w)) { setModal({ wallet: w }); setParams({}, { replace: true }); }
  }, []);

  const save = async (f) => {
    try {
      const body = { label: f.label, budget: +f.budget, maxPerTrade: +f.maxPerTrade, stopLoss: +f.stopLoss };
      const d = modal.id ? await api(`/bots/copy/follows/${modal.id}`, { method: "PATCH", body }) : await api("/bots/copy/follows", { method: "POST", body: { ...body, wallet: f.wallet.trim() } });
      setData((x) => ({ ...x, follows: d.follows }));
      setModal(null);
    } catch (e) { fail(e); }
  };
  const remove = async (id) => { try { const d = await api(`/bots/copy/follows/${id}`, { method: "DELETE" }); setData((x) => ({ ...x, follows: d.follows })); } catch (e) { fail(e); } };
  const start = async () => { try { await api("/bots/copy/start", { method: "POST" }); setData((x) => ({ ...x, running: true })); } catch (e) { fail(e); } };
  const stop = async () => { try { await api("/bots/copy/stop", { method: "POST", body: {} }); setData((x) => ({ ...x, running: false })); } catch (e) { fail(e); } };

  if (!data) return <div className="grid gap-4"><Skeleton className="h-9 w-64 rounded-md" /><Skeleton className="h-72 rounded-lg" /></div>;
  const following = new Set(data.follows.map((f) => f.wallet));
  const full = data.follows.length >= data.limit;

  return (
    <>
      <PageHead title={c.title} sub={c.sub}>
        <Button variant="outline" size="sm" onClick={() => setModal({})} disabled={full}><Plus />{c.add}</Button>
        {data.running ? <Button variant="outline" size="sm" onClick={stop}><Square />{c.stop}</Button> : <Button size="sm" onClick={start}><Play />{c.start}</Button>}
      </PageHead>
      {!data.integrated && <Pending />}
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border bg-card px-4 py-3 text-[13px]">
        <Copy className="h-4 w-4 text-muted-foreground" />
        <span className="flex-1"><span className="font-mono font-medium">{c.limit(data.follows.length, data.limit)}</span>{data.limit === 1 && <span className="text-muted-foreground"> · {c.freeNote}</span>}</span>
        {data.limit === 1 && <Button asChild size="xs"><Link to="/app/billing?plan=copy">{t.app.overview.upgrade}</Link></Button>}
      </div>

      <Card className="mb-6 p-5">
        <div className="mb-4 text-[15px] font-semibold tracking-[-0.01em]">{c.mine}</div>
        {data.follows.length === 0 ? <p className="text-sm text-muted-foreground">{c.mineEmpty}</p> : (
          <div className="grid gap-2">
            {data.follows.map((f) => (
              <div key={f.id} className={cn("flex flex-wrap items-center gap-3 rounded-md border px-4 py-3 transition-colors duration-150 hover:bg-accent/40", f.paused && "opacity-60")}>
                <WalletAvatar wallet={f.wallet} size={32} />
                <div className="min-w-0 flex-1"><div className="truncate font-mono text-sm font-medium">{f.label || shortAddr(f.wallet)}</div><div className="font-mono text-xs text-muted-foreground">{f.label ? shortAddr(f.wallet) : ""}{f.paused ? ` · ${c.paused}` : ""}</div></div>
                <div className="flex flex-wrap gap-4 font-mono text-xs text-muted-foreground"><span>{c.budget} <b className="text-foreground">${f.budget}</b></span><span>{c.maxPerTrade} <b className="text-foreground">${f.maxPerTrade}</b></span><span>{c.stopLoss} <b className="text-foreground">{f.stopLoss}%</b></span></div>
                <div className="flex gap-1.5">
                  <Button asChild size="xs" variant="ghost"><Link to={`/tools?tab=wallet&address=${f.wallet}`}><Eye /></Link></Button>
                  <Button size="xs" variant="outline" onClick={() => setModal(f)}>{c.edit}</Button>
                  <Button size="xs" variant="outline" onClick={() => remove(f.id)}>{c.remove}</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><div className="text-[15px] font-semibold tracking-[-0.01em]">{c.leaders}</div><p className="text-xs text-muted-foreground">{c.leadersSub}</p></div>
          <span className="inline-flex items-center gap-1.5 text-xs text-yes"><span className="h-1.5 w-1.5 animate-pulsedot rounded-full bg-yes" />{t.common.live}</span>
        </div>
        <div className="overflow-x-auto rounded-md border">
          <div className="min-w-[520px]">
            <div className="grid grid-cols-[40px_minmax(150px,2fr)_1fr_1fr_100px] gap-3 border-b bg-muted/50 px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{t.tools.leaderboard.cols.map((x, i) => <span key={i}>{x}</span>)}</div>
            {(leaders.data || []).map((r) => (
              <div key={r.wallet} className="grid grid-cols-[40px_minmax(150px,2fr)_1fr_1fr_100px] items-center gap-3 border-b px-4 py-2.5 text-[13px] transition-colors duration-150 last:border-0 hover:bg-accent/60">
                <span className={cn("font-mono text-xs font-medium", r.rank <= 3 ? "text-primary" : "text-muted-foreground")}>{r.rank}</span>
                <span className="flex min-w-0 items-center gap-2.5"><WalletAvatar wallet={r.wallet} size={28} /><span className="truncate font-medium">{r.name || shortAddr(r.wallet)}</span></span>
                <span className="font-mono text-xs text-yes">{usd(r.pnl)}</span>
                <span className="font-mono text-xs text-muted-foreground">{usd(r.volume)}</span>
                <span className="flex justify-end">{following.has(r.wallet) ? <Badge>{c.following}</Badge> : <Button size="xs" variant="outline" disabled={full} onClick={() => setModal({ wallet: r.wallet, label: r.name || "" })}><Copy />{c.follow}</Button>}</span>
              </div>
            ))}
            {!leaders.data && <div className="grid gap-2 p-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-11 rounded-xl" />)}</div>}
          </div>
        </div>
      </Card>

      {modal && <FollowModal initial={modal} c={c} t={t} onClose={() => setModal(null)} onSave={save} />}
    </>
  );
}
