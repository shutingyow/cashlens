# CashLens Prototype PRD

**Purpose:** Client validation only — not a build spec for production  
**Version:** v0.1  
**Owner:** [Your Name]  
**Last Updated:** May 2026  
**Prototype Target:** Ready for client testing by end of Week 4 of discovery sprint

---

## What This Document Is

This is a prototype PRD — scoped specifically for building a clickable or working demo to show SME clients. It is not a full product specification. The goal is to answer one question:

> **Do SME clients find this valuable enough that we should build it for real?**

Nothing in this document commits the team to production architecture, data infrastructure, or engineering resources. The prototype is a learning tool, not a deliverable.

---

## What We Are Prototyping

A standalone web-based interface that shows an SME owner their projected cash position over 13 weeks — with alerts when the forecast dips below a threshold, and a recommended action when it does.

The prototype uses **fictional but realistic data** for a representative SME. It does not connect to any live bank systems.

---

## Prototype Screens

### Screen 1 — Dashboard (Home)

**What it shows:**

- Company name and current date
- Current account balance (fictional)
- 13-week cash flow chart — bar or line chart showing projected weekly closing balance
- Weeks where balance drops below threshold highlighted in amber or red
- One active alert banner if threshold is breached within the next 4 weeks

**What it does not show:**

- Historical data beyond current balance
- Multiple accounts
- Any UOB branding or login flow — keep it clean for testing

**Questions this screen answers for the client:**

- Do you understand what you're looking at immediately?
- Is 13 weeks the right horizon or do you want shorter or longer?
- Is the chart the right way to show this or would a table work better for you?

---

### Screen 2 — Cash Flow Breakdown

**What it shows:**

- Week-by-week breakdown of projected inflows and outflows
- Inflows categorised simply: local customer receipts, overseas customer receipts
- Outflows categorised simply: local supplier payments, overseas supplier payments, payroll, rent and overheads, loan repayments
- Cross-border flows visually distinguished — different colour or label
- Ability to tap or click a week to see the underlying transactions driving that week's projection

**Questions this screen answers for the client:**

- Are these the categories that matter to your business?
- How important is the separation of local vs cross-border flows?
- Is there a category missing that would make this useful or useless?

---

### Screen 3 — Alert Detail

**What it shows:**

- Alert triggered: "Your projected cash balance drops to SGD X in week 7 — below your SGD Y threshold"
- Simple explanation of what is driving the shortfall: "Three overseas supplier payments totalling SGD Z are due in weeks 6 and 7 with no corresponding inflows forecast"
- Recommended action: one clear call to action — example options:
  - "Draw on your existing UOB overdraft facility — SGD X available"
  - "Speak to your Relationship Manager about a short-term credit line"
  - "Review your outstanding receivables — SGD X is overdue from customers"
- Dismiss or acknowledge button

**Questions this screen answers for the client:**

- Is the alert specific enough to be actionable or too vague?
- Would you act on this recommendation or ignore it?
- How far in advance would you want to be alerted — 2 weeks, 4 weeks, more?

---

### Screen 4 — Settings *(Optional, include if time allows)*

**What it shows:**

- Alert threshold setting — slider or input: "Alert me when my balance is forecast to drop below SGD ___"
- Notification preference — email, SMS, or in-app only
- Forecast horizon preference — 4 weeks, 8 weeks, 13 weeks

**Why include it:**

- Signals to clients that the product respects their preferences
- Generates useful data on what threshold SMEs actually set — valuable input for default settings

---

## Fictional SME Profile for Prototype

Use a consistent fictional company across all screens to make the prototype feel coherent and realistic.

| Attribute | Detail |
|---|---|
| Company name | Meridian Trading Pte Ltd |
| Industry | Trading — electronic components |
| Annual revenue | SGD 8M |
| Current balance | SGD 180,000 |
| Alert threshold | SGD 80,000 |
| Key flows | Monthly payroll SGD 45,000; overseas supplier payments from China and Malaysia every 6 weeks; local customer receipts irregular |
| Active alert | Week 7 cash position forecast at SGD 62,000 — below threshold |
| Reason for alert | Two China supplier payments totalling SGD 95,000 due in weeks 6–7; no large customer receipts forecast until week 9 |

---

## What the Prototype Does Not Need

Be ruthless about scope. The following are explicitly excluded:

- Live data connection of any kind
- Login or authentication
- Mobile app — web browser on a laptop is sufficient for client testing sessions
- Actual UOB systems integration
- Perfect visual design — functional and clear is enough
- Multiple SME profiles or user switching
- Export functionality
- Editable forecast inputs

If it is not on the screen list above, it is not in the prototype.

---

## Build Approach

**Recommended:** Coded HTML/CSS/JS prototype — feels more real than Figma slides when you put it in front of a client. Charts can be built with Chart.js or similar. All data hardcoded as JSON.

**Alternative if time is short:** Figma clickable prototype — faster to build, slightly less convincing in testing but perfectly adequate for this stage.

**Suggested timeline:** 5 working days to build, 2 days to refine before client sessions.

---

## How to Run Client Testing Sessions

**Who to recruit:** 10 SME owners or finance managers, sourced through willing RMs. Trading and manufacturing split ideally 60/40.

**Session length:** 30–45 minutes per session. In person preferred over video.

**Structure:**

1. **5 minutes** — brief context setting. Do not over-explain what CashLens is. Say: "We're exploring a tool that helps SME owners see their cash position ahead of time. I'd like to show you something and hear your honest reaction."
2. **20 minutes** — put the prototype in front of them. Ask them to narrate what they see. Do not guide them. Watch where they get confused, what they click first, what they ignore.
3. **10 minutes** — structured questions (see below)
4. **5 minutes** — open ended: "What would make this genuinely useful to you? What would make you never use it?"

**Questions to ask:**

- What do you think this is showing you?
- Would you check something like this weekly, monthly, or never — and why?
- What's missing that would make this actually useful in your day to day?
- Do you already have something that does this? What does it do that this doesn't?
- If you got an alert like the one on screen 3 — what would you actually do?
- Would you trust a projection like this from your bank?

**What to capture:**

- Direct quotes — especially scepticism and enthusiasm
- Confusion moments — where did they hesitate or misunderstand
- Feature requests — what did they ask for unprompted
- The trust question — did they express hesitation about the bank having this view

---

## Build / No-Build Decision Criteria

After 10 client sessions, use this simple framework to make the call:

| Signal | Build | Iterate Prototype | Pivot |
|---|---|---|---|
| Unprompted excitement | 6+ sessions | 3–5 sessions | 0–2 sessions |
| Would use weekly | 6+ sessions | 3–5 sessions | 0–2 sessions |
| Trusts bank as source | 7+ sessions | 4–6 sessions | 0–3 sessions |
| Clear unmet need confirmed | Yes | Partially | No |

- If you hit **Build** on 3 of 4 criteria — proceed to v1 engineering spec.
- If you hit **Iterate** on 2+ — refine prototype and test again with 5 new clients.
- If you hit **Pivot** on 2+ — return to problem discovery before building anything.

---

## What Success Looks Like From This Prototype

Not a polished product. Not a technical proof of concept.

**One clear answer to one question:**

> Do real SME clients, shown a realistic prototype, express genuine desire to use a cash flow forecasting tool from their bank — strongly enough to justify building it?

If yes — this PRD hands off to the full product PRD.  
If no — this document saved the team months of building the wrong thing.

Either outcome is a good outcome.
