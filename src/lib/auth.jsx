import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api } from "./api";

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, ent: null, ready: false });

  const apply = useCallback((d) => setState({ user: d.user, ent: d.ent, ready: true }), []);
  const refresh = useCallback(() => api("/me").then(apply).catch(() => setState((s) => ({ ...s, ready: true }))), [apply]);

  useEffect(() => { refresh(); }, [refresh]);
  // Trial and plan expiry are time based: re-check every minute while the tab is open.
  useEffect(() => { const id = setInterval(refresh, 60_000); return () => clearInterval(id); }, [refresh]);

  const value = {
    ...state,
    refresh,
    apply,
    login: (email, password) => api("/auth/login", { method: "POST", body: { email, password } }).then(apply),
    register: (body) => api("/auth/register", { method: "POST", body }).then(apply),
    logout: () => api("/auth/logout", { method: "POST" }).then(() => setState({ user: null, ent: null, ready: true })),
    startTrial: () => api("/trial/start", { method: "POST" }).then(apply),
    setWallet: (address) => api("/me/wallet", { method: "PUT", body: { address } }).then(apply),
    connectPm: (body) => api("/polymarket/connect", { method: "POST", body }).then(apply),
    refreshPm: () => api("/polymarket/refresh", { method: "POST" }).then(apply),
    disconnectPm: () => api("/polymarket/account", { method: "DELETE" }).then(apply),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Protects /app routes: waits for the session check, then redirects to /login if signed out. */
export function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="boot"><span className="spinner" /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}

export const splitMs = (ms) => ({ h: Math.max(0, Math.floor(ms / 3600_000)), m: Math.max(0, Math.floor((ms % 3600_000) / 60_000)) });
