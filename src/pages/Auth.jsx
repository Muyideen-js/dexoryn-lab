import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, CircleAlert, Eye, EyeOff, Loader2 } from "@/components/icons";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import { errorText } from "../lib/api";
import { EASE } from "../lib/ui";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

// Only allow redirects back into this site
const safeNext = (n) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/app");

const field = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } } };

export default function Auth({ mode }) {
  const { t, lang } = useI18n();
  const a = t.auth;
  const m = a[mode];
  const { user, ready, login, register } = useAuth();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (ready && user) return <Navigate to={next} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      if (mode === "login") await login(form.email, form.password);
      else await register({ ...form, lang });
      nav(next, { replace: true });
    } catch (ex) { setErr(errorText(a.errors, ex)); } finally { setBusy(false); }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const otherHref = `/${mode === "login" ? "signup" : "login"}${params.get("next") ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <main className="container grid min-h-[calc(100vh-4rem)] items-center gap-16 pb-10 lg:grid-cols-2">
      <motion.div initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.45 } } }} className="mx-auto w-full max-w-md">
        <motion.h1 variants={field} className="font-display text-2xl font-semibold tracking-[-0.04em] md:text-3xl">{m.title}</motion.h1>
        <motion.p variants={field} className="mt-3 text-[15px] text-muted-foreground">{m.sub}</motion.p>
        <form onSubmit={submit} className="mt-10 grid gap-5" noValidate>
          {mode === "signup" && <motion.div variants={field} className="grid gap-2"><Label htmlFor="name">{a.name}</Label><Input id="name" value={form.name} onChange={set("name")} autoComplete="nickname" maxLength={60} /></motion.div>}
          <motion.div variants={field} className="grid gap-2"><Label htmlFor="email">{a.email}</Label><Input id="email" type="email" required value={form.email} onChange={set("email")} autoComplete="email" /></motion.div>
          <motion.div variants={field} className="grid gap-2">
            <div className="flex justify-between"><Label htmlFor="pw">{a.password}</Label>{mode === "signup" && <span className="text-[11px] text-muted-foreground">{a.passwordHint}</span>}</div>
            <div className="relative">
              <Input id="pw" type={show ? "text" : "password"} required minLength={8} value={form.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} className="pr-12" />
              <button type="button" className="absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" onClick={() => setShow(!show)} aria-label="show password">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </motion.div>
          <AnimatePresence>
            {err && (
              <motion.p initial={{ opacity: 0, height: 0, y: -6 }} animate={{ opacity: 1, height: "auto", y: 0, x: [0, -6, 6, -4, 4, 0] }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.45 }}
                className="flex items-center gap-2 rounded-md border border-no/30 bg-no/10 px-3 py-2.5 text-xs text-no"><CircleAlert className="h-4 w-4 shrink-0" />{err}</motion.p>
            )}
          </AnimatePresence>
          <motion.div variants={field}>
            <Button type="submit" size="lg" disabled={busy} className="w-full">{busy ? <Loader2 className="animate-spin" /> : <>{m.submit}<ArrowRight className="group-hover/btn:translate-x-1" /></>}</Button>
          </motion.div>
        </form>
        {mode === "signup" && <motion.p variants={field} className="mt-5 text-xs leading-relaxed text-muted-foreground">{m.terms}</motion.p>}
        <motion.p variants={field} className="mt-6 text-sm text-muted-foreground">{m.switch} <Link to={otherHref} className="font-medium text-primary underline-offset-4 hover:underline">{m.switchLink}</Link></motion.p>
      </motion.div>

      {/* Side note: no panel, just a hairline divider, the headline and a numbered checklist */}
      <motion.aside initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.5 } } }}
        className="hidden min-h-[520px] flex-col justify-center border-l pl-16 lg:flex">
        <motion.h2 variants={field} className="max-w-sm text-balance font-display text-[26px] font-semibold leading-[1.15] tracking-[-0.035em]">{a.side.title}</motion.h2>
        <ul className="mt-10 max-w-sm border-t">
          {a.side.items.map((x, i) => (
            <motion.li key={x} variants={field} className="flex items-center gap-4 border-b py-3.5 text-[13.5px]">
              <span className="w-5 font-mono text-[11px] text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <span className="flex-1">{x}</span>
              <Check className="h-3.5 w-3.5 text-yes" />
            </motion.li>
          ))}
        </ul>
      </motion.aside>
    </main>
  );
}
