import { SignIn } from "@clerk/clerk-react";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useT } from "../i18n";

export default function SignInPage() {
  const t = useT();

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 px-4">
      {/* Language switcher — top right */}
      <div className="fixed top-4 right-4">
        <LanguageSwitcher variant="standalone" />
      </div>

      {/* Branding */}
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-[#1e293b] flex items-center justify-center">
          <span className="text-sky-300 font-bold text-base">CL</span>
        </div>
        <span className="text-2xl font-bold text-[#1e293b] tracking-tight">{t("auth.appName")}</span>
      </div>

      <SignIn
        routing="hash"
        appearance={{
          variables: {
            colorPrimary: "#1e293b",
            colorBackground: "#ffffff",
            borderRadius: "0.75rem",
          },
          elements: {
            card: "shadow-sm border border-slate-100",
            headerTitle: "text-slate-900 font-bold",
            headerSubtitle: "text-slate-500",
            formButtonPrimary: "bg-[#1e293b] hover:bg-[#334155]",
            footerActionLink: "text-[#1e293b]",
          },
        }}
      />

      <p className="mt-6 text-xs text-slate-400 text-center max-w-xs">
        {t("auth.tagline")}
      </p>
    </div>
  );
}
