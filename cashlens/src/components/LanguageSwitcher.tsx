import { useLanguage } from "../i18n";

export default function LanguageSwitcher({ variant = "nav" }: { variant?: "nav" | "standalone" }) {
  const { lang, setLang } = useLanguage();

  const isNav = variant === "nav";

  return (
    <button
      onClick={() => setLang(lang === "en" ? "zh" : "en")}
      className={
        isNav
          ? "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-white/70 hover:text-white hover:bg-white/10"
          : "flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
      }
      title={lang === "en" ? "切换到中文" : "Switch to English"}
    >
      <span className={lang === "en" ? "opacity-40" : "opacity-100"}>中文</span>
      <span className="opacity-30 text-[10px]">/</span>
      <span className={lang === "zh" ? "opacity-40" : "opacity-100"}>EN</span>
    </button>
  );
}
