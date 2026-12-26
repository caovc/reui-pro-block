import { addDays, differenceInCalendarDays, format, subDays } from "date-fns";
import { defaultReport, type ReportRange } from "./dash-shared-range-model.ts";

// Local telemetry fixtures, independent of the user's network.
export const signals = [
  {
    title: "Signal Risk",
    caption: "Threat Index",
    value: "Elevated",
    change: "+12.5%",
    note: "5 cases",
    variant: "destructive-light",
    color: "#f32942",
    data: [29, 31, 27, 40, 37, 41, 36, 39, 29],
  },
  {
    title: "Mesh Uptime",
    caption: "Service Health",
    value: "99.98%",
    change: "+0.2%",
    note: "58 zones",
    variant: "success-light",
    color: "#00af82",
    data: [73, 69, 74, 65, 67, 71, 69, 75, 81],
  },
  {
    title: "Edge Traffic",
    caption: "Scrubbed Load",
    value: "4.8 GB/s",
    change: "-3.1%",
    note: "clean flow",
    variant: "warning-light",
    color: "#f39100",
    data: [12, 21, 22, 31, 28, 32, 29, 27, 31],
  },
  {
    title: "Sensor Reach",
    caption: "Global Nodes",
    value: "18,420",
    change: "+6.8%",
    note: "93 regions",
    variant: "success-light",
    color: "#00af82",
    data: [33, 29, 41, 40, 35, 46, 37, 44, 42],
  },
] as const;

export const vectors = [
  { name: "Bot", blocked: 3520, watched: 6410 },
  { name: "Phish", blocked: 3080, watched: 7630 },
  { name: "DDoS", blocked: 5390, watched: 3430 },
  { name: "Inject", blocked: 2320, watched: 4950 },
  { name: "Auth", blocked: 4490, watched: 6990 },
  { name: "Probe", blocked: 1930, watched: 6010 },
  { name: "Exfil", blocked: 5840, watched: 3660 },
  { name: "Beacon", blocked: 3910, watched: 6620 },
  { name: "Day0", blocked: 1490, watched: 2890 },
];
export const lanes = [
  {
    name: "API Flood",
    service: "Edge WAF",
    state: "Mitigating",
    count: 4521,
    percent: 92,
    color: "#f7263a",
  },
  {
    name: "Mail Spoof",
    service: "Mail Relay",
    state: "Reviewing",
    count: 3102,
    percent: 64,
    color: "#f39100",
  },
  {
    name: "Cloud Probe",
    service: "Cloud API",
    state: "Queued",
    count: 1250,
    percent: 26,
    color: "#3077f6",
  },
  {
    name: "Mesh Beacon",
    service: "Int Node",
    state: "Watching",
    count: 420,
    percent: 9,
    color: "#00af82",
  },
];
const loads = [
  72, 69, 22, 18, 61, 71, 20, 26, 31, 70, 45, 88, 39, 25, 12, 33, 18, 28, 42, 36, 61, 68, 74, 70,
  91, 32, 82, 66, 51, 76, 48, 35, 70, 62, 56, 49, 37, 58, 71, 7, 11, 69, 34, 28, 40, 60, 17, 54, 63,
  19, 62, 67,
];
export function loadTier(value: number): "Normal" | "Warm" | "Critical" {
  if (value >= 86) return "Critical";
  if (value >= 76) return "Warm";
  return "Normal";
}
export const nodes = loads.map((value, index) => ({
  name: "N" + String(index).padStart(2, "0"),
  load: value,
  state: loadTier(value),
}));

// Two original thirty-day profiles with a small month-over-month growth rate.
// Daily and hourly displays use the same totals, including across DST changes.
const api = [
  80, 88, 87, 89, 66, 72, 82, 83, 85, 84, 80, 72, 64, 76, 77, 80, 78, 79, 67, 61, 72, 76, 72, 75,
  81, 65, 57, 80, 76, 71,
];
const hooks = [
  37, 43, 42, 44, 32, 35, 39, 39, 40, 41, 39, 35, 31, 36, 37, 37, 38, 37, 31, 28, 33, 37, 34, 36,
  39, 30, 27, 39, 35, 34,
];
const hours = [
  28, 25, 23, 20, 18, 23, 32, 50, 68, 80, 94, 96, 72, 84, 97, 87, 74, 66, 60, 57, 53, 43, 40, 34,
];

function dayTotals(date: Date) {
  const offset = differenceInCalendarDays(date, defaultReport.from);
  const index = ((offset % api.length) + api.length) % api.length;
  const scale = 1000 * Math.pow(1.053, offset / api.length);
  return { api: Math.round(api[index] * scale), webhooks: Math.round(hooks[index] * scale) };
}
function hourlyCounts(total: number, shift: number) {
  const sum = hours.reduce((a, b) => a + b, 0);
  let running = 0;
  return hours.map((_, i) => {
    const previous = Math.round((total * running) / sum);
    running += hours[(i + shift) % hours.length];
    return Math.round((total * running) / sum) - previous;
  });
}

export function networkFlow({ from, to }: ReportRange) {
  const count = differenceInCalendarDays(to, from) + 1;
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError("Choose a valid date range.");
  const hourly = count === 1;
  const acrossYears = from.getFullYear() !== to.getFullYear();
  const daily = Array.from({ length: count }, (_, index) => {
    const day = addDays(from, index);
    return {
      date: format(day, "yyyy-MM-dd"),
      name: format(day, acrossYears ? "MMM d yyyy" : "MMM d"),
      ...dayTotals(day),
    };
  });
  const total = daily.reduce((sum, row) => sum + row.api + row.webhooks, 0);
  const previous = daily.reduce((sum, _, i) => {
    const prior = dayTotals(subDays(from, count - i));
    return sum + prior.api + prior.webhooks;
  }, 0);
  const change = previous ? (100 * (total - previous)) / previous : 0;
  const requests = hourlyCounts(daily[0].api, 0);
  const deliveries = hourlyCounts(daily[0].webhooks, 2);
  const rows = hourly
    ? requests.map((value, i) => {
        const name = String(i).padStart(2, "0") + ":00";
        return { name, date: daily[0].date + " " + name, api: value, webhooks: deliveries[i] };
      })
    : daily;
  return { rows, hourly, change, total };
}

export function edgeReport(rows: ReturnType<typeof networkFlow>["rows"]) {
  return rows.map(({ date, api, webhooks }) => ({
    "Period start": date,
    "API requests": api,
    Webhooks: webhooks,
    Total: api + webhooks,
  }));
}
