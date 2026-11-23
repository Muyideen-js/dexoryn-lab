import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

/** Poll a Polymarket data endpoint. Keeps the last good data if a refresh fails. */
export function usePm(path, { every = 30_000, enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, at: 0, loading: true });
  const live = useRef(true);

  const load = useCallback(async () => {
    if (!path) return;
    try {
      const data = await api(path);
      if (live.current) setState({ data, error: null, at: Date.now(), loading: false });
    } catch (error) {
      if (live.current) setState((s) => ({ ...s, error, loading: false }));
    }
  }, [path]);

  useEffect(() => {
    live.current = true;
    if (!enabled || !path) return;
    setState((s) => ({ ...s, loading: !s.data }));
    load();
    const id = setInterval(load, every);
    return () => { live.current = false; clearInterval(id); };
  }, [load, every, enabled, path]);

  return { ...state, reload: load };
}

/** Seconds since a timestamp, re-rendering every second. */
export function useAgo(at) {
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, []);
  return at ? Math.max(0, Math.round((Date.now() - at) / 1000)) : 0;
}

export const usd = (n, d = 0) => {
  if (!Number.isFinite(n)) return "–";
  const a = Math.abs(n);
  const s = a >= 1e6 ? `${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M` : a >= 1e4 ? `${(a / 1e3).toFixed(1)}K` : a.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return `${n < 0 ? "−" : ""}$${s}`;
};
export const pct = (n, d = 1) => (Number.isFinite(n) ? `${n.toFixed(d)}%` : "–");
export const cents = (p) => (Number.isFinite(p) ? `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}¢` : "–");
export const timeAgo = (ts, lang) => {
  const s = Math.max(1, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return lang === "zh" ? `${s} 秒前` : `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return lang === "zh" ? `${m} 分钟前` : `${m}m ago`;
  const h = Math.round(m / 60);
  return lang === "zh" ? `${h} 小时前` : `${h}h ago`;
};
