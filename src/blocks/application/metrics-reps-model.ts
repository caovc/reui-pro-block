import { format, isValid, parseISO } from "date-fns";

export const quarters = ["Q1 - 2024", "Q2 - 2024", "Q3 - 2024", "Q4 - 2024"] as const;
export type Quarter = (typeof quarters)[number];
type QuarterReport = {
  deals: number;
  revenue: number;
  conversion: number;
  pipeline: number;
  trends: [number, number, number];
  client: string;
  leads: number;
  start: string;
};

export const performance: Record<Quarter, QuarterReport> = {
  "Q1 - 2024": {
    deals: 17,
    revenue: 110_500,
    conversion: 57,
    pipeline: 61,
    trends: [2, -4, 6],
    client: "Elm Co",
    leads: 8,
    start: "2024-02-12",
  },
  "Q2 - 2024": {
    deals: 24,
    revenue: 172_000,
    conversion: 75,
    pipeline: 69,
    trends: [8, 4, 2],
    client: "Ivy LLC",
    leads: 2,
    start: "2024-05-13",
  },
  "Q3 - 2024": {
    deals: 27,
    revenue: 182_400,
    conversion: 72,
    pipeline: 76,
    trends: [12, 6, -3],
    client: "Finch Inc",
    leads: 3,
    start: "2024-08-12",
  },
  "Q4 - 2024": {
    deals: 31,
    revenue: 209_300,
    conversion: 74,
    pipeline: 84,
    trends: [15, 15, 2],
    client: "Oak Ltd",
    leads: 6,
    start: "2024-11-11",
  },
};

export function salesIndicators(report: QuarterReport) {
  return [
    { name: "Deals Closed", value: String(report.deals), trend: report.trends[0] },
    {
      name: "Revenue",
      value: "$" + (report.revenue / 1000).toFixed(1) + "k",
      trend: report.trends[1],
    },
    { name: "Conversion", value: report.conversion + "%", trend: report.trends[2] },
  ];
}

export const callTimes = ["09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00"];
export type FollowUp = { day: string; time: string; topic: string };

export function scheduleIssue(quarter: Quarter, entry: FollowUp, booked: FollowUp[]) {
  const day = parseISO(entry.day);
  if (
    !isValid(day) ||
    format(day, "yyyy-MM-dd") !== entry.day ||
    format(day, "QQQ - yyyy") !== quarter
  )
    return "Choose a date in " + quarter + ".";
  if (!callTimes.includes(entry.time)) return "Choose an available time.";
  if (!entry.topic.trim()) return "Enter a follow-up topic.";
  if (booked.some((item) => item.day === entry.day && item.time === entry.time))
    return "A follow-up is already scheduled at this time.";
  return "";
}

export function salesActivity(report: QuarterReport, booked: FollowUp[]) {
  return [
    ...booked.map((entry) => ({
      text: entry.topic + " · " + entry.time,
      when: format(parseISO(entry.day), "MMM d"),
      recent: false,
      positive: true,
    })),
    {
      text: "Closed deal with " + report.client + ".",
      when: "Today",
      recent: true,
      positive: true,
    },
    {
      text: report.leads + " new leads added to pipeline.",
      when: "Yesterday",
      recent: true,
      positive: true,
    },
    { text: "Follow-up scheduled.", when: "2 days ago", recent: false, positive: false },
  ];
}
