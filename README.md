# CashLens

A 13-week cash-flow forecaster for SMEs: see a shortfall before it hits, understand
what's driving it, and get a clear next step.

Developed with a beauty-industry SME.

## Features
- **13-week forecast:** projected weekly closing balance, with weeks below your threshold flagged
- **Inflow/outflow breakdown:** receipts, supplier payments, payroll and overheads, with
  cross-border flows shown separately
- **Shortfall alerts:** what's driving the dip, and a recommended action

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
