import {
  invoiceMoney,
  invoiceUsd,
  type InvoiceCurrency,
} from "../data/grid-advanced-invoice-manager-model.ts";

export type TransferCurrency = InvoiceCurrency;
export const transferCurrencies: { code: TransferCurrency; label: string; flag: string }[] = [
  { code: "USD", label: "US dollar", flag: "🇺🇸" },
  { code: "EUR", label: "Euro", flag: "🇪🇺" },
  { code: "GBP", label: "British pound", flag: "🇬🇧" },
  { code: "CAD", label: "Canadian dollar", flag: "🇨🇦" },
];

export type Payee = {
  id: string;
  name: string;
  bank: string;
  suffix: string;
  purpose: string;
  country: string;
  flag: string;
  wallet?: boolean;
  history?: string;
};
export const payees: Payee[] = [
  {
    id: "maya",
    name: "Maya Ellis",
    bank: "Juniper Bank",
    suffix: "2814",
    purpose: "Consulting",
    country: "United States",
    flag: "🇺🇸",
    history: "Paid Apr 18",
  },
  {
    id: "noah",
    name: "Noah Bennett",
    bank: "Meadow Credit",
    suffix: "6492",
    purpose: "Contractor",
    country: "Canada",
    flag: "🇨🇦",
    history: "Paid May 03",
  },
  {
    id: "iris",
    name: "Iris Chen",
    bank: "Northshore",
    suffix: "3158",
    purpose: "Supplier",
    country: "United Kingdom",
    flag: "🇬🇧",
  },
  {
    id: "valley",
    name: "Valley Parts",
    bank: "Cedar Bank",
    suffix: "4207",
    purpose: "Parts invoice",
    country: "Germany",
    flag: "🇩🇪",
  },
  {
    id: "edge",
    name: "Edge Works",
    bank: "Meadow Credit",
    suffix: "7301",
    purpose: "Maintenance",
    country: "United States",
    flag: "🇺🇸",
    history: "New details",
  },
  {
    id: "morgan",
    name: "Morgan Park",
    bank: "Northshore",
    suffix: "9086",
    purpose: "Studio",
    country: "United Kingdom",
    flag: "🇬🇧",
  },
  {
    id: "ed",
    name: "Ed Torres",
    bank: "Juniper Bank",
    suffix: "6045",
    purpose: "Wholesale",
    country: "United States",
    flag: "🇺🇸",
  },
  {
    id: "euro",
    name: "Euro reserve",
    bank: "Cedar Bank",
    suffix: "7350",
    purpose: "Team wallet",
    country: "France",
    flag: "🇫🇷",
    wallet: true,
    history: "Paid Apr 11",
  },
  {
    id: "office",
    name: "Office wallet",
    bank: "Northshore",
    suffix: "0238",
    purpose: "Expenses",
    country: "Canada",
    flag: "🇨🇦",
    wallet: true,
  },
];

export const fundingSources = [
  { id: "wallet", title: "Operating balance", detail: "USD wallet balance", balance: 622 },
  { id: "debit", title: "Demo debit card", detail: "Juniper · •• 9142", balance: 410000 },
  { id: "bank", title: "Demo checking", detail: "Northshore · •• 6037", balance: 990000 },
];
export type FundingSource = (typeof fundingSources)[number];

// This local example never accepts an externally issued code.
export const demoCode = "482613";
export const transferFee = 113;
export const arrivals = ["By Thursday", "By Friday", "Next Monday"];

export type TransferDraft = {
  person: Payee;
  amount: string;
  source: FundingSource;
  memo: string;
  arrival: string;
  currency: TransferCurrency;
};

export function newTransfer(): TransferDraft {
  return {
    person: payees[0],
    amount: "1,842.35",
    source: fundingSources[0],
    memo: "BL-426 May supply",
    arrival: arrivals[0],
    currency: "USD",
  };
}

export function formatAmount(cents: number) {
  return (cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function findPayees(query: string, wallets = false) {
  const words = query.toLowerCase().trim().split(/\s+/);
  return payees.filter((person) => {
    if (wallets && !person.wallet) return false;
    const label = [person.name, person.bank, person.purpose, person.suffix, person.country]
      .join(" ")
      .toLowerCase();
    return words.every((word) => label.includes(word));
  });
}

export function money(cents: number, currency: TransferCurrency = "USD") {
  return invoiceMoney(cents, currency, true);
}

export function transferQuote(raw: string, currency: TransferCurrency, source: FundingSource) {
  // Use exact integer cents. Never round an extra fractional digit supplied by a user.
  const value = raw.trim();
  const match = /^(\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.(\d{0,2}))?$/.exec(value);
  if (!match) return null;
  const cents =
    Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (cents <= transferFee) return null;
  const debit = invoiceUsd(cents, currency);
  if (!debit || !Number.isSafeInteger(debit)) return null;
  return {
    cents,
    received: invoiceUsd(cents - transferFee, currency),
    debit,
    rate: invoiceUsd(100, currency) / 100,
    shortfall: Math.max(0, debit - source.balance),
    remaining: Math.max(0, source.balance - debit),
  };
}
