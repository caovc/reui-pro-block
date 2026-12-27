export const periods = ["This Month", "Last Month", "This Year", "Last Year"] as const;
export type Period = (typeof periods)[number];
export type LeadPeriod = Period | "All Time";
export type Renewal = { company: string; plan: "Enterprise" | "Pro"; days: number };

type SubscriptionReport = {
  revenue: number;
  subscriptions: number;
  tiers: [number, number, number];
  accounts: Renewal[];
};

export const subscriptionReports: Record<Period, SubscriptionReport> = {
  "This Month": {
    revenue: 128_400,
    subscriptions: 312,
    tiers: [60, 30, 10],
    accounts: [
      { company: "Birch Co", plan: "Enterprise", days: 3 },
      { company: "Cove LLC", plan: "Pro", days: 5 },
      { company: "Linden Inc", plan: "Pro", days: 7 },
    ],
  },
  "Last Month": {
    revenue: 119_200,
    subscriptions: 291,
    tiers: [55, 32, 13],
    accounts: [
      { company: "Nova LLC", plan: "Pro", days: 2 },
      { company: "Pike Co", plan: "Enterprise", days: 6 },
    ],
  },
  "This Year": {
    revenue: 784_600,
    subscriptions: 385,
    tiers: [56, 33, 11],
    accounts: [
      { company: "Reed Co", plan: "Pro", days: 1 },
      { company: "Moss Inc", plan: "Enterprise", days: 3 },
      { company: "Finn LLC", plan: "Enterprise", days: 4 },
      { company: "Arc Co", plan: "Pro", days: 6 },
    ],
  },
  "Last Year": {
    revenue: 1_023_900,
    subscriptions: 342,
    tiers: [62, 30, 8],
    accounts: [
      { company: "Bay Ltd", plan: "Enterprise", days: 2 },
      { company: "Lake LLC", plan: "Pro", days: 4 },
      { company: "Vela Inc", plan: "Pro", days: 5 },
    ],
  },
};

export function tierParts(tiers: [number, number, number]) {
  return [
    {
      label: "Free",
      value: tiers[0],
      color: "var(--color-teal-400)",
      text: "text-teal-600 dark:text-teal-400",
    },
    {
      label: "Pro",
      value: tiers[1],
      color: "var(--color-red-600)",
      text: "text-red-600 dark:text-red-400",
    },
    {
      label: "Enterprise",
      value: tiers[2],
      color: "var(--color-amber-400)",
      text: "text-amber-700 dark:text-amber-400",
    },
  ];
}

type LeadReport = { fresh: number; returning: number; source: string; conversion: number };
export const leadReports: Record<LeadPeriod, LeadReport> = {
  "All Time": { fresh: 2244, returning: 5880, source: "Direct", conversion: 10.5 },
  "This Month": { fresh: 54, returning: 198, source: "LinkedIn", conversion: 12.8 },
  "Last Month": { fresh: 72, returning: 168, source: "Google", conversion: 11.3 },
  "This Year": { fresh: 514, returning: 1728, source: "LinkedIn", conversion: 11.8 },
  "Last Year": { fresh: 923, returning: 2610, source: "Referrals", conversion: 10.2 },
};

export function leadShare({ fresh, returning }: Pick<LeadReport, "fresh" | "returning">) {
  const total = fresh + returning;
  const percentage = total > 0 ? Number(((100 * fresh) / total).toFixed(2)) : 0;
  return { total, percentage };
}
