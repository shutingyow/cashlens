import { mutation } from "./_generated/server";

export const seedData = mutation({
  args: {},
  handler: async (ctx) => {
    // Idempotent: clear existing data first
    const existingProfiles = await ctx.db.query("companyProfile").collect();
    for (const p of existingProfiles) await ctx.db.delete(p._id);

    const existingWeeks = await ctx.db.query("cashFlowWeeks").collect();
    for (const w of existingWeeks) await ctx.db.delete(w._id);

    const existingAlerts = await ctx.db.query("alerts").collect();
    for (const a of existingAlerts) await ctx.db.delete(a._id);

    // Company profile
    await ctx.db.insert("companyProfile", {
      name: "Meridian Trading Pte Ltd",
      industry: "Trading — Electronic Components",
      currentBalance: 180000,
      alertThreshold: 80000,
      currency: "SGD",
    });

    // 13 weeks of cash flow data
    // Constraints from PRD:
    //   - Starts at SGD 180,000
    //   - Payroll SGD 45,000 monthly (~weeks 1, 5, 9, 13)
    //   - Overseas supplier payments (China) SGD 95,000 total in weeks 6–7
    //   - Malaysia supplier SGD 28,000 in week 4
    //   - No large customer receipts until week 9
    //   - Week 7 closing balance must be SGD 62,000 (below threshold SGD 80,000)
    //   - Recovery after week 9

    const weeks = [
      // Week 1
      {
        weekNumber: 1,
        label: "Week 1",
        openingBalance: 180000,
        inflows: {
          localCustomerReceipts: 32000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 12000,
          overseasSupplierPayments: 0,
          payroll: 45000,
          rentAndOverheads: 8500,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Apex Electronics Pte Ltd", amount: 18500, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Apex Electronics Pte Ltd" },
          { description: "Customer payment — Pacific Components Pte Ltd", amount: 13500, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Pacific Components Pte Ltd" },
          { description: "Local supplier — SG Parts Supply", amount: 12000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "SG Parts Supply" },
          { description: "Monthly payroll — 18 staff", amount: 45000, type: "outflow" as const, category: "Payroll", isCrossBorder: false },
          { description: "Office rent & utilities", amount: 8500, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 2
      {
        weekNumber: 2,
        label: "Week 2",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 19000,
          overseasCustomerReceipts: 24000,
        },
        outflows: {
          localSupplierPayments: 9500,
          overseasSupplierPayments: 0,
          payroll: 0,
          rentAndOverheads: 3200,
          loanRepayments: 6800,
        },
        transactions: [
          { description: "Customer payment — Horizon Tech Group", amount: 19000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Horizon Tech Group" },
          { description: "Export receipt — DataTech Vietnam Co.", amount: 24000, type: "inflow" as const, category: "Overseas Customer Receipts", isCrossBorder: true, counterparty: "DataTech Vietnam Co." },
          { description: "Local supplier — EastGate Components", amount: 9500, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "EastGate Components" },
          { description: "Business insurance & admin", amount: 3200, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
          { description: "Term loan repayment — UOB", amount: 6800, type: "outflow" as const, category: "Loan Repayments", isCrossBorder: false },
        ],
      },
      // Week 3
      {
        weekNumber: 3,
        label: "Week 3",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 14500,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 11000,
          overseasSupplierPayments: 0,
          payroll: 0,
          rentAndOverheads: 2800,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Straits Semiconductor", amount: 14500, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Straits Semiconductor" },
          { description: "Local supplier — Nanyang Electrical Supplies", amount: 11000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "Nanyang Electrical Supplies" },
          { description: "Software & subscriptions", amount: 2800, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 4
      {
        weekNumber: 4,
        label: "Week 4",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 22000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 6000,
          overseasSupplierPayments: 28000,
          payroll: 0,
          rentAndOverheads: 8500,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Metro Systems Pte Ltd", amount: 22000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Metro Systems Pte Ltd" },
          { description: "Local supplier — Omega Electronic Parts", amount: 6000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "Omega Electronic Parts" },
          { description: "Overseas supplier — Kuala Lumpur Components Sdn Bhd (Malaysia)", amount: 28000, type: "outflow" as const, category: "Overseas Supplier Payments", isCrossBorder: true, counterparty: "KL Components Sdn Bhd" },
          { description: "Office rent & utilities", amount: 8500, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 5
      {
        weekNumber: 5,
        label: "Week 5",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 17500,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 8000,
          overseasSupplierPayments: 0,
          payroll: 45000,
          rentAndOverheads: 3200,
          loanRepayments: 6800,
        },
        transactions: [
          { description: "Customer payment — Pinnacle Electronics", amount: 17500, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Pinnacle Electronics" },
          { description: "Local supplier — Alpha Wiring Co.", amount: 8000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "Alpha Wiring Co." },
          { description: "Monthly payroll — 18 staff", amount: 45000, type: "outflow" as const, category: "Payroll", isCrossBorder: false },
          { description: "Business insurance & admin", amount: 3200, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
          { description: "Term loan repayment — UOB", amount: 6800, type: "outflow" as const, category: "Loan Repayments", isCrossBorder: false },
        ],
      },
      // Week 6 — first China supplier payment
      {
        weekNumber: 6,
        label: "Week 6",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 11000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 5500,
          overseasSupplierPayments: 48000,
          payroll: 0,
          rentAndOverheads: 8500,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Beacon Technology", amount: 11000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Beacon Technology" },
          { description: "Local supplier — SG Parts Supply", amount: 5500, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "SG Parts Supply" },
          { description: "Overseas supplier — Shenzhen Micro Components Co. (China) — Instalment 1 of 2", amount: 48000, type: "outflow" as const, category: "Overseas Supplier Payments", isCrossBorder: true, counterparty: "Shenzhen Micro Components Co." },
          { description: "Office rent & utilities", amount: 8500, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 7 — second China supplier payment, balance drops to 62,000
      {
        weekNumber: 7,
        label: "Week 7",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 8000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 4000,
          overseasSupplierPayments: 47000,
          payroll: 0,
          rentAndOverheads: 3200,
          loanRepayments: 6800,
        },
        transactions: [
          { description: "Customer payment — Stratos Systems", amount: 8000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Stratos Systems" },
          { description: "Local supplier — EastGate Components", amount: 4000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "EastGate Components" },
          { description: "Overseas supplier — Shenzhen Micro Components Co. (China) — Instalment 2 of 2", amount: 47000, type: "outflow" as const, category: "Overseas Supplier Payments", isCrossBorder: true, counterparty: "Shenzhen Micro Components Co." },
          { description: "Business insurance & admin", amount: 3200, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
          { description: "Term loan repayment — UOB", amount: 6800, type: "outflow" as const, category: "Loan Repayments", isCrossBorder: false },
        ],
      },
      // Week 8 — tight, small inflows
      {
        weekNumber: 8,
        label: "Week 8",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 16000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 7000,
          overseasSupplierPayments: 0,
          payroll: 0,
          rentAndOverheads: 8500,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Pacific Components Pte Ltd", amount: 16000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Pacific Components Pte Ltd" },
          { description: "Local supplier — Nanyang Electrical Supplies", amount: 7000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "Nanyang Electrical Supplies" },
          { description: "Office rent & utilities", amount: 8500, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 9 — large customer receipt restores balance
      {
        weekNumber: 9,
        label: "Week 9",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 38000,
          overseasCustomerReceipts: 52000,
        },
        outflows: {
          localSupplierPayments: 9000,
          overseasSupplierPayments: 0,
          payroll: 45000,
          rentAndOverheads: 3200,
          loanRepayments: 6800,
        },
        transactions: [
          { description: "Customer payment — Apex Electronics Pte Ltd (overdue invoice)", amount: 38000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Apex Electronics Pte Ltd" },
          { description: "Export receipt — DataTech Vietnam Co. (bulk order)", amount: 52000, type: "inflow" as const, category: "Overseas Customer Receipts", isCrossBorder: true, counterparty: "DataTech Vietnam Co." },
          { description: "Local supplier — SG Parts Supply", amount: 9000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "SG Parts Supply" },
          { description: "Monthly payroll — 18 staff", amount: 45000, type: "outflow" as const, category: "Payroll", isCrossBorder: false },
          { description: "Business insurance & admin", amount: 3200, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
          { description: "Term loan repayment — UOB", amount: 6800, type: "outflow" as const, category: "Loan Repayments", isCrossBorder: false },
        ],
      },
      // Week 10
      {
        weekNumber: 10,
        label: "Week 10",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 21000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 10500,
          overseasSupplierPayments: 0,
          payroll: 0,
          rentAndOverheads: 8500,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Horizon Tech Group", amount: 21000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Horizon Tech Group" },
          { description: "Local supplier — Alpha Wiring Co.", amount: 10500, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "Alpha Wiring Co." },
          { description: "Office rent & utilities", amount: 8500, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 11
      {
        weekNumber: 11,
        label: "Week 11",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 26000,
          overseasCustomerReceipts: 18000,
        },
        outflows: {
          localSupplierPayments: 8500,
          overseasSupplierPayments: 0,
          payroll: 0,
          rentAndOverheads: 3200,
          loanRepayments: 6800,
        },
        transactions: [
          { description: "Customer payment — Metro Systems Pte Ltd", amount: 26000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Metro Systems Pte Ltd" },
          { description: "Export receipt — Kuala Lumpur Electronics Bhd", amount: 18000, type: "inflow" as const, category: "Overseas Customer Receipts", isCrossBorder: true, counterparty: "KL Electronics Bhd" },
          { description: "Local supplier — Omega Electronic Parts", amount: 8500, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "Omega Electronic Parts" },
          { description: "Business insurance & admin", amount: 3200, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
          { description: "Term loan repayment — UOB", amount: 6800, type: "outflow" as const, category: "Loan Repayments", isCrossBorder: false },
        ],
      },
      // Week 12
      {
        weekNumber: 12,
        label: "Week 12",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 19500,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 7000,
          overseasSupplierPayments: 0,
          payroll: 0,
          rentAndOverheads: 8500,
          loanRepayments: 0,
        },
        transactions: [
          { description: "Customer payment — Straits Semiconductor", amount: 19500, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Straits Semiconductor" },
          { description: "Local supplier — EastGate Components", amount: 7000, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "EastGate Components" },
          { description: "Office rent & utilities", amount: 8500, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
        ],
      },
      // Week 13
      {
        weekNumber: 13,
        label: "Week 13",
        openingBalance: 0,
        inflows: {
          localCustomerReceipts: 28000,
          overseasCustomerReceipts: 0,
        },
        outflows: {
          localSupplierPayments: 6500,
          overseasSupplierPayments: 0,
          payroll: 45000,
          rentAndOverheads: 3200,
          loanRepayments: 6800,
        },
        transactions: [
          { description: "Customer payment — Pinnacle Electronics", amount: 28000, type: "inflow" as const, category: "Local Customer Receipts", isCrossBorder: false, counterparty: "Pinnacle Electronics" },
          { description: "Local supplier — SG Parts Supply", amount: 6500, type: "outflow" as const, category: "Local Supplier Payments", isCrossBorder: false, counterparty: "SG Parts Supply" },
          { description: "Monthly payroll — 18 staff", amount: 45000, type: "outflow" as const, category: "Payroll", isCrossBorder: false },
          { description: "Business insurance & admin", amount: 3200, type: "outflow" as const, category: "Rent & Overheads", isCrossBorder: false },
          { description: "Term loan repayment — UOB", amount: 6800, type: "outflow" as const, category: "Loan Repayments", isCrossBorder: false },
        ],
      },
    ];

    // Calculate running balances
    let runningBalance = 180000;
    for (const week of weeks) {
      week.openingBalance = runningBalance;
      const totalInflows = week.inflows.localCustomerReceipts + week.inflows.overseasCustomerReceipts;
      const totalOutflows =
        week.outflows.localSupplierPayments +
        week.outflows.overseasSupplierPayments +
        week.outflows.payroll +
        week.outflows.rentAndOverheads +
        week.outflows.loanRepayments;
      const closingBalance = runningBalance + totalInflows - totalOutflows;

      await ctx.db.insert("cashFlowWeeks", {
        weekNumber: week.weekNumber,
        label: week.label,
        openingBalance: week.openingBalance,
        closingBalance,
        totalInflows,
        totalOutflows,
        inflows: week.inflows,
        outflows: week.outflows,
        transactions: week.transactions,
      });

      runningBalance = closingBalance;
    }

    // Credit facilities
    const existingFacilities = await ctx.db.query("creditFacilities").collect();
    for (const f of existingFacilities) await ctx.db.delete(f._id);

    await ctx.db.insert("creditFacilities", {
      name: "UOB Current Account Overdraft",
      facilityType: "overdraft",
      currency: "SGD",
      limitAmount: 150000,
      drawnAmount: 0,
      interestRatePercent: 7.5,
      ratePeriod: "per_annum",
      maturityDays: undefined,
      description: "Unsecured overdraft on current account. Activated automatically when balance falls below zero.",
      usageNote: "Available immediately. No drawdown notice required. Interest charged only on amount used.",
      isActive: true,
    });

    await ctx.db.insert("creditFacilities", {
      name: "UOB Trade Finance — Import LC/DA",
      facilityType: "trade_finance",
      currency: "SGD",
      limitAmount: 300000,
      drawnAmount: 120000,
      interestRatePercent: 2.8,
      ratePeriod: "per_90_days",
      maturityDays: 90,
      description: "Letter of Credit and Documents against Acceptance for overseas supplier payments. Currently supporting Shenzhen Micro Components Co. and KL Components Sdn Bhd.",
      usageNote: "SGD 120,000 drawn against current China and Malaysia supplier cycles. SGD 180,000 available for new import orders. 3–5 business days to activate for a new transaction.",
      isActive: true,
    });

    await ctx.db.insert("creditFacilities", {
      name: "UOB Invoice Financing — Receivables",
      facilityType: "invoice_financing",
      currency: "SGD",
      limitAmount: 200000,
      drawnAmount: 45000,
      interestRatePercent: 1.8,
      ratePeriod: "per_30_days",
      maturityDays: 30,
      description: "Finance up to 80% of approved invoice value from verified overseas and local buyers. Currently financing DataTech Vietnam Co. receivables.",
      usageNote: "SGD 45,000 drawn against DataTech Vietnam invoices. SGD 155,000 available. Submit eligible invoices to your RM for same-day approval on pre-approved buyers.",
      isActive: true,
    });

    // Active alert for week 7
    await ctx.db.insert("alerts", {
      isActive: true,
      weekNumber: 7,
      projectedBalance: 62000,
      threshold: 80000,
      causeTitle: "Large overseas supplier payments with no offsetting inflows",
      causeDetail:
        "Two payments to Shenzhen Micro Components Co. (China) totalling SGD 95,000 are due in Weeks 6 and 7. No large customer receipts are forecast until Week 9, leaving a projected shortfall of SGD 18,000 below your alert threshold.",
      recommendedActionType: "review_receivables",
      recommendedActionText: "Review your outstanding receivables",
      recommendedActionDetail:
        "SGD 38,000 is overdue from Apex Electronics Pte Ltd (invoice #INV-2024-0891, 22 days overdue). Chasing this payment before Week 6 would keep your balance above threshold through the supplier payment period.",
      isDismissed: false,
    });

    return { success: true, weeksSeeded: weeks.length };
  },
});
