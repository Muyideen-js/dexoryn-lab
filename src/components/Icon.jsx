// Name-based icon: <Icon name="wallet" size={16} />. Same Phosphor set as components/icons.
import {
  Activity, ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, Calculator, Check, ChevronDown, Clock, Compass, Copy, CreditCard,
  Eye, Flame, Gauge, Globe, KeyRound, LayoutGrid, Link, ListChecks, Lock, LogOut, Mail, Menu, Minus, Pause, Play, Plus,
  Power, RotateCcw, Search, Settings, ShieldCheck, Sparkles, Square, Terminal, TrendingUp, Trophy, User, Users, Video,
  Wallet, Waves, X, Zap, BadgeCheck, Radar, House, ChartLineUp, Receipt,
} from "./icons";

const I = {
  arrow: ArrowRight, out: ArrowUpRight, check: Check, x: X, plus: Plus, minus: Minus, key: KeyRound, swap: ArrowLeftRight,
  copy: Copy, shield: ShieldCheck, power: Power, bell: Bell, list: ListChecks, gauge: Gauge, grid: LayoutGrid, calc: Calculator,
  card: CreditCard, wallet: Wallet, eye: Eye, bolt: Zap, link: Link, user: User, users: Users, play: Play, chart: TrendingUp,
  globe: Globe, menu: Menu, lock: Lock, chev: ChevronDown, pause: Pause, stop: Square, reset: RotateCcw, settings: Settings,
  terminal: Terminal, logout: LogOut, search: Search, mail: Mail, clock: Clock, video: Video, flame: Flame, whale: Waves,
  trophy: Trophy, compass: Compass, sparkles: Sparkles, activity: Activity, verified: BadgeCheck, radar: Radar,
  home: House, lineup: ChartLineUp, receipt: Receipt,
};

export default function Icon({ name, size = 16, className = "", weight }) {
  const C = I[name] || Plus;
  return <C className={`ic ${className}`} size={size} weight={weight} aria-hidden="true" />;
}
