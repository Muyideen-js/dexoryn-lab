const SUB = "₀₁₂₃₄₅₆₇₈₉";

// 0.0000001543 -> 0.0₆1543
export function fmtTiny(x) {
  if (x === 0) return "0";
  if (x >= 0.001) return x.toFixed(6);
  const zeros = Math.floor(-Math.log10(x)) - 1;
  const sig = Math.round(x * 10 ** (zeros + 4));
  return "0.0" + String(zeros).split("").map((d) => SUB[d]).join("") + sig;
}

export function fmtCompact(n, digits = 1) {
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toFixed(digits) + "B";
  if (a >= 1e6) return (n / 1e6).toFixed(digits) + "M";
  if (a >= 1e3) return (n / 1e3).toFixed(digits) + "K";
  return n.toFixed(a < 10 ? 2 : 0);
}

export const fmtUsd = (n) => "$" + fmtCompact(n);

export const fmtAge = (s) => (s < 60 ? `${s | 0}s` : s < 3600 ? `${(s / 60) | 0}m` : `${(s / 3600) | 0}h`);

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
