import { tokenPools } from "./ops-spend-model.ts";
export const costPeriods = ["Last 7 Days", "Last 30 Days", "Last 90 Days"];
export const costViews = ["All Activity", "Budget Events", "Providers", "Prompts"];
const providers = [
  {
    purpose: "Routing and fallback",
    spend: 68200,
    limit: 65000,
    millions: 10000,
    color: "#9862f5",
  },
  { purpose: "Assistant reasoning", spend: 51400, limit: 60000, millions: 5100, color: "#518afe" },
  { purpose: "Nightly summaries", spend: 31900, limit: 37000, millions: 16400, color: "#2ac391" },
  {
    purpose: "Policy classification",
    spend: 21800,
    limit: 40000,
    millions: 20700,
    color: "#ffb74a",
  },
  { purpose: "Fast rewrite passes", spend: 12700, limit: 25000, millions: 11800, color: "#95a7bb" },
];

export function costState(amount: number, limit: number) {
  return amount > limit ? "Over Budget" : amount >= 0.8 * limit ? "Nearing Cap" : "Within Budget";
}
export function shortDollars(amount: number, precision = 1) {
  return "$" + (amount >= 1000 ? (amount / 1000).toFixed(precision) + "K" : amount.toFixed(0));
}
export function providerSpend(period: string) {
  const scale = period === costPeriods[0] ? 0.24 : period === costPeriods[2] ? 2.81 : 1;
  const budget = period === costPeriods[0] ? 7 / 30 : period === costPeriods[2] ? 3 : 1;
  return providers.map((provider, index) => {
    const { id, name } = tokenPools[index];
    const spend = Math.round(provider.spend * scale);
    const limit = Math.round(provider.limit * budget);
    const millions = Math.round(provider.millions * scale);
    return {
      ...provider,
      id,
      name,
      spend,
      limit,
      millions,
      unit: spend / millions,
      state: costState(spend, limit),
    };
  });
}

export function spendPace(period: string) {
  const routes = providerSpend(period);
  const totals = routes.reduce(
    (total, item) => ({
      spend: total.spend + item.spend,
      limit: total.limit + item.limit,
      millions: total.millions + item.millions,
    }),
    { spend: 0, limit: 0, millions: 0 },
  );
  const week = period === costPeriods[0];
  const quarter = period === costPeriods[2];
  const labels = week
    ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    : quarter
      ? ["Apr 1", "Apr 15", "May 1", "May 15", "Jun 1", "Jun 15", "QTD"]
      : ["W1", "W2", "W3", "W4", "MTD"];
  const curve = week
    ? [0.14, 0.22, 0.36, 0.42, 0.6, 0.85, 1]
    : quarter
      ? [0.12, 0.27, 0.5, 0.65, 0.77, 0.88, 1]
      : [0.12, 0.42, 0.56, 0.89, 1];
  const rows = labels.map((label, index) => ({
    label,
    spend: Math.round(totals.spend * curve[index]),
    budget: Math.round((totals.limit * (index + 1)) / labels.length),
  }));
  return {
    ...totals,
    routes,
    rows,
    percent: Math.round((100 * totals.spend) / totals.limit),
    unit: totals.spend / totals.millions,
  };
}
export type CostRecord = {
  id: string;
  name: string;
  scope: "Provider" | "Prompt" | "Policy" | "Route";
  provider: string;
  owner: string;
  spend: number;
  limit: number;
  millions: number;
  unit: number;
  state: string;
  minutes: number;
};
const owners = ["Nora Quinn", "Jai Santos", "Ellis Wood", "Robin Ash", "Daryl Park", "Lou Tan"];
// A prompt or route can share the same dollars as its provider. This ledger
// records changes, not additional spend to be added to the provider total.
const updates: [CostRecord["scope"], string, number, number, number, number][] = [
  ["Provider", "", 0, 0, 0, 8],
  ["Prompt", "Returns reply", 0, 42800, 40000, 12],
  ["Provider", "", 1, 0, 0, 18],
  ["Prompt", "Retention brief", 1, 34200, 39000, 24],
  ["Provider", "", 3, 0, 0, 31],
  ["Policy", "PII classification", 3, 7100, 9300, 45],
  ["Provider", "", 2, 0, 0, 67],
  ["Prompt", "Merchant handover", 0, 9800, 10400, 76],
  ["Route", "Evening spillover", 0, 2080, 1920, 93],
  ["Provider", "", 4, 0, 0, 117],
  ["Prompt", "Summary cleanup", 4, 2200, 3100, 139],
  ["Prompt", "Statement review", 2, 15100, 18000, 159],
  ["Route", "Short query path", 4, 1310, 5200, 185],
  ["Provider", "Beacon · batch", 1, 9300, 10500, 219],
  ["Prompt", "Invoice match", 2, 2700, 5000, 255],
  ["Prompt", "Topic labels", 3, 1120, 1600, 288],
  ["Policy", "Address redaction", 3, 3840, 4200, 305],
  ["Provider", "Harbor · backup", 0, 2860, 4500, 312],
  ["Prompt", "Escalation plan", 1, 4270, 4500, 344],
  ["Prompt", "Store handoff", 2, 1080, 2120, 390],
];
export function costActivity(period: string): CostRecord[] {
  const routes = providerSpend(period);
  return updates.map(([scope, name, pool, value, cap, minutes], i) => {
    const route = routes[pool];
    const spend = value ? Math.round((value * route.spend) / providers[pool].spend) : route.spend;
    const limit = cap ? Math.round((cap * route.limit) / providers[pool].limit) : route.limit;
    const millions = Math.round(spend / route.unit);
    return {
      id: name
        ? { Prompt: "PRM", Route: "RTE", Policy: "POL", Provider: "BUD" }[scope] + "-" + (6601 + i)
        : route.id,
      name: name || route.name,
      scope,
      provider: route.name,
      owner: owners[i % owners.length],
      spend,
      limit,
      millions,
      unit: spend / millions,
      state: costState(spend, limit),
      minutes,
    };
  });
}
export function costSubset(records: CostRecord[], view: string) {
  return records.filter((row) =>
    view === "Budget Events"
      ? row.state !== "Within Budget"
      : view === "Providers"
        ? row.scope === "Provider"
        : view === "Prompts"
          ? row.scope === "Prompt"
          : true,
  );
}
export function costExport(row: CostRecord, muted: boolean) {
  return {
    ID: row.id,
    Target: row.name,
    Scope: row.scope,
    Owner: row.owner,
    Provider: row.provider,
    Spend: row.spend,
    Budget: row.limit,
    State: row.state,
    "USD per 1M": row.unit.toFixed(2),
    "Millions of tokens": row.millions,
    "Minutes ago": row.minutes,
    Alerts: muted ? "Muted" : "On",
  };
}
