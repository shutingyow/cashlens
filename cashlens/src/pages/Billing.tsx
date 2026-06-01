import { useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CheckCircle2, Zap, Calendar, ExternalLink, CreditCard } from "lucide-react";
import { useState } from "react";
import { useT } from "../i18n";

const MONTHLY_PRICE_ID = import.meta.env.VITE_STRIPE_MONTHLY_PRICE_ID as string;
const ANNUAL_PRICE_ID = import.meta.env.VITE_STRIPE_ANNUAL_PRICE_ID as string;

const PLANS = [
  {
    id: "monthly" as const,
    labelKey: "billing.monthly",
    priceId: MONTHLY_PRICE_ID,
    price: 49,
    periodKey: "billing.perMonth",
    description: "Billed monthly. Cancel any time.",
  },
  {
    id: "annual" as const,
    labelKey: "billing.annual",
    priceId: ANNUAL_PRICE_ID,
    price: 490,
    periodKey: "billing.perYear",
    description: "Save ~17% vs monthly. Billed annually.",
    badgeKey: "billing.bestValue",
  },
];

const FEATURE_KEYS = [
  "billing.feature1",
  "billing.feature2",
  "billing.feature3",
  "billing.feature4",
  "billing.feature5",
  "billing.feature6",
  "billing.feature7",
  "billing.feature8",
];

function StatusBadge({ status }: { status: string }) {
  const t = useT();
  const map: Record<string, { labelKey: string; classes: string }> = {
    active: { labelKey: "billing.statusActive", classes: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    trialing: { labelKey: "billing.statusTrialing", classes: "bg-blue-50 text-blue-700 border-blue-200" },
    past_due: { labelKey: "billing.statusPastDue", classes: "bg-amber-50 text-amber-700 border-amber-200" },
    canceled: { labelKey: "billing.statusCanceled", classes: "bg-slate-50 text-slate-600 border-slate-200" },
  };
  const cfg = map[status] ?? map.canceled;
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.classes}`}>
      {t(cfg.labelKey)}
    </span>
  );
}

export default function Billing() {
  const t = useT();
  const subscription = useQuery(api.subscriptions.getSubscription);
  const createCheckout = useAction(api.stripe.createCheckoutSession);
  const createPortal = useAction(api.stripe.createCustomerPortalSession);
  const [loading, setLoading] = useState<string | null>(null);

  async function handleSubscribe(priceId: string, planId: string) {
    if (!priceId) {
      alert("Price ID not configured. Add VITE_STRIPE_MONTHLY_PRICE_ID / VITE_STRIPE_ANNUAL_PRICE_ID to Vercel env vars.");
      return;
    }
    setLoading(planId);
    try {
      const origin = window.location.origin;
      const { url } = await createCheckout({
        priceId,
        successUrl: `${origin}/billing?success=1`,
        cancelUrl: `${origin}/billing`,
      });
      if (url) window.location.href = url;
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to create checkout session.");
    } finally {
      setLoading(null);
    }
  }

  async function handleManage() {
    setLoading("portal");
    try {
      const { url } = await createPortal({ returnUrl: window.location.href });
      if (url) window.location.href = url;
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to open billing portal.");
    } finally {
      setLoading(null);
    }
  }

  const isActive = subscription?.status === "active" || subscription?.status === "trialing";
  const successParam = new URLSearchParams(window.location.search).get("success");

  return (
    <div className="max-w-lg mx-auto px-4 py-6 md:px-8 md:py-8 space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t("billing.title")}</h1>
        <p className="text-sm text-slate-500 mt-0.5">{t("billing.sub")}</p>
      </div>

      {/* Success banner */}
      {successParam && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
          <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0" />
          <p className="text-sm font-medium text-emerald-800">{t("billing.successMessage")}</p>
        </div>
      )}

      {/* Current plan (if subscribed) */}
      {isActive && subscription && (
        <div className="bg-[#1e293b] rounded-2xl p-5 text-white">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/50 mb-1">{t("billing.currentPlan")}</p>
              <p className="text-lg font-bold">
                CashLens {subscription.planInterval === "year" ? t("billing.annual") : t("billing.monthly")}
              </p>
            </div>
            <StatusBadge status={subscription.status} />
          </div>

          {subscription.currentPeriodEnd && (
            <div className="flex items-center gap-1.5 text-xs text-white/60 mb-4">
              <Calendar size={12} />
              {subscription.cancelAtPeriodEnd
                ? t("billing.cancelsOn", { date: new Date(subscription.currentPeriodEnd).toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" }) })
                : t("billing.renewsOn", { date: new Date(subscription.currentPeriodEnd).toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" }) })}
            </div>
          )}

          <button
            onClick={handleManage}
            disabled={loading === "portal"}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            <CreditCard size={14} />
            {loading === "portal" ? t("billing.opening") : t("billing.manageBilling")}
            <ExternalLink size={12} className="opacity-60" />
          </button>
        </div>
      )}

      {/* Plans */}
      {!isActive && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{t("billing.choosePlan")}</p>

          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-base font-bold text-slate-900">{t(plan.labelKey)}</p>
                    {plan.badgeKey && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">
                        {t(plan.badgeKey)}
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    SGD {plan.price}
                    <span className="text-sm font-normal text-slate-400">{t(plan.periodKey)}</span>
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{plan.description}</p>
                </div>
                <Zap size={18} className="text-amber-400 flex-shrink-0 mt-1" />
              </div>

              <button
                onClick={() => handleSubscribe(plan.priceId, plan.id)}
                disabled={!!loading}
                className="w-full py-2.5 bg-[#1e293b] text-white rounded-xl text-sm font-semibold hover:bg-[#334155] transition-colors disabled:opacity-40"
              >
                {loading === plan.id ? t("billing.openingStripe") : t("billing.subscribeCta", { plan: t(plan.labelKey) })}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Feature list */}
      <div className="bg-slate-50 rounded-2xl border border-slate-100 p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">{t("billing.whatsIncluded")}</p>
        <ul className="space-y-2">
          {FEATURE_KEYS.map((key) => (
            <li key={key} className="flex items-center gap-2.5 text-sm text-slate-600">
              <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              {t(key)}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-slate-400 text-center">
        {t("billing.testMode")}
      </p>
    </div>
  );
}
