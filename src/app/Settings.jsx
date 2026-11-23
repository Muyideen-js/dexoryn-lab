import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogOut, Wallet } from "@/components/icons";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import { api, errorText } from "../lib/api";
import { fmt, toast } from "../lib/ui";
import { shortAddr } from "../lib/wallet";
import { PageHead, Section, openWalletModal } from "./AppLayout";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";
import { cn } from "@/lib/utils";

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const st = t.app.settings;
  const { user, apply, disconnectPm, logout } = useAuth();
  const pm = user.pm || { connected: false };
  const nav = useNavigate();
  const [name, setName] = useState(user.name || "");
  const [pw, setPw] = useState({ current: "", next: "" });

  const saveProfile = async (e) => {
    e.preventDefault();
    try { apply(await api("/me", { method: "PATCH", body: { name, lang } })); toast(st.saved); } catch (ex) { toast(errorText(t.app.errors, ex)); }
  };
  const changeLang = (l) => { setLang(l); api("/me", { method: "PATCH", body: { lang: l } }).then(apply).catch(() => {}); };
  const changePw = async (e) => {
    e.preventDefault();
    try { apply(await api("/me/password", { method: "POST", body: pw })); setPw({ current: "", next: "" }); toast(st.changed); } catch (ex) { toast(errorText({ ...t.auth.errors, ...t.app.errors }, ex)); }
  };

  return (
    <>
      <PageHead title={st.title} sub={st.sub} />
      <div className="grid max-w-3xl gap-6">
        <Section as="form" onSubmit={saveProfile} title={st.profile} desc={user.email}
          footer={<><span>{st.nameHint}</span><Button type="submit" size="sm" disabled={name === (user.name || "")}>{st.save}</Button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5"><Label htmlFor="st-name">{st.name}</Label><Input id="st-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></div>
            <div className="grid gap-1.5"><Label htmlFor="st-email">{st.email}</Label><Input id="st-email" value={user.email} disabled /></div>
          </div>
        </Section>

        <Section title={st.lang} desc={st.langSub}>
          <Tabs value={lang} onValueChange={changeLang}><TabsList><TabsTrigger value="zh">简体中文</TabsTrigger><TabsTrigger value="en">English</TabsTrigger></TabsList></Tabs>
        </Section>

        <Section title={st.wallet} desc={st.walletSub}
          footer={<><span className="flex items-center gap-2"><span className={cn("h-1.5 w-1.5 rounded-full", pm.connected ? "bg-yes" : "bg-muted-foreground/60")} />{pm.connected ? t.app.wallet.on : t.app.wallet.off}</span>
            <span className="flex gap-2">
              {pm.connected && <Button size="sm" variant="outline" onClick={() => disconnectPm().then(() => toast(t.app.pm.disconnected)).catch((ex) => toast(errorText(t.app.errors, ex)))}>{st.disconnect}</Button>}
              <Button size="sm" onClick={openWalletModal}><Wallet />{pm.connected ? t.app.wallet.change : t.app.wallet.connect}</Button>
            </span></>}>
          {pm.connected ? (
            <div className="grid gap-px overflow-hidden rounded-md border bg-border text-[13px] sm:grid-cols-3">
              {[[t.app.pm.account, shortAddr(pm.address), true], [t.app.pm.typeLabel, (t.app.pm.types.find(([v]) => Number(v) === pm.sigType) || [])[1]], [t.app.pm.balance, `$${fmt(pm.balance ?? 0)}`, true]].map(([k, v, mono]) => (
                <div key={k} className="bg-background px-3 py-2.5"><div className="text-xs text-muted-foreground">{k}</div><div className={cn("mt-0.5", mono && "font-mono")}>{v}</div></div>
              ))}
            </div>
          ) : <div className="flex h-10 items-center rounded-md border border-dashed px-3 text-[13px] text-muted-foreground">{t.app.wallet.off}</div>}
        </Section>

        <Section as="form" onSubmit={changePw} title={st.password}
          footer={<><span>{st.pwHint}</span><Button type="submit" size="sm" disabled={!pw.current || pw.next.length < 8}>{st.change}</Button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5"><Label htmlFor="st-cur">{st.current}</Label><Input id="st-cur" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" /></div>
            <div className="grid gap-1.5"><Label htmlFor="st-new">{st.next}</Label><Input id="st-new" type="password" minLength={8} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" /></div>
          </div>
        </Section>

        <Section className="border-no/30" title={t.app.logout} desc={st.logoutSub}
          footer={<><span /><Button size="sm" variant="outline" className="border-no/40 text-no hover:bg-no/10" onClick={() => logout().then(() => nav("/"))}><LogOut />{t.app.logout}</Button></>} />
      </div>
    </>
  );
}
