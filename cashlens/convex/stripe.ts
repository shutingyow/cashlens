"use node";
import Stripe from "stripe";
import { action, internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY not set in Convex environment variables.");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new Stripe(key, { apiVersion: "2026-05-27.dahlia" as any });
}

// ── Create Stripe Checkout session ───────────────────────────────────────────

export const createCheckoutSession = action({
  args: {
    priceId: v.string(),
    successUrl: v.string(),
    cancelUrl: v.string(),
  },
  handler: async (ctx, { priceId, successUrl, cancelUrl }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated.");

    const stripe = getStripe();

    const existingSub = await ctx.runQuery(internal.subscriptions.getSubByUserId, {
      userId: identity.subject,
    });

    let customerId: string | undefined = existingSub?.stripeCustomerId;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: identity.email ?? undefined,
        name: identity.name ?? undefined,
        metadata: { userId: identity.subject },
      });
      customerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: { userId: identity.subject },
      subscription_data: {
        metadata: { userId: identity.subject },
      },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
    });

    return { url: session.url, sessionId: session.id };
  },
});

// ── Open Stripe Customer Portal ───────────────────────────────────────────────

export const createCustomerPortalSession = action({
  args: { returnUrl: v.string() },
  handler: async (ctx, { returnUrl }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated.");

    const existingSub = await ctx.runQuery(internal.subscriptions.getSubByUserId, {
      userId: identity.subject,
    });
    if (!existingSub?.stripeCustomerId) throw new Error("No Stripe customer found.");

    const stripe = getStripe();
    const session = await stripe.billingPortal.sessions.create({
      customer: existingSub.stripeCustomerId,
      return_url: returnUrl,
    });

    return { url: session.url };
  },
});

// ── Internal webhook processor (called from http.ts HTTP action) ──────────────

export const processWebhook = internalAction({
  args: { body: v.string(), signature: v.string() },
  handler: async (ctx, { body, signature }) => {
    const stripe = getStripe();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error("STRIPE_WEBHOOK_SECRET not set");
      return { ok: false };
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error("Webhook signature verification failed:", err);
      return { ok: false };
    }

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          if (session.mode !== "subscription") break;

          // userId stored in session metadata at checkout creation time
          const userId = (session.metadata as Record<string, string> | null)?.userId;
          if (!userId) break;

          const subId = typeof session.subscription === "string"
            ? session.subscription
            : (session.subscription as { id: string } | null)?.id;
          if (!subId) break;

          const subscription = await stripe.subscriptions.retrieve(subId) as unknown as {
            id: string; status: string; customer: string;
            items: { data: { plan?: { interval?: string } }[] };
            current_period_end: number; cancel_at_period_end: boolean;
          };
          const item = subscription.items.data[0];

          await ctx.runMutation(internal.subscriptions.upsertSubscription, {
            userId,
            stripeCustomerId: session.customer as string,
            stripeSubscriptionId: subscription.id,
            status: subscription.status as "active" | "trialing" | "past_due" | "canceled" | "incomplete",
            planInterval: item?.plan?.interval === "year" ? "year" : "month",
            currentPeriodEnd: subscription.current_period_end * 1000,
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
          });
          break;
        }

        case "customer.subscription.updated":
        case "customer.subscription.deleted": {
          const subscription = event.data.object as Stripe.Subscription;
          const userId = (subscription.metadata as Record<string, string>)?.userId;
          if (!userId) break;

          const sub2 = subscription as unknown as {
            id: string; status: string; customer: string;
            items: { data: { plan?: { interval?: string } }[] };
            current_period_end: number; cancel_at_period_end: boolean;
          };
          const item2 = sub2.items.data[0];
          const status = event.type === "customer.subscription.deleted" ? "canceled" : sub2.status;

          await ctx.runMutation(internal.subscriptions.upsertSubscription, {
            userId,
            stripeCustomerId: sub2.customer,
            stripeSubscriptionId: sub2.id,
            status: status as "active" | "trialing" | "past_due" | "canceled" | "incomplete" | "none",
            planInterval: item2?.plan?.interval === "year" ? "year" : "month",
            currentPeriodEnd: sub2.current_period_end * 1000,
            cancelAtPeriodEnd: sub2.cancel_at_period_end,
          });
          break;
        }
      }
    } catch (err) {
      console.error("Webhook processing error:", err);
      return { ok: false };
    }

    return { ok: true };
  },
});
