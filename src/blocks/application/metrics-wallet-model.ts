import { hundredths } from "./wizard-invoice-model.ts";

// Local holdings in USD cents. Top-ups are new USD, not exchange trades.
const openingHoldings = [
  { code: "USD", cents: 329309, color: "bg-white" },
  { code: "GBP", cents: 219539, color: "bg-indigo-400" },
  { code: "EUR", cents: 164654, color: "bg-blue-500" },
  { code: "JPY", cents: 219539, color: "bg-violet-600" },
  { code: "CNY", cents: 164654, color: "bg-fuchsia-600" },
];
const priorBalance = 1_038_500;

export function parseTopup(input: string) {
  const amount = hundredths(input);
  return amount && amount > 0 && amount <= 1_000_000 ? amount : null;
}

export function balanceChange(balance: number, prior = priorBalance) {
  return prior > 0 ? Number((((balance - prior) * 100) / prior).toFixed(1)) : null;
}

export function walletSummary(topup = 0) {
  const holdings = openingHoldings.map((item) => ({
    ...item,
    cents: item.cents + (item.code === "USD" ? topup : 0),
  }));
  const total = holdings.reduce((sum, item) => sum + item.cents, 0);
  // Distribute remaining percentage points to the largest fractional
  // remainders. Bar widths use the exact shares, not the rounded labels.
  const parts = holdings.map((item) => ({
    ...item,
    percent: Math.floor((item.cents * 100) / total),
    remainder: (item.cents * 100) % total,
  }));
  const remaining = 100 - parts.reduce((sum, item) => sum + item.percent, 0);
  for (const item of [...parts].sort((a, b) => b.remainder - a.remainder).slice(0, remaining))
    item.percent++;
  return { total, change: balanceChange(total), parts };
}
