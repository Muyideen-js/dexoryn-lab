import { useId } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export const MANE = "M37 9 L47 5 L46 11.5 L55 12 L51 18.5 L59 22 L53.5 27.5 L60 34 L53.5 38 L58 46 L52 49 L54 60 L44.5 60 C49 50 51 38 48 27 C46 19 42 13 37 9 Z";
export const HEAD = "M44.5 60 C49 50 51 38 48 27 C46 19 42 13 37 9 L38.5 1.5 L32 7.5 C25 9 18.5 15 13.5 23 L6.5 34 C5 36.5 5.2 39.6 7.6 41 L12.5 41.5 L10.5 43.6 L16.5 44.8 C20 45 22 43 24.5 40.5 C27 38.5 30 39 31 42.5 C31.5 48.5 28.5 54.5 24 60 Z M27.2 17.2 L31.4 18.6 L27.6 20.6 Z M24.6 37.4 C27.6 33.4 33 33.8 35 38.6 C32.6 36.6 28.6 36 24.6 37.4 Z";

// App icon: a white horse head on a blue tile, with a soft top sheen and a hairline edge.
export const LogoMark = ({ size = 26, className = "" }) => {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={cn("shrink-0", className)}>
      <defs>
        <linearGradient id={`t${id}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse"><stop stopColor="#5b8cff" /><stop offset="1" stopColor="#3546d6" /></linearGradient>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" stopOpacity=".22" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#t${id})`} />
      <rect x=".5" y=".5" width="63" height="63" rx="14.5" fill={`url(#s${id})`} stroke="#fff" strokeOpacity=".18" />
      <g transform="translate(9 8) scale(0.74)">
        <path d={MANE} fill="#fff" fillOpacity=".55" className="origin-[40px_60px] transition-transform duration-500 ease-soft group-hover:[transform:rotate(7deg)]" />
        <path d={HEAD} fill="#fff" fillRule="evenodd" />
      </g>
    </svg>
  );
};

export default function Logo({ to = "/", className = "", size = 26 }) {
  return (
    <Link to={to} className={cn("group flex items-center gap-2.5", className)} aria-label="Dexoryn Labs">
      <LogoMark size={size} />
      <span className="font-display text-[15px] font-semibold tracking-[-0.03em]">
        Dexoryn<span className="ml-1 font-sans text-[14px] font-normal tracking-normal text-muted-foreground">Labs</span>
      </span>
    </Link>
  );
}
