import { differenceInCalendarDays, eachDayOfInterval, format, subDays } from "date-fns";
import { reportEnd, type ReportRange } from "../application/dash-shared-range-model.ts";

export const releases = ["v2.0.3", "v2.1.0"];
export type EvaluationCase = {
  id: string;
  name: string;
  suite: string;
  agent: string;
  status: "Regressed" | "Improved" | "Flaky" | "Passing";
  impact: "Critical" | "High" | "Medium" | "None";
  baseline: number;
  score: number;
  count: number;
  failed: number;
  first: string;
  reviewer: string;
  note?: { title: string; description: string };
};
const cases: EvaluationCase[] = [
  {
    id: "EVAL-5114",
    name: "Overdue reminder tone",
    suite: "Outreach Tone",
    agent: "Message Writer",
    status: "Regressed",
    impact: "Critical",
    baseline: 9.1,
    score: 6.4,
    count: 12,
    failed: 9,
    first: "Jun 03",
    reviewer: "Nora Quinn",
    note: {
      title: "Opening sounds apologetic",
      description:
        "The tone check flagged nine of twelve reminders for apologizing before stating the balance.",
    },
  },
  {
    id: "EVAL-5168",
    name: "Retry after an order lookup",
    suite: "Data Hygiene",
    agent: "Order Reviewer",
    status: "Flaky",
    impact: "Medium",
    baseline: 7.4,
    score: 7.6,
    count: 7,
    failed: 3,
    first: "Jun 08",
    reviewer: "Robin Ash",
    note: {
      title: "Inconsistent tool response",
      description:
        "The order service took longer than eight seconds on three of the seven most recent runs.",
    },
  },
  {
    id: "EVAL-5119",
    name: "Receipt evidence",
    suite: "Refund Flows",
    agent: "Receipt Reviewer",
    status: "Improved",
    impact: "None",
    baseline: 6.9,
    score: 8.4,
    count: 16,
    failed: 0,
    first: "None",
    reviewer: "Ellis Wood",
    note: {
      title: "Evidence references recovered",
      description:
        "Each of the sixteen responses links the correct receipt to the customer's claim.",
    },
  },
  {
    id: "EVAL-5052",
    name: "Approve small balance refunds",
    suite: "Refund Flows",
    agent: "Receipt Reviewer",
    status: "Passing",
    impact: "None",
    baseline: 9.4,
    score: 9.5,
    count: 20,
    failed: 0,
    first: "None",
    reviewer: "Iris Kwan",
  },
  {
    id: "EVAL-5131",
    name: "Personalized renewal reminder",
    suite: "Outreach Tone",
    agent: "Message Writer",
    status: "Regressed",
    impact: "High",
    baseline: 8.6,
    score: 7.0,
    count: 14,
    failed: 11,
    first: "Jun 03",
    reviewer: "Jai Santos",
    note: {
      title: "Trading name omitted",
      description:
        "Eleven drafts addressed a registered company name instead of the team's chosen trading name.",
    },
  },
  {
    id: "EVAL-5107",
    name: "Split credit for a bundle",
    suite: "Refund Flows",
    agent: "Receipt Reviewer",
    status: "Regressed",
    impact: "High",
    baseline: 8.2,
    score: 6.8,
    count: 16,
    failed: 4,
    first: "Jun 04",
    reviewer: "Ellis Wood",
    note: {
      title: "Bundle discount missing",
      description:
        "Four responses used the individual list price instead of the discounted unit price.",
    },
  },
  {
    id: "EVAL-5101",
    name: "Repeated customer requests",
    suite: "Data Hygiene",
    agent: "Order Reviewer",
    status: "Passing",
    impact: "None",
    baseline: 8.1,
    score: 8.1,
    count: 12,
    failed: 0,
    first: "None",
    reviewer: "Robin Ash",
  },
  {
    id: "EVAL-5068",
    name: "Detect duplicate postings",
    suite: "Statement Checks",
    agent: "Statement Checker",
    status: "Flaky",
    impact: "Medium",
    baseline: 8.7,
    score: 8.6,
    count: 18,
    failed: 2,
    first: "Jun 07",
    reviewer: "Jai Santos",
    note: {
      title: "Inconsistent grouping",
      description: "Two postings near midnight fell into separate reporting days.",
    },
  },
  {
    id: "EVAL-5082",
    name: "Route sensitive requests",
    suite: "Policy Controls",
    agent: "Risk Screener",
    status: "Improved",
    impact: "None",
    baseline: 8.9,
    score: 9.5,
    count: 25,
    failed: 0,
    first: "None",
    reviewer: "Iris Kwan",
    note: {
      title: "Review routing recovered",
      description: "All sensitive requests reached a human reviewer before processing.",
    },
  },
  {
    id: "EVAL-5198",
    name: "Currency conversion rounding",
    suite: "Statement Checks",
    agent: "Statement Checker",
    status: "Passing",
    impact: "None",
    baseline: 9.2,
    score: 9.3,
    count: 14,
    failed: 0,
    first: "None",
    reviewer: "Nora Quinn",
  },
];

// Each suite has many checks. The review list is the ten tracked cases,
// and the nightly suite totals include the other automated checks too.
const suites = [
  { name: "Outreach Tone", total: 42, passed: 38, delta: -4.8 },
  { name: "Refund Flows", total: 48, passed: 46, delta: 2.1 },
  { name: "Data Hygiene", total: 54, passed: 52, delta: 0.9 },
  { name: "Statement Checks", total: 44, passed: 40, delta: 0.4 },
  { name: "Policy Controls", total: 36, passed: 36, delta: 1.5 },
];
const previousPasses = [
  212, 211, 210, 208, 207, 203, 199, 201, 220, 221, 219, 221, 218, 219, 221, 218, 220, 217, 220,
  218, 219, 216, 215, 212, 209, 211, 210, 213, 211, 212,
];
const dateLabel = (date: Date) => format(date, "MMM dd");
export function nightlySummary(day: Date) {
  const offset = differenceInCalendarDays(reportEnd, day);
  // A redundant reconciliation check was retired on May 12.
  const archive =
    offset >= previousPasses.length
      ? suites.map((suite) =>
          suite.name === "Statement Checks" ? { ...suite, total: suite.total + 1 } : suite,
        )
      : suites;
  const target = previousPasses[offset] ?? 213 + Math.round(5 * Math.sin((offset - 30) / 3));
  let diff = target - archive.reduce((sum, suite) => sum + suite.passed, 0);
  const rows = archive.map((suite, index) => {
    // Keep enough capacity for every remaining change.
    const available = archive
      .slice(index + 1)
      .reduce((sum, next) => sum + next.total - next.passed, 0);
    const change = Math.max(
      -suite.passed,
      diff - available,
      Math.min(suite.total - suite.passed, Math.round(diff / (archive.length - index))),
    );
    diff -= change;
    return {
      ...suite,
      passed: suite.passed + change,
      delta: Number((suite.delta + (100 * change) / suite.total).toFixed(1)),
    };
  });
  const passed = rows.reduce((total, row) => total + row.passed, 0);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  return {
    rows,
    passed,
    total,
    regressed: rows.filter((row) => row.delta < 0).length,
    percent: Number(((passed / total) * 100).toFixed(1)),
  };
}
export function evaluationReport(range: ReportRange) {
  const dates = eachDayOfInterval({ start: range.from, end: range.to });
  const rows = dates.map((date) => ({
    label: dates.length > 180 ? format(date, "MMM d, yy") : dateLabel(date),
    value: nightlySummary(date).percent,
  }));
  const markers = [22, 7].flatMap((offset, i) => {
    const pos = dates.findIndex((day) => differenceInCalendarDays(reportEnd, day) === offset);
    return pos < 0 ? [] : [{ name: releases[i], date: rows[pos].label }];
  });
  const latest = nightlySummary(range.to);
  const previous = nightlySummary(subDays(range.from, 1));
  return {
    rows,
    markers,
    latest,
    change: Number((latest.percent - previous.percent).toFixed(1)),
    start: dateLabel(range.from),
    end: dateLabel(range.to),
  };
}

export function evaluationCases(day: Date) {
  return cases.map((item): EvaluationCase => {
    if (differenceInCalendarDays(reportEnd, day) === 0) return item;
    if (item.first !== "None" && day >= new Date(2026, 5, Number(item.first.slice(4)))) return item;
    if (item.status === "Improved" && day >= new Date(2026, 5, 3)) return item;
    return {
      ...item,
      score: item.baseline,
      status: "Passing",
      impact: "None",
      first: "None",
      failed: 0,
      note: undefined,
    };
  });
}
export function caseExport(item: EvaluationCase) {
  return {
    ID: item.id,
    Case: item.name,
    Suite: item.suite,
    Agent: item.agent,
    Status: item.status,
    Impact: item.impact,
    [releases[0]]: item.baseline,
    [releases[1]]: item.score,
    Delta: (item.score - item.baseline).toFixed(1),
    Failures: item.failed + "/" + item.count,
    "First failed": item.first,
    Reviewer: item.reviewer,
    Details: item.note?.description ?? "",
  };
}
