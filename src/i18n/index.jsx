import { createContext, useContext, useEffect, useState } from "react";
import zh from "./zh";
import en from "./en";
import Icon from "../components/Icon";

const DICTS = { zh, en };
const Ctx = createContext({ t: zh, lang: "zh", setLang: () => {} });

// Chinese first: the main audience is Chinese users. A saved choice wins.
const initialLang = () => {
  try { const s = localStorage.getItem("dx-lang"); if (DICTS[s]) return s; } catch {}
  return "zh";
};

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(initialLang);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    try { localStorage.setItem("dx-lang", lang); } catch {}
  }, [lang]);
  return <Ctx.Provider value={{ t: DICTS[lang], lang, setLang }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
export const useT = () => useContext(Ctx).t;

export function LangSwitch({ className = "" }) {
  const { t, lang, setLang } = useI18n();
  return (
    <button className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground ${className}`} onClick={() => setLang(lang === "zh" ? "en" : "zh")} aria-label="Language / 语言">
      <Icon name="globe" size={14} />
      {t.switchTo}
    </button>
  );
}
