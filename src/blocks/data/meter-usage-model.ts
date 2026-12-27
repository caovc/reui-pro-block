import { invoiceCustomers, invoiceShift } from "./grid-advanced-invoice-manager-model.ts";
import { merchCsv } from "./grid-advanced-merch-review-model.ts";
import { historyBlob } from "../application/history-files.ts";
import { usageWorkbook } from "./meter-workbook.ts";

export const meterGroups = {
  "Usage Volume": ["API Calls", "Storage", "Bandwidth"],
  "Seat Based": ["Seats", "Active Users"],
  "Capacity Based": ["Compute Hours", "GPU Minutes"],
} as const;

export type Meter = (typeof meterGroups)[keyof typeof meterGroups][number];
export type MeterScope = Meter | "All Meters";

export const rates: Record<Meter, { unit: string; cents: number; limit: number }> = {
  "API Calls": { unit: "calls", cents: 200, limit: 400 },
  Storage: { unit: "GB", cents: 50, limit: 500 },
  Bandwidth: { unit: "GB", cents: 25, limit: 350 },
  Seats: { unit: "seats", cents: 2400, limit: 50 },
  "Active Users": { unit: "users", cents: 35, limit: 400 },
  "Compute Hours": { unit: "hrs", cents: 125, limit: 250 },
  "GPU Minutes": { unit: "min", cents: 15, limit: 900 },
};

export type UsageEvent = {
  id: string;
  customer: string;
  account: string;
  subscription: string;
  plan: string;
  cycle: string;
  date: string;
  time: string;
  meter: Meter;
  usage: number;
  cents: number;
  allowance: "Within" | "Over";
};

const quantities: [Meter, number[]][] = [
  ["API Calls", [218, 322, 189, 275, 451]],
  ["Storage", [230, 182, 349, 132, 408, 116, 134, 252, 184, 92]],
  ["Bandwidth", [197, 211, 380, 144, 236]],
  ["Seats", [27, 45, 58, 19, 31]],
  ["Active Users", [432, 130, 116, 317, 246]],
  ["Compute Hours", [215, 123, 402, 78, 67, 244, 98, 162, 239, 210]],
];

export const usageEvents: UsageEvent[] = quantities.flatMap(([meter, units], group) =>
  units.map((usage, index) => {
    const offset = 10 * group + index;
    const customer = invoiceCustomers[index];
    const plan = ["Growth", "Growth", "Scale", "Scale", "Enterprise"][index % 5];
    return {
      id: "UEV-" + (73520 - offset),
      customer: customer.name,
      account: "ACC-" + (5220 + index),
      subscription: "SUB-" + (6310 + index),
      plan,
      cycle: index % 5 === 2 || index % 5 === 4 ? "Annual" : "Monthly",
      date: invoiceShift("2026-06-12", -[0, 0, 1, 2, 3][index % 5]),
      time:
        String(8 + ((9 * index + group * 3 + 6) % 12)).padStart(2, "0") +
        ":" +
        String((offset * 17 + 21) % 60).padStart(2, "0"),
      meter,
      usage,
      cents: usage * rates[meter].cents,
      allowance: usage > rates[meter].limit ? ("Over" as const) : ("Within" as const),
    };
  }),
);

export function scopeEvents(scope: MeterScope, from: string, to: string) {
  return usageEvents.filter(
    (event) =>
      (scope === "All Meters" || event.meter === scope) && event.date >= from && event.date <= to,
  );
}

export function usageQuantity(event: UsageEvent) {
  return event.usage + (event.meter === "API Calls" ? "K " : " ") + rates[event.meter].unit;
}

export function eventValues(event: UsageEvent) {
  return [
    event.id,
    event.date,
    event.time,
    event.meter,
    event.customer,
    event.account,
    event.subscription,
    event.plan,
    event.cycle,
    event.meter === "API Calls" ? event.usage * 1000 : event.usage,
    rates[event.meter].unit,
    event.cents / 100,
    event.allowance,
  ];
}

export const exportFormats = ["CSV", "Excel", "PDF"] as const;
export type ExportFormat = (typeof exportFormats)[number];

export function usageReport(format: ExportFormat, events: UsageEvent[], label: string) {
  const columns = [
    "Event",
    "Date",
    "Time",
    "Meter",
    "Customer",
    "Account",
    "Subscription",
    "Plan",
    "Cycle",
    "Quantity",
    "Unit",
    "Amount (USD)",
    "Allowance",
  ];
  const rows = events.map(eventValues);
  if (format === "Excel") {
    return { name: "usage-events.xlsx", blob: usageWorkbook([columns, ...rows]) };
  }
  const name = format === "CSV" ? "usage-events.csv" : "usage-events.pdf";
  // At most forty events. The account reference keeps every line inside the
  // existing one-page report, even for the longest customer names.
  const content =
    format === "CSV"
      ? merchCsv(columns, rows)
      : [
          "Usage Ledger  /  " + label + "  /  " + events.length + " events",
          "Event   |   Date   |   Account   |   Meter   |   Usage   |   USD   |   Allowance",
          ...events.map((event) =>
            [
              event.id,
              event.date,
              event.account,
              event.meter,
              usageQuantity(event),
              (event.cents / 100).toFixed(2),
              event.allowance,
            ].join(" | "),
          ),
        ].join("\n");
  return { name, blob: historyBlob({ name, content }) };
}
