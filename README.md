# CashLens

A 13-week cash-flow forecaster for SMEs: see a shortfall before it hits, understand
what's driving it, and get a clear next step.

Developed with a beauty-industry SME.

## Features
- **13-week forecast:** projected weekly closing balance, with weeks below your threshold flagged
- **Inflow/outflow breakdown:** receipts, supplier payments, payroll and overheads, with
  cross-border flows shown separately
- **Shortfall alerts:** what's driving the dip, and a recommended action
- **AI Invoice Scanning and Parsing:** upload invoices and transactions, AI will parse the details

<img width="1081" height="781" alt="Screenshot 2026-12-02 at 2 13 46 PM" src="https://github.com/user-attachments/assets/7c570f8a-21d9-4315-b273-66218cc712de" />
<img width="482" height="706" alt="Screenshot 2026-12-02 at 2 14 08 PM" src="https://github.com/user-attachments/assets/0fc12f33-7fd3-45bb-9400-1ce7d34d0966" />


## Stack
React, TypeScript, Vite, Recharts, Convex, Clerk

## Demo login

https://cashlens-peach.vercel.app

- Email: `demo+clerk_test@cashlens.app`
- Password: `Cashlens-demo`

The sign-in page has a button for this account. It is a shared demo login. The `+clerk_test` address is a Clerk test email, so it does not need a real inbox.

## Run locally
    cd cashlens
    npm install
    npx convex dev     # in one terminal
    npm run dev        # in another
