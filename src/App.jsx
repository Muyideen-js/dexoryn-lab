import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Outlet, Route, Routes } from "react-router-dom";
import { Curtain, Stage, useStagedLocation } from "./components/PageTransition";
import Nav from "./components/Nav";
import Footer from "./components/Footer";
import Logo from "./components/Logo";
import Home from "./pages/Home";
import BotPage from "./pages/BotPage";
import Demo from "./pages/Demo";
import PricingPage from "./pages/PricingPage";
import Tools from "./pages/Tools";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import AppLayout from "./app/AppLayout";
import Overview from "./app/Overview";
import Arbitrage from "./app/Arbitrage";
import CopyTrading from "./app/CopyTrading";
import Billing from "./app/Billing";
import Settings from "./app/Settings";
import { RequireAuth } from "./lib/auth";
import { LangSwitch } from "./i18n";
import { ThemeToggle } from "./lib/theme";
import { resetScroll, useSmoothScroll } from "./lib/scroll";
import { ScrollProgress } from "./lib/ui";

function SiteLayout() {
  return (
    <>
      <Outlet />
      <Footer />
    </>
  );
}

function AuthLayout() {
  return (
    <>
      <header className="container relative z-20 flex h-16 items-center justify-between">
        <Logo />
        <div className="flex items-center gap-1"><LangSwitch /><ThemeToggle /></div>
      </header>
      <Outlet />
    </>
  );
}

const SITE_PATHS = ["/", "/bots/arbitrage", "/bots/copy-trading", "/demo", "/tools", "/pricing"];
// "bare" = unknown URL: the 404 stands alone, without nav or footer.
const zoneOf = (p) => (p.startsWith("/app") ? "app" : p === "/login" || p === "/signup" ? "auth" : SITE_PATHS.includes(p.replace(/\/+$/, "") || "/") ? "site" : "bare");

// Dashboard tabs share one key so they swap in place; every other page gets the full panel transition.
const keyOf = (l) => (zoneOf(l.pathname) === "app" ? "app" : l.pathname);

export default function App() {
  const { shown, phase, run, target } = useStagedLocation(keyOf, resetScroll);
  const zone = zoneOf(shown.pathname);
  // The page that boots the app animates itself; only later pages rise in under the panel.
  const [booted, setBooted] = useState(false);
  useEffect(() => setBooted(true), []);
  useSmoothScroll(zone === "site");

  return (
    <>
      {zone === "site" && <ScrollProgress />}
      <AnimatePresence>
        {zone === "site" && (
          <motion.div key="nav" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.3, duration: 0.5 } }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
            <Nav />
          </motion.div>
        )}
      </AnimatePresence>
      <Stage k={keyOf(shown)} first={!booted}>
        <Routes location={shown}>
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/bots/arbitrage" element={<BotPage kind="arbitrage" />} />
              <Route path="/bots/copy-trading" element={<BotPage kind="copy" />} />
              <Route path="/demo" element={<Demo />} />
              <Route path="/tools" element={<Tools />} />
              <Route path="/pricing" element={<PricingPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Auth mode="login" />} />
              <Route path="/signup" element={<Auth mode="signup" />} />
            </Route>
            <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
              <Route index element={<Overview />} />
              <Route path="arbitrage" element={<Arbitrage />} />
              <Route path="copy" element={<CopyTrading />} />
              <Route path="billing" element={<Billing />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<NotFound inline />} />
            </Route>
        </Routes>
      </Stage>
      <Curtain phase={phase} run={run} to={target.pathname} />
    </>
  );
}
