// A local 28-day sample. The last week's public totals are distributed across
// fictional agents, dates, and hours. No call records or transcripts are loaded.
export const callAgents = [
  { name: "Docs Support Agent", color: "#2878ea", calls: 190241, scope: "Support" },
  { name: "Website Agent", color: "#8b46ed", calls: 114921, scope: "Sales" },
  { name: "Billing Triage Agent", color: "#e88806", calls: 53908, scope: "Support" },
  { name: "Birch Studio", color: "#009b74", calls: 34656, scope: "Sales" },
  { name: "Store Assistant", color: "#ee2751", calls: 32024, scope: "Sales" },
  { name: "Onboarding Coach", color: "#009bb8", calls: 29591, scope: "Support" },
  { name: "Returns Concierge Agent", color: "#5950df", calls: 26691, scope: "Support" },
];

export const metrics = [
  "Calls",
  "Avg. duration",
  "Total cost",
  "Avg. cost per call",
  "Total LLM cost",
  "Avg. LLM cost",
] as const;
export type Metric = (typeof metrics)[number];
export const periods = ["Last 7 days", "Last 14 days", "Last 28 days"];
export const scopes = ["All agents", "Support", "Sales"];
export const intervals = ["Hourly", "Daily", "Weekly"];
export const defaultFilters = {
  period: periods[0],
  interval: intervals[1],
  scope: scopes[0],
  hours: "All Hours",
  days: "All Days",
};
export type CallFilters = typeof defaultFilters;
export type Totals = { calls: number; seconds: number; creditCents: number; llmCents: number };
type Hour = Totals & { day: number; hour: number; agent: string };
const dayMs = 86400000;
const firstDay = Date.UTC(2026, 6, 28);
const days = Array.from({ length: 28 }, (_, i) => {
  const day = new Date(firstDay + i * dayMs);
  return {
    iso: day.toISOString().slice(0, 10),
    weekend: day.getUTCDay() === 0 || day.getUTCDay() === 6,
    label:
      day.getUTCDate() + " " + day.toLocaleString("en-US", { timeZone: "UTC", month: "short" }),
  };
});
const blank = (): Totals => ({ calls: 0, seconds: 0, creditCents: 0, llmCents: 0 });

// Cumulative rounding conserves whole calls and cents in each partition.
function allot(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum) return weights.map(() => 0);
  let weight = 0;
  let assigned = 0;
  return weights.map((value) => {
    weight += value;
    const next = Math.round((total * weight) / sum);
    const part = next - assigned;
    assigned = next;
    return part;
  });
}

function week(index: number) {
  const sample = [81036, 79024, 77013, 71011, 52709, 43457, 77782];
  const counts = sample.map((base, i) =>
    Math.round(base * (1 - ((3 - index) * (3 + (i % 3))) / 100)),
  );
  const calls = counts.reduce((sum, n) => sum + n, 0);
  const quotas = allot(
    calls,
    callAgents.map(({ calls }) => calls),
  );
  const hours = [
    5, 4, 3, 3, 3, 5, 8, 13, 18, 22, 27, 25, 20, 24, 28, 26, 24, 19, 16, 13, 11, 9, 7, 6,
  ];
  const records = counts.flatMap((total, offset) => {
    const byAgent = allot(total, quotas);
    return callAgents.flatMap(({ name }, agent) => {
      quotas[agent] -= byAgent[agent];
      return allot(
        byAgent[agent],
        hours.map((weight, i) => weight + ((agent + offset + i * 2) % 4)),
      ).map((calls, hour) => ({
        agent: name,
        day: index * 7 + offset,
        hour,
        calls,
        weight: calls * (80 + agent * 6 + ((hour * 3 + offset) % 11)),
      }));
    });
  });
  const scale = calls / 482032;
  const seconds = allot(
    calls * (166 + index * 3),
    records.map((r) => r.weight),
  );
  const credits = allot(
    Math.round(20773200 * scale),
    records.map((r) => r.weight + r.hour * r.calls),
  );
  const llm = allot(
    Math.round(4634200 * scale),
    records.map((r) => r.weight + (r.day % 7) * r.calls),
  );
  return records.map(({ day, hour, agent, calls }, i) => ({
    day,
    hour,
    agent,
    calls,
    seconds: seconds[i],
    creditCents: credits[i],
    llmCents: llm[i],
  }));
}

export function callSample(): Hour[] {
  return [0, 1, 2, 3].flatMap(week);
}

export function measure(sum: Totals, metric: Metric) {
  if (!sum.calls) return 0;
  switch (metric) {
    case "Calls":
      return sum.calls;
    case "Avg. duration":
      return sum.seconds / sum.calls;
    case "Total cost":
      return sum.creditCents / 100;
    case "Avg. cost per call":
      return sum.creditCents / (sum.calls * 100);
    case "Total LLM cost":
      return sum.llmCents / 100;
    case "Avg. LLM cost":
      return sum.llmCents / (sum.calls * 100);
  }
}

export function displayMetric(value: number, metric: Metric) {
  const seconds = Math.round(value);
  switch (metric) {
    case "Avg. duration":
      return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    case "Avg. cost per call":
      return value.toFixed(2);
    case "Avg. LLM cost":
      return "$" + value.toFixed(3);
    case "Total LLM cost":
      return "$" + seconds.toLocaleString("en-US");
    default:
      return seconds.toLocaleString("en-US");
  }
}
export function metricUnit(metric: Metric) {
  return metric === "Total cost" || metric === "Avg. cost per call" ? "credits" : "";
}
function add(sum: Totals, record: Hour) {
  sum.calls += record.calls;
  sum.seconds += record.seconds;
  sum.creditCents += record.creditCents;
  sum.llmCents += record.llmCents;
}

export function analyzeCalls(records: Hour[], filters: CallFilters) {
  const total = blank();
  const agents = new Map<string, Totals>();
  const buckets = new Map<number, { label: string; start: string; total: Totals }>();
  const count = [7, 14, 28][periods.indexOf(filters.period)] ?? 7;
  const first = days.length - count;
  const selected = new Set(
    callAgents.filter((agent) => agent.scope === filters.scope).map((agent) => agent.name),
  );
  const hourly = filters.interval === "Hourly";
  const weekly = filters.interval === "Weekly";
  for (const record of records) {
    const { day, hour, agent } = record;
    if (day < first || (filters.scope !== "All agents" && !selected.has(agent))) continue;
    const business = hour >= 9 && hour < 18;
    if (
      (filters.hours === "Business Hours" && !business) ||
      (filters.hours === "After Hours" && business)
    )
      continue;
    if (
      (filters.days === "Weekdays" && days[day].weekend) ||
      (filters.days === "Weekends" && !days[day].weekend)
    )
      continue;
    const start = weekly ? day - ((day - first) % 7) : day;
    const key = start * 24 + (hourly ? hour : 0);
    let bucket = buckets.get(key);
    if (!bucket) {
      const time = hourly ? " " + String(hour).padStart(2, "0") + ":00" : "";
      const label = weekly
        ? days[start].label + " – " + days[start + 6].label
        : days[start].label + time;
      bucket = { label, start: days[start].iso + time, total: blank() };
      buckets.set(key, bucket);
    }
    const byAgent = agents.get(agent) ?? blank();
    agents.set(agent, byAgent);
    add(byAgent, record);
    add(bucket.total, record);
    add(total, record);
  }
  const ranked = callAgents.flatMap((agent) => {
    const sum = agents.get(agent.name);
    return sum ? [{ ...agent, total: sum, share: sum.calls / total.calls }] : [];
  });
  ranked.sort((a, b) => b.total.calls - a.total.calls);
  return {
    total,
    ranked,
    buckets: Array.from(buckets.entries())
      .sort(([a], [b]) => a - b)
      .map(([, value]) => value),
  };
}

export function callReport(buckets: ReturnType<typeof analyzeCalls>["buckets"]) {
  return buckets.map(({ start, total }) => ({
    "Period start (UTC)": start,
    Calls: total.calls,
    "Avg. seconds": Number(measure(total, "Avg. duration").toFixed(2)),
    "Cost (credits)": total.creditCents / 100,
    "Avg. credits": Number(measure(total, "Avg. cost per call").toFixed(4)),
    "LLM cost (USD)": total.llmCents / 100,
    "Avg. LLM cost (USD)": Number(measure(total, "Avg. LLM cost").toFixed(5)),
  }));
}
