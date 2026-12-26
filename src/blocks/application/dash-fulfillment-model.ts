import { addDays, differenceInCalendarDays, isAfter, isBefore, subDays } from "date-fns";

import { reportStart, reportEnd, type ReportRange } from "./dash-shared-range-model.ts";

// Calendar-day offsets keep the same report in every time zone, including DST changes.
// Two 30-day baselines with a repeating, balanced workload variation.
function snapshot(age: number) {
  const cycle = Math.floor(age / 30);
  const wave = [1, -2, 3, -4, 5, -1, 2, -3, 4, -5][age % 10];
  return {
    orders:
      (cycle === 0 ? 626 : 602 - (cycle % 6) + 1) + wave * 12 + Number(age % 30 < (cycle ? 6 : 17)),
    service: (cycle ? 93.8 - ((cycle - 1) % 3) : 94.6) + wave * 0.6,
    blocked: 34 + Math.floor((age % 120) / 6) + (age % 5),
    automatic: (cycle ? 65.6 - ((cycle - 1) % 5) : 70.2) - wave * 1.35,
  };
}

function summarize({ from, to }: ReportRange) {
  const days = differenceInCalendarDays(to, from) + 1;
  const end = differenceInCalendarDays(reportEnd, to);
  let orders = 0;
  let service = 0;
  let automatic = 0;
  for (let index = 0; index < days; index++) {
    const row = snapshot(end + index);
    orders += row.orders;
    service += row.service;
    automatic += row.automatic;
  }
  return {
    orders,
    service: Number((service / days).toFixed(1)),
    automatic: Number((automatic / days).toFixed(1)),
    blocked: snapshot(end).blocked,
  };
}

export function reportFor(range: ReportRange) {
  if (
    isAfter(range.from, range.to) ||
    isBefore(range.from, reportStart) ||
    isAfter(range.to, reportEnd)
  ) {
    throw new RangeError("Choose a range inside the reporting period.");
  }
  const previousEnd = subDays(range.from, 1);
  const previous = summarize({
    from: addDays(previousEnd, differenceInCalendarDays(range.from, range.to)),
    to: previousEnd,
  });
  return { current: summarize(range), previous, previousEnd };
}

export const statuses = ["On Time", "At Risk", "Delayed", "Blocked"] as const;
export type OrderStatus = (typeof statuses)[number];
export type Fulfillment = {
  id: number;
  name: string;
  hub: string;
  owner: string;
  customer: string;
  email: string;
  lane: string;
  stage: string;
  progress: number;
  automation: "Autopilot" | "Copilot" | "Manual";
  value: number;
  state: OrderStatus;
  due: string;
  notice?: boolean;
  escalated?: boolean;
};

export function orderMatches(item: Fulfillment, query: string) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  const words = [
    item.name,
    item.hub,
    item.owner,
    item.customer,
    item.email,
    item.lane,
    item.stage,
    item.automation,
    item.state,
  ]
    .join(" ")
    .toLowerCase();
  return terms.every((term) => words.includes(term));
}

export function orderExport(rows: Fulfillment[]) {
  return rows.map((item) => ({
    Order: item.name,
    Hub: item.hub,
    Owner: item.owner,
    Customer: item.customer,
    Email: item.email,
    Lane: item.lane,
    Stage: item.stage,
    "Progress (%)": item.progress,
    Automation: item.automation,
    "Value (USD)": item.value,
    State: item.state,
    Due: item.due,
    "Notice drafted": item.notice ? "Yes" : "No",
    Escalated: item.escalated ? "Yes" : "No",
  }));
}

export function createException(
  rows: Fulfillment[],
  customer: string,
  lane: string,
  value: string,
  status: OrderStatus,
): Fulfillment | null {
  const parsed = Number(value);
  if (
    !customer.trim() ||
    !lane.trim() ||
    !/^\d{1,8}(\.\d{1,2})?$/.test(value) ||
    parsed <= 0 ||
    !statuses.includes(status)
  )
    return null;
  const id = Math.max(84900, ...rows.map((item) => item.id)) + 1;
  return {
    id,
    name: "NSC-" + id,
    customer: customer.trim(),
    lane: lane.trim(),
    value: parsed,
    state: status,
    hub: "HQ-1",
    owner: "You",
    email: "Pending confirmation",
    stage: "Intake",
    progress: 0,
    automation: "Manual",
    due: "Pending review",
  };
}

export function updateOrders(rows: Fulfillment[], ids: number[], command: "Notify" | "Escalate") {
  return rows.map((item) => {
    if (!ids.includes(item.id)) return item;
    if (command === "Notify") return { ...item, notice: true };
    return {
      ...item,
      escalated: true,
      automation: "Manual" as const,
      state: "Blocked" as const,
      due: "Lead review",
    };
  });
}
