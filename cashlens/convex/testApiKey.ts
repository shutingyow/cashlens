"use node";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { action } from "./_generated/server";

export const pingApiKey = action({
  args: {},
  handler: async () => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return { ok: false, error: "OPENAI_API_KEY not set in Convex environment (Production)." };
    }
    try {
      const openai = createOpenAI({ apiKey });
      const { text } = await generateText({
        model: openai("gpt-4o-mini"),
        prompt: "Reply with just the word OK.",
        maxOutputTokens: 16,
      });
      return { ok: true, model: "gpt-4o-mini", response: text.trim() };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  },
});
