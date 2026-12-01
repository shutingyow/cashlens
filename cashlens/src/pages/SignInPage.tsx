import { useState } from "react";
import { SignIn, useSignIn } from "@clerk/clerk-react";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useT } from "../i18n";

export const DEMO_EMAIL = "demo+clerk_test@cashlens.app";
export const DEMO_PASSWORD = "Cashlens-demo";

export default function SignInPage() {
  const t = useT();
  const { isLoaded, signIn, setActive } = useSignIn();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signInAsDemo() {
    if (!isLoaded || !signIn) return;
    setLoading(true);
    setError(null);
    try {
      const result = await signIn.create({
        identifier: DEMO_EMAIL,
        password: DEMO_PASSWORD,
      });
      if (result.status === "complete" && result.createdSessionId) {
        await setActive({ session: result.createdSessionId });
        return;
      }
      setError(t("auth.demoFailed"));
    } catch (err) {
      const clerkMessage =
        err &&
        typeof err === "object" &&
        "errors" in err &&
        Array.isArray((err as { errors?: { longMessage?: string; message?: string }[] }).errors)
          ? (err as { errors: { longMessage?: string; message?: string }[] }).errors[0]?.longMessage ||
            (err as { errors: { message?: string }[] }).errors[0]?.message
          : null;
      setError(clerkMessage || t("auth.demoFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="fixed top-4 right-4">
        <LanguageSwitcher variant="standalone" />
      </div>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-xl bg-[#1e293b] flex items-center justify-center">
          <span className="text-sky-300 font-bold text-base">CL</span>
        </div>
        <span className="text-2xl font-bold text-[#1e293b] tracking-tight">{t("auth.appName")}</span>
      </div>

      <div className="w-full max-w-[400px] mb-4 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">{t("auth.demoTitle")}</p>
        <dl className="mt-2 space-y-1 text-sm text-slate-600">
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-slate-400">{t("auth.demoEmail")}</dt>
            <dd className="min-w-0 break-all font-medium text-slate-800">{DEMO_EMAIL}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-16 shrink-0 text-slate-400">{t("auth.demoPassword")}</dt>
            <dd className="font-medium text-slate-800">{DEMO_PASSWORD}</dd>
          </div>
        </dl>
        <button
          type="button"
          onClick={signInAsDemo}
          disabled={!isLoaded || loading}
          className="mt-3 w-full rounded-lg bg-[#1e293b] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#334155] disabled:opacity-60"
        >
          {loading ? t("auth.demoWorking") : t("auth.demoCta")}
        </button>
        {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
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
