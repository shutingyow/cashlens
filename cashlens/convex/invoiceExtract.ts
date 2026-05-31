"use node";
import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { action } from "./_generated/server";
import { v } from "convex/values";

const SYSTEM_PROMPT = `You are extracting data from a business document (invoice, receipt, or utility bill) for an SME cash flow forecasting tool in Singapore.

Return ONLY a valid JSON object — no markdown, no explanation, no text outside the JSON.

Schema:
{
  "documentType": "supplier_invoice" | "customer_invoice" | "receipt" | "utility_bill" | "unknown",
  "vendorOrCustomerName": "string — the other party's company name",
  "invoiceNumber": "string or null",
  "invoiceDate": "YYYY-MM-DD or null",
  "dueDate": "YYYY-MM-DD or null",
  "originalCurrency": "ISO 4217 code e.g. SGD / USD / MYR",
  "originalAmount": number (total in document's stated currency, no commas or symbols),
  "totalAmountSGD": number (converted to SGD; same as originalAmount if already SGD),
  "exchangeRate": number or null (rate used, null if already SGD),
  "transactionType": "outflow" for bills/supplier invoices | "inflow" for sales invoices customer pays you,
  "category": one of: "localCustomerReceipts" | "overseasCustomerReceipts" | "localSupplierPayments" | "overseasSupplierPayments" | "payroll" | "rentAndOverheads" | "loanRepayments",
  "isCrossBorder": true if other party is outside Singapore,
  "description": "concise one-line e.g. 'SG Parts Supply — PCB connectors #SP-2025-441'",
  "confidence": 0.0 to 1.0,
  "notes": "any assumptions or conversion details"
}

Rules:
- Utility / electricity / water / rent → rentAndOverheads, outflow
- Local Singapore supplier → localSupplierPayments, isCrossBorder: false
- China / Malaysia / overseas supplier → overseasSupplierPayments, isCrossBorder: true
- Customer paying you → localCustomerReceipts or overseasCustomerReceipts
- Amounts must be numbers, not strings`;

async function extractPdfText(buffer: Buffer): Promise<string> {
  // unpdf is designed for serverless/edge — avoids pdfjs worker issues
  const { getDocumentProxy, extractText } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return text.trim();
}

export const extractInvoice = action({
  args: {
    storageId: v.id("_storage"),
    fileName: v.string(),
    mimeType: v.string(),
  },
  handler: async (ctx, { storageId, fileName, mimeType }) => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is not set. Add it in Convex dashboard → Settings → Environment Variables (Production)."
      );
    }

    const url = await ctx.storage.getUrl(storageId);
    if (!url) throw new Error("Could not retrieve file from storage.");

    const res = await fetch(url);
    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const isPdf =
      mimeType === "application/pdf" || fileName.toLowerCase().endsWith(".pdf");

    const openai = createOpenAI({ apiKey });

    let userMessage: string;
    let isVision = false;

    if (isPdf) {
      const extractedText = await extractPdfText(buffer);

      if (!extractedText) {
        throw new Error(
          "No text could be extracted from this PDF. The file may be a scanned image. " +
          "Try uploading a JPG/PNG screenshot of the invoice instead."
        );
      }

      userMessage = `Here is the text content extracted from a PDF document:\n\n---\n${extractedText}\n---\n\nExtract all invoice data from the above text and return the JSON.`;
    } else {
      isVision = true;
      userMessage = "Extract all invoice data from this image and return the JSON.";
    }

    const messages: Parameters<typeof generateText>[0]["messages"] = isVision
      ? [
          {
            role: "user",
            content: [
              { type: "image", image: new Uint8Array(arrayBuffer) },
              { type: "text", text: userMessage },
            ],
          },
        ]
      : [
          {
            role: "user",
            content: userMessage,
          },
        ];

    const { text } = await generateText({
      model: openai("gpt-4o"),
      system: SYSTEM_PROMPT,
      messages,
    });

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(
        `Could not parse extraction response. Raw: ${text.substring(0, 300)}`
      );
    }

    const extracted = JSON.parse(jsonMatch[0]);

    const toNum = (v: unknown) =>
      typeof v === "string"
        ? parseFloat(v.replace(/[^0-9.]/g, "")) || 0
        : (v as number) || 0;

    extracted.originalAmount = toNum(extracted.originalAmount);
    extracted.totalAmountSGD = toNum(extracted.totalAmountSGD);

    return extracted;
  },
});
