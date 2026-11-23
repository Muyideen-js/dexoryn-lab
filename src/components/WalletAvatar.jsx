import { cn } from "@/lib/utils";

/** Deterministic soft conic-gradient avatar for a wallet address. */
export default function WalletAvatar({ wallet = "", size = 36, className = "" }) {
  let h = 0;
  for (const c of wallet) h = (h * 31 + c.charCodeAt(0)) % 360;
  return (
    <span
      className={cn("shrink-0 rounded-full ring-2 ring-card", className)}
      style={{ width: size, height: size, background: `conic-gradient(from ${h}deg, hsl(${h} 85% 62%), hsl(${(h + 70) % 360} 85% 60%), hsl(${(h + 160) % 360} 80% 65%), hsl(${h} 85% 62%))` }}
    />
  );
}
