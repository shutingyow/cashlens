import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

const http = httpRouter();

// Stripe webhook — body + signature forwarded to a Node.js action for verification
http.route({
  path: "/stripe-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const body = await request.text();
    const signature = request.headers.get("stripe-signature") ?? "";

    const result = await ctx.runAction(internal.stripe.processWebhook, {
      body,
      signature,
    });

    return new Response(null, { status: result.ok ? 200 : 400 });
  }),
});

export default http;
