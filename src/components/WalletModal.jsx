// Connect / manage the user's Polymarket trading account.
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, RefreshCw } from "@/components/icons";
import { useT } from "../i18n";
import { useAuth } from "../lib/auth";
import { EASE, fmt, toast } from "../lib/ui";
import { errorText } from "../lib/api";
import { isAddress, shortAddr } from "../lib/wallet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { LogoMark } from "./Logo";
import { cn } from "@/lib/utils";

const isKey = (k) => /^(0x)?[0-9a-fA-F]{64}$/.test(String(k).trim());

function Connected({ pm, onOther, onClose }) {
  const t = useT();
  const p = t.app.pm;
  const { refreshPm, disconnectPm } = useAuth();
  const [busy, setBusy] = useState(null);
  const typeName = (p.types.find(([v]) => Number(v) === pm.sigType) || [])[1];
  const act = async (k, fn, ok) => { setBusy(k); try { await fn(); if (ok) toast(ok); } catch (e) { toast(errorText(t.app.errors, e)); } finally { setBusy(null); } };
  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <div className="flex items-center gap-2 border-b bg-yes/[0.07] px-4 py-2.5 text-[13px] font-medium text-yes"><Check className="h-3.5 w-3.5" />{p.done}</div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2.5 px-4 py-3.5 text-[13px]">
          <dt className="text-muted-foreground">{p.account}</dt><dd className="truncate text-right font-mono">{shortAddr(pm.address)}</dd>
          <dt className="text-muted-foreground">{p.typeLabel}</dt><dd className="text-right">{typeName}</dd>
          <dt className="text-muted-foreground">{p.balance}</dt><dd className="text-right font-mono font-medium tabular">${fmt(pm.balance ?? 0)}</dd>
        </dl>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" disabled={!!busy} onClick={() => act("r", refreshPm)}><RefreshCw className={cn(busy === "r" && "animate-spin")} />{p.refresh}</Button>
        <Button variant="ghost" size="sm" onClick={onOther}>{p.other}</Button>
        <Button variant="outline" size="sm" className="ml-auto border-no/40 text-no hover:bg-no/10" disabled={!!busy} onClick={() => act("d", disconnectPm, p.disconnected)}>{p.disconnect}</Button>
      </div>
      <Button onClick={onClose}>{p.close}</Button>
    </>
  );
}

function ConnectForm({ onDone }) {
  const t = useT();
  const p = t.app.pm;
  const { connectPm } = useAuth();
  const [type, setType] = useState("1");
  const [address, setAddress] = useState("");
  const [key, setKey] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const needsAddress = type !== "0";
  const ok = isKey(key) && (!needsAddress || isAddress(address));

  const submit = async (e) => {
    e.preventDefault();
    if (!ok || busy) return;
    setBusy(true);
    try {
      await connectPm({ sigType: Number(type), address: needsAddress ? address.trim() : undefined, privateKey: key.trim() });
      setKey("");
      toast(p.done);
      onDone?.();
    } catch (ex) { toast(errorText(t.app.errors, ex)); } finally { setBusy(false); }
  };

  return (
    <form className="grid gap-4" onSubmit={submit} autoComplete="off">
      <div className="grid gap-2">
        <Label>{p.type}</Label>
        <div className="grid gap-1.5">
          {p.types.map(([v, name, d]) => (
            <button type="button" key={v} onClick={() => setType(v)}
              className={cn("flex items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-colors", type === v ? "border-foreground/40 bg-accent" : "hover:bg-accent/50")}>
              <span className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-full border", type === v ? "border-primary" : "border-muted-foreground/40")}>{type === v && <span className="h-2 w-2 rounded-full bg-primary" />}</span>
              <span className="min-w-0"><span className="block text-[13px] font-medium">{name}</span><span className="block text-xs text-muted-foreground">{d}</span></span>
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {needsAddress && (
          <motion.div key="addr" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} className="overflow-hidden">
            <div className="grid gap-1.5">
              <Label htmlFor="pm-addr">{p.address}</Label>
              <Input id="pm-addr" className="font-mono" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x…" spellCheck="false" />
              <p className="text-xs text-muted-foreground">{p.addressHelp}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-1.5">
        <Label htmlFor="pm-key">{p.key}</Label>
        <div className="relative">
          <Input id="pm-key" className="pr-16 font-mono" type={show ? "text" : "password"} value={key} onChange={(e) => setKey(e.target.value)} placeholder="0x…" spellCheck="false" autoComplete="off" data-lpignore="true" />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-1 top-1/2 inline-flex h-7 -translate-y-1/2 items-center gap-1 rounded px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground">
            {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{show ? p.hide : p.show}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">{p.keyHelp[type]}</p>
      </div>

      <p className="flex gap-2.5 rounded-md border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yes" />{p.safety}</p>

      <Button type="submit" disabled={!ok || busy}>
        {busy ? <><Loader2 className="animate-spin" />{p.checking}</> : <>{p.submit}<ArrowRight /></>}
      </Button>
    </form>
  );
}

export default function WalletModal({ onClose }) {
  const t = useT();
  const p = t.app.pm;
  const { user } = useAuth();
  const [replace, setReplace] = useState(false);
  const pm = user.pm || { connected: false };
  const connected = pm.connected && !replace;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[440px]">
        <span className="grid h-9 w-9 place-items-center rounded-md border bg-background text-foreground"><LogoMark size={22} /></span>
        <DialogHeader><DialogTitle>{p.title}</DialogTitle><DialogDescription>{p.sub}</DialogDescription></DialogHeader>
        {connected ? <Connected pm={pm} onOther={() => setReplace(true)} onClose={onClose} /> : <ConnectForm onDone={() => setReplace(false)} />}
      </DialogContent>
    </Dialog>
  );
}
