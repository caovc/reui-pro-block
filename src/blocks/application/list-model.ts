// Bricklane fixtures. Prices and transfers below are local examples.
export type Period = "weekly" | "all";
const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export function usd(value: number, precise = false) {
  return (precise ? currency : whole).format(value);
}

export const funds = [
  { name: "Northbank Cash", value: 7928400, color: "bg-teal-600" },
  { name: "Citrine Ventures", value: 3214900, color: "bg-amber-500" },
  { name: "Foxglove Fund", value: 1246300, color: "bg-orange-600" },
  { name: "Tern Capital", value: 975000, color: "bg-indigo-600" },
  { name: "Riverbend Income", value: 845600, color: "bg-sky-600" },
  { name: "Kite Treasury", value: 752450, color: "bg-rose-600" },
  { name: "Forge Reserve", value: 472800, color: "bg-slate-600" },
] as const;
export const fundRanges = ["Top 3 Funds", "Top 5 Funds", "All funds"] as const;
export type FundRange = (typeof fundRanges)[number];
export function fundRanking(range: FundRange) {
  const limit = range === "Top 3 Funds" ? 3 : range === "Top 5 Funds" ? 5 : funds.length;
  return [...funds].sort((a, b) => b.value - a.value).slice(0, limit);
}

export const quotes = [
  { symbol: "BTC", name: "Bitcoin", cents: 6412000, trend: [-0.3, 2.1], color: "bg-orange-500" },
  { symbol: "USDT", name: "Tether", cents: 100, trend: [1.2, -0.4], color: "bg-teal-600" },
  { symbol: "ALGO", name: "Algorand", cents: 18, trend: [-2.9, -4.2], color: "bg-zinc-700" },
  { symbol: "BNB", name: "BNB", cents: 32040, trend: [1.7, 3.1], color: "bg-amber-500" },
  { symbol: "SOL", name: "Solana", cents: 14280, trend: [4.8, 8.4], color: "bg-violet-600" },
  { symbol: "ETH", name: "Ethereum", cents: 284020, trend: [-1.3, 6.5], color: "bg-indigo-500" },
  { symbol: "LINK", name: "Chainlink", cents: 1262, trend: [0.9, -1.2], color: "bg-blue-600" },
  { symbol: "AVAX", name: "Avalanche", cents: 2840, trend: [3.2, -2.3], color: "bg-rose-500" },
] as const;
export type SymbolCode = (typeof quotes)[number]["symbol"];
export type Holdings = Partial<Record<SymbolCode, number>>;
const amounts: Record<Period, Holdings> = {
  weekly: { BTC: 52000, USDT: 590000000, ALGO: 2500000000, BNB: 4200000 },
  all: { BTC: 53400, USDT: 590000000, ALGO: 2400000000, BNB: 4300000 },
};

const scale = 1_000_000;
const maxUnits = 100_000 * scale;
export function parseHolding(text: string) {
  const s = text.trim();
  if (!/^(?:\d+(?:\.\d{1,6})?|\.\d{1,6})$/.test(s)) return null;
  const [integer, decimals = ""] = s.split(".");
  const units = Number(integer) * scale + Number(decimals.padEnd(6, "0"));
  return Number.isSafeInteger(units) && units > 0 && units <= maxUnits ? units : null;
}

export function addHolding(
  local: Holdings,
  symbol: SymbolCode,
  text: string,
): Holdings | undefined {
  const units = parseHolding(text);
  if (!units) return;
  const updated = units + (local[symbol] ?? 0);
  if (updated + Math.max(amounts.weekly[symbol] ?? 0, amounts.all[symbol] ?? 0) > maxUnits) return;
  return { ...local, [symbol]: updated };
}

export function portfolio(period: Period, local: Holdings) {
  return quotes.flatMap((quote) => {
    const units = (amounts[period][quote.symbol] ?? 0) + (local[quote.symbol] ?? 0);
    if (!units) return [];
    const value = Number((BigInt(quote.cents) * BigInt(units) + 500000n) / 1000000n) / 100;
    return [
      { ...quote, change: quote.trend[period === "weekly" ? 0 : 1], amount: units / scale, value },
    ];
  });
}

export const investments = [
  {
    name: "Vela Foundry",
    date: "Feb 8, 2026",
    sector: "Industrial Materials",
    change: 420000,
    color: "bg-teal-600",
  },
  {
    name: "Brook Realty",
    date: "Feb 7, 2026",
    sector: "Real Estate",
    change: 310000,
    color: "bg-amber-500",
  },
  {
    name: "Orbit Freight",
    date: "Feb 6, 2026",
    sector: "Transportation",
    change: 185000,
    color: "bg-violet-600",
  },
  {
    name: "Kite Finance",
    date: "Feb 5, 2026",
    sector: "Finance",
    change: -92000,
    color: "bg-orange-500",
  },
] as const;
export const movers = [
  {
    name: "Northline",
    city: "Barcelona, Spain",
    status: "Active",
    change: 1900000,
    color: "bg-teal-600",
  },
  {
    name: "Kindlefield",
    city: "Belo Horizonte, Brazil",
    status: "New",
    change: -2100000,
    color: "bg-orange-600",
  },
  {
    name: "Orbit Labs",
    city: "San Francisco, CA",
    status: "Active",
    change: 870000,
    color: "bg-zinc-800",
  },
  { name: "Facet", city: "Austin, TX", status: "On Hold", change: -530000, color: "bg-indigo-600" },
] as const;

type Company = (typeof investments)[number] | (typeof movers)[number];
export function findCompanies(rows: readonly Company[], query: string) {
  const words = query.trim().toLowerCase().split(/\s+/);
  return rows.filter((row) => {
    const terms = [row.name, ...("city" in row ? [row.city, row.status] : [row.date, row.sector])]
      .join(" ")
      .toLowerCase();
    return words.every((word) => terms.includes(word));
  });
}
