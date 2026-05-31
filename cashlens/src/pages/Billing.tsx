import { useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CheckCircle2, Zap, Calendar, ExternalLink, CreditCard } from "lucide-react";
import { useState } from "react";

const MONTHLY_PRICE_ID = import.meta.env.VITE_STRIPE_MONTHLY_PRICE_ID as string;
const ANNUAL_PRICE_ID = import.meta.env.VITE_STRIPE_ANNUAL_PRICE_ID as string;

const PLANS = [
  {
    id: "monthly" as const,
    label: "Monthly",
    priceId: MONTHLY_PRICE_ID,
    price: 49,
    period: "month",
    description: "Billed monthly. Cancel any time.",
  },
  {
    id: "annual" as const,
    label: "Annual",
    priceId: ANNUAL_PRICE_ID,
    price: 490,
    period: "year",
    description: "Save ~17% vs monthly. Billed annually.",
    badge: "Best value",
  },
];

const FEATURES = [
  "13-week cash flow forecast",
  "Automatic shortfall alerts",
  "CSV & invoice import",
  "GPT-4o invoice scanning (OCR)",
  "Scenario modelling",
  "Credit facility overview",
  "Activity log",
  "Mobile + desktop",
];

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; classes: string }> = {
    active: { label: "Active", classes: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    trialing: { label: "Trial", classes: "bg-blue-50 text-blue-700 border-blue-200" },
    past_due: { label: "Past due", classes: "bg-amber-50 text-amber-700 border-amber-200" },
    canceled: { label: "Canceled", classes: "bg-slate-50 text-slate-600 border-slate-200" },
  };
  const cfg = map[status] ?? map.canceled;
  return (
    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${cfg.classes}`}>
      {cfg.label}
    </span>
  );
}

export default function Billing() {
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
        <h1 className="text-xl font-bold text-slate-900">Billing</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your CashLens subscription</p>
      </div>

      {/* Success banner */}
      {successParam && (
        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
          <CheckCircle2 size={18} className="text-emerald-500 flex-shrink-0" />
          <p className="text-sm font-medium text-emerald-800">Subscription activated — thank you!</p>
        </div>
      )}

      {/* Current plan (if subscribed) */}
      {isActive && subscription && (
        <div className="bg-[#1e293b] rounded-2xl p-5 text-white">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/50 mb-1">Current plan</p>
              <p className="text-lg font-bold">
                CashLens {subscription.planInterval === "year" ? "Annual" : "Monthly"}
              </p>
            </div>
            <StatusBadge status={subscription.status} />
          </div>

          {subscription.currentPeriodEnd && (
            <div className="flex items-center gap-1.5 text-xs text-white/60 mb-4">
              <Calendar size={12} />
              {subscription.cancelAtPeriodEnd
                ? `Cancels on ${new Date(subscription.currentPeriodEnd).toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" })}`
                : `Renews on ${new Date(subscription.currentPeriodEnd).toLocaleDateString("en-SG", { day: "numeric", month: "long", year: "numeric" })}`}
            </div>
          )}

          <button
            onClick={handleManage}
            disabled={loading === "portal"}
            className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 rounded-xl text-sm font-medium transition-colors disabled:opacity-50"
          >
            <CreditCard size={14} />
            {loading === "portal" ? "Opening…" : "Manage billing"}
            <ExternalLink size={12} className="opacity-60" />
          </button>
        </div>
      )}

      {/* Plans */}
      {!isActive && (
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">Choose a plan</p>

          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-base font-bold text-slate-900">{plan.label}</p>
                    {plan.badge && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-slate-900 tabular-nums">
                    SGD {plan.price}
                    <span className="text-sm font-normal text-slate-400">/{plan.period}</span>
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
                {loading === plan.id ? "Opening Stripe…" : `Subscribe — ${plan.label}`}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Feature list */}
      <div className="bg-slate-50 rounded-2xl border border-slate-100 p-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-3">What's included</p>
        <ul className="space-y-2">
          {FEATURES.map((f) => (
            <li key={f} className="flex items-center gap-2.5 text-sm text-slate-600">
              <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              {f}
            </li>
          ))}
        </ul>
      </div>

      <p className="text-xs text-slate-400 text-center">
        Payments processed securely by Stripe. Test mode active.
      </p>
    </div>
  );
}
