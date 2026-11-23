// One icon set for the whole app: Phosphor, exported under the names the code already uses.
// Weight is set here once, so the look can be tuned in a single place.
import { forwardRef } from "react";
import {
  ArrowCounterClockwise as PArrowCounterClockwise, ArrowLeft as PArrowLeft, ArrowRight as PArrowRight, ArrowSquareOut as PArrowSquareOut, ArrowUp as PArrowUp, ArrowUpRight as PArrowUpRight, ArrowsClockwise as PArrowsClockwise, ArrowsLeftRight as PArrowsLeftRight, Bell as PBell, Calculator as PCalculator, CaretDown as PCaretDown, CaretRight as PCaretRight, ChartLineUp as PChartLineUp, Check as PCheck, CircleNotch as PCircleNotch, Clock as PClock, Compass as PCompass, Copy as PCopy, CreditCard as PCreditCard, Crosshair as PCrosshair, EnvelopeSimple as PEnvelopeSimple, Eye as PEye, EyeSlash as PEyeSlash, Fire as PFire, Gauge as PGauge, GearSix as PGearSix, Globe as PGlobe, House as PHouse, Info as PInfo, Key as PKey, Lightning as PLightning, LinkSimple as PLinkSimple, List as PList, ListChecks as PListChecks, Lock as PLock, MagnifyingGlass as PMagnifyingGlass, Minus as PMinus, Moon as PMoon, Pause as PPause, Play as PPlay, Plus as PPlus, Power as PPower, Pulse as PPulse, Receipt as PReceipt, SealCheck as PSealCheck, ShieldCheck as PShieldCheck, ShieldWarning as PShieldWarning, SignOut as PSignOut, Sparkle as PSparkle, Square as PSquare, SquaresFour as PSquaresFour, Sun as PSun, TerminalWindow as PTerminalWindow, TrendUp as PTrendUp, Trophy as PTrophy, User as PUser, UsersThree as PUsersThree, VideoCamera as PVideoCamera, Wallet as PWallet, WarningCircle as PWarningCircle, Waves as PWaves, X as PX,
} from "@phosphor-icons/react";

export const ICON_WEIGHT = "bold";

const wrap = (C, name) => {
  const I = forwardRef(({ strokeWidth, fill, weight, ...props }, ref) => (
    <C ref={ref} weight={weight || (fill && fill !== "none" ? "fill" : ICON_WEIGHT)} {...props} />
  ));
  I.displayName = name;
  return I;
};

export const ArrowLeft = wrap(PArrowLeft, "ArrowLeft");
export const ArrowLeftRight = wrap(PArrowsLeftRight, "ArrowLeftRight");
export const ArrowRight = wrap(PArrowRight, "ArrowRight");
export const ArrowUp = wrap(PArrowUp, "ArrowUp");
export const ArrowUpRight = wrap(PArrowUpRight, "ArrowUpRight");
export const Calculator = wrap(PCalculator, "Calculator");
export const Check = wrap(PCheck, "Check");
export const ChevronRight = wrap(PCaretRight, "ChevronRight");
export const ChevronDown = wrap(PCaretDown, "ChevronDown");
export const CircleAlert = wrap(PWarningCircle, "CircleAlert");
export const Clock = wrap(PClock, "Clock");
export const Copy = wrap(PCopy, "Copy");
export const ExternalLink = wrap(PArrowSquareOut, "ExternalLink");
export const Eye = wrap(PEye, "Eye");
export const EyeOff = wrap(PEyeSlash, "EyeOff");
export const Gauge = wrap(PGauge, "Gauge");
export const Info = wrap(PInfo, "Info");
export const ListChecks = wrap(PListChecks, "ListChecks");
export const Loader2 = wrap(PCircleNotch, "Loader2");
export const Lock = wrap(PLock, "Lock");
export const LogOut = wrap(PSignOut, "LogOut");
export const Minus = wrap(PMinus, "Minus");
export const Moon = wrap(PMoon, "Moon");
export const Play = wrap(PPlay, "Play");
export const Plus = wrap(PPlus, "Plus");
export const RefreshCw = wrap(PArrowsClockwise, "RefreshCw");
export const RotateCcw = wrap(PArrowCounterClockwise, "RotateCcw");
export const Search = wrap(PMagnifyingGlass, "Search");
export const ShieldAlert = wrap(PShieldWarning, "ShieldAlert");
export const ShieldCheck = wrap(PShieldCheck, "ShieldCheck");
export const Sparkles = wrap(PSparkle, "Sparkles");
export const Square = wrap(PSquare, "Square");
export const Sun = wrap(PSun, "Sun");
export const Terminal = wrap(PTerminalWindow, "Terminal");
export const TrendingUp = wrap(PTrendUp, "TrendingUp");
export const Video = wrap(PVideoCamera, "Video");
export const Wallet = wrap(PWallet, "Wallet");
export const X = wrap(PX, "X");
export const Zap = wrap(PLightning, "Zap");
export const Activity = wrap(PPulse, "Activity");
export const Bell = wrap(PBell, "Bell");
export const Compass = wrap(PCompass, "Compass");
export const CreditCard = wrap(PCreditCard, "CreditCard");
export const Flame = wrap(PFire, "Flame");
export const Globe = wrap(PGlobe, "Globe");
export const KeyRound = wrap(PKey, "KeyRound");
export const LayoutGrid = wrap(PSquaresFour, "LayoutGrid");
export const Link = wrap(PLinkSimple, "Link");
export const Mail = wrap(PEnvelopeSimple, "Mail");
export const Menu = wrap(PList, "Menu");
export const Pause = wrap(PPause, "Pause");
export const Power = wrap(PPower, "Power");
export const Settings = wrap(PGearSix, "Settings");
export const Trophy = wrap(PTrophy, "Trophy");
export const User = wrap(PUser, "User");
export const Users = wrap(PUsersThree, "Users");
export const Waves = wrap(PWaves, "Waves");
export const BadgeCheck = wrap(PSealCheck, "BadgeCheck");
export const Radar = wrap(PCrosshair, "Radar");
export const House = wrap(PHouse, "House");
export const ChartLineUp = wrap(PChartLineUp, "ChartLineUp");
export const Receipt = wrap(PReceipt, "Receipt");
