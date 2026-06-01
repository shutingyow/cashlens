import { createContext, useContext, useState, type ReactNode } from "react";
import { translations } from "./translations";
import { en } from "./en";

export type Lang = "en" | "zh";

const LanguageContext = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}>({
  lang: "en",
  setLang: () => {},
  t: (key) => (en as Record<string, string>)[key] ?? key,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("cashlens_lang") as Lang) ?? "en";
    }
    return "en";
  });

  function setLang(l: Lang) {
    setLangState(l);
    if (typeof window !== "undefined") {
      localStorage.setItem("cashlens_lang", l);
    }
  }

  function t(key: string, params?: Record<string, string | number>): string {
    const dict = translations[lang] as Record<string, string>;
    const fallback = translations.en as Record<string, string>;
    let str: string = dict[key] ?? fallback[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
      }
    }
    return str;
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function useT() {
  const { t } = useContext(LanguageContext);
  return t;
}
