# CashLens

**Product:** Cash flow forecasting for a beauty-industry SME  
**Owner:** Shuting  
**Version:** 1.0  
**Last updated:** December 2026

---

## What this is

CashLens is a web app that shows a small business its cash position over the next 13 weeks. It is being built with a beauty-industry SME: retail and treatment takings, product suppliers, payroll, rent, and loan repayments in one forecast.

The owner can see a shortfall before it hits the account, read what is causing it, and try a what-if without changing the live forecast.

Amounts are in SGD. The interface is in English and Simplified Chinese.

---

## Who it is for

The owner or the person who watches the bank account at a beauty business — a salon, a clinic, or a small retail brand. They already export transactions from a bank, Xero, or QuickBooks. They do not want a second accounting system. They want to know if the next quarter of stock, payroll, and rent still fits.

---

## What the product does

### Dashboard

- Company name, cash balance, and forecast status
- 13-week chart of projected closing balance
- Weeks under the alert threshold marked so they stand out
- A banner when a shortfall falls inside the forecast window
- Scenario overlay when what-if adjustments are turned on

### Cash flow breakdown

- Week-by-week inflows and outflows
- Inflows: local customer receipts, overseas customer receipts
- Outflows: local supplier payments, overseas supplier payments, payroll, rent and overheads, loan repayments
- Cross-border lines labelled separately
- Click a week to see the transactions behind it

### Alerts

- States the week, the projected balance, and the threshold
- Explains the payments and missing receipts that cause the dip
- One recommended next step, such as chasing overdue receivables or using an existing credit line
- Dismiss or acknowledge

### Scenario modelling

- Adjust the forecast without overwriting confirmed transactions
- The chart draws the scenario beside the base forecast
- Clearing the adjustments returns the chart to the base case

### Import

Owners bring their own numbers in. Two paths:

**CSV.** Bank, Xero, and QuickBooks exports. The app reads the header row, asks the owner to map date, description, and amount (or separate debit and credit columns), and remembers that mapping the next time the same file shape appears. Dates can be DD/MM/YYYY, MM/DD/YYYY, or ISO. Duplicate rows are flagged before they enter the forecast. The owner reviews the rows, then confirms. Confirming recalculates the 13 weeks.

**PDF and images.** Invoices, receipts, bills, and bank statements. PDF text is extracted in the app, then read by the model. Photos (JPG or PNG) go through vision. The model returns the counterparty, dates, currency, SGD amount, inflow or outflow, category, and whether the payment is cross-border, plus a confidence score. The owner accepts or rejects each line before it affects the forecast. Scanned PDFs with no text layer are rejected, with a prompt to upload a photo instead.

### Credit facilities

- Overdraft, trade finance, invoice financing, and revolving credit
- Limit, drawn amount, rate, and what is still available
- Cash balance plus undrawn credit, so a projected shortfall can be compared with headroom

### Activity log

A record of imports, reversals, added transactions, duplicates removed, alerts raised or dismissed, and forecast updates.

### Account and language

- Sign-in with Clerk
- English and Simplified Chinese, switchable in the nav
- Desktop layout and a phone layout with a bottom tab bar

### Billing

Subscriptions are billed through Stripe.

| Plan | Price |
|---|---|
| Monthly | SGD 49 / month, cancel any time |
| Annual | SGD 490 / year |

Checkout and the customer portal are Stripe-hosted. A webhook updates subscription status (active, trialing, past due, canceled), the plan interval, and the renewal date. The billing screen shows the current plan and a link to manage the card and cancellation.

Subscribed features: the 13-week forecast, shortfall alerts, CSV and invoice import, invoice scanning, scenario modelling, the credit facility view, the activity log, and phone and desktop use.

---

## How the pieces fit

| Layer | What it does |
|---|---|
| Web app | React, TypeScript, Vite, Tailwind. Charts with Recharts. |
| Backend | Convex: forecast, uploads, transactions, facilities, activity, subscriptions. |
| Auth | Clerk. |
| Payments | Stripe SDK. Checkout, Customer Portal, and a signed webhook. |
| CSV | Papa Parse. Column mapping saved against a fingerprint of the header row. |
| PDF | `unpdf` extracts text from text-based PDFs. |
| AI | Vercel AI SDK. Invoice and receipt extraction calls OpenAI GPT-4o through `@ai-sdk/openai`. The Anthropic SDK is in the same layer: `@ai-sdk/anthropic` and `@anthropic-ai/sdk`. |

A key check (`OPENAI_API_KEY`) runs against GPT-4o mini before extraction is trusted.

---

## Worked example

The product is shaped around a beauty-industry SME. The sample books used in development look like this:

| | |
|---|---|
| Business | Beauty retail and services, Singapore |
| Currency | SGD |
| Opening cash | SGD 180,000 |
| Alert threshold | SGD 80,000 |
| Typical outflows | Monthly payroll, rent and overheads, product suppliers (some overseas), a term-loan repayment |
| Typical inflows | In-store and local customer receipts, irregular; larger receipts not every week |
| Sample alert | Week 7 projected cash SGD 62,000, under the SGD 80,000 threshold, because supplier payments land before the next large receipt |

Categories stay the same if the mix of local sales and overseas product purchases changes. The owner sets the threshold.

---

## What this version does not do

- A live bank feed. Numbers come from a file the owner uploads, or from transactions they confirm.
- A native iOS or Android app. The site works in the browser, including on a phone.
- Replacing Xero, QuickBooks, or the bank. It reads their exports.
- Multi-company switching.
- Editing a confirmed forecast cell in place. Changes go through an import, a reviewed transaction, or a scenario.

---

## Success

The owner opens CashLens and can answer three questions without a spreadsheet:

1. What is the cash balance likely to be for each of the next 13 weeks?
2. If it drops under the line they care about, what is causing it, and what can they do?
3. If a supplier payment or a receipt moves, does the rest of the quarter still hold?
