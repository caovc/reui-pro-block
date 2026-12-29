export const routingPeriods = ["Last 7 Days", "Last 30 Days", "Last 90 Days"];
export type RouteRule = {
  id: string;
  rule: string;
  date: string;
  provider: string;
  scope: string;
  kind: string;
  policy: string;
  tokens: number;
  latency: number;
  status: "Healthy" | "Blocked" | "Paused";
};

const definitions: [string, string, string, string, string, number, number, RouteRule["status"]][] =
  [
    [
      "Retention health brief",
      "Beacon Reasoning",
      "Support",
      "Fallback",
      "Long context",
      3100000,
      2160,
      "Healthy",
    ],
    [
      "Refund safety check",
      "Cedar Guard",
      "Finance",
      "Guardrail",
      "Safety",
      1280000,
      696,
      "Blocked",
    ],
    [
      "Workspace digest",
      "Slate Summaries",
      "Platform",
      "Batch",
      "Scheduled",
      840000,
      8400,
      "Paused",
    ],
    [
      "Payment outlier notes",
      "Mosaic Batch",
      "Finance",
      "Primary",
      "Accounting",
      1840000,
      762,
      "Healthy",
    ],
    [
      "Help desk assistant",
      "Harbor Assistant",
      "Support",
      "Primary",
      "Drafting",
      2350000,
      941,
      "Healthy",
    ],
    [
      "Incident labeler",
      "Cedar Guard",
      "Platform",
      "Guardrail",
      "Escalation",
      636000,
      1070,
      "Healthy",
    ],
    [
      "Route selection",
      "Beacon Reasoning",
      "Support",
      "Fallback",
      "Overflow",
      1680000,
      1580,
      "Healthy",
    ],
  ];
export function routingRules(refresh: number): RouteRule[] {
  return definitions.map(
    ([rule, provider, scope, kind, policy, tokens, latency, status], index) => ({
      id: "ROUTE-" + (510 - index),
      rule,
      provider,
      scope,
      kind,
      policy,
      tokens,
      status,
      date: "Jun " + (8 + Math.ceil(index / 2)) + ", 2026",
      latency: latency + Math.round(Math.sin(refresh * (index + 1)) * 42),
    }),
  );
}

export const checks = [
  {
    title: "Primary Provider",
    owner: "Jai Santos",
    role: "Platform engineer",
    level: "High",
    status: "Healthy",
    note: "Primary route serving 76 percent",
    description: "Harbor resumed normal service after a brief retry spike.",
    reviewers: ["JS", "KW"],
    others: 1,
    comments: 5,
    due: "11:00",
  },
  {
    title: "Fallback Routing",
    owner: "Nora Quinn",
    role: "AI product lead",
    level: "Medium",
    status: "Watching",
    note: "Summary requests moved to backup",
    description: "ROUTE-504 shifted 17 percent of traffic at 09:25.",
    reviewers: ["NQ", "EW"],
    others: 2,
    comments: 3,
    due: "Today",
  },
  {
    title: "Guardrail Runner",
    owner: "Robin Ash",
    role: "Safety analyst",
    level: "High",
    status: "Blocked",
    note: "Refund review paused",
    description: "ROUTE-509 awaits a second policy review before release.",
    reviewers: ["RA", "NQ"],
    others: 1,
    comments: 2,
    due: "14:00",
  },
];

export function tokenSeries(period: string) {
  const index = routingPeriods.indexOf(period);
  const labels = [
    ["Jun 5", "Jun 6", "Jun 7", "Jun 8", "Jun 9", "Jun 10", "Jun 11"],
    ["May 13", "May 18", "May 23", "May 28", "Jun 2", "Jun 7", "Jun 11"],
    ["Mar 14", "Mar 29", "Apr 13", "Apr 28", "May 13", "May 28", "Jun 11"],
  ][index];
  const inbound = [
    [147, 183, 169, 192, 177, 193, 209],
    [114, 131, 146, 140, 165, 181, 196],
    [76, 95, 128, 121, 136, 158, 185],
  ][index];
  return labels.map((label, i) => ({
    label,
    input: inbound[i],
    output: Math.round(inbound[i] * 0.43),
    blocked: [9, 11, 13, 10, 12, 15, 14][i] + index - 1,
  }));
}

export function routeTime(revision: number) {
  const minute = (9 * 60 + 45 + revision) % 1440;
  return (
    String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0")
  );
}

export function latencyLabel(latency: number) {
  return latency >= 1000 ? (latency / 1000).toFixed(1) + "s" : latency + "ms";
}

export function exportRule(record: RouteRule) {
  return {
    Reference: record.id,
    Date: record.date,
    Rule: record.rule,
    Provider: record.provider,
    Scope: record.scope,
    Kind: record.kind,
    Tokens: record.tokens,
    Status: record.status,
    "p95 ms": record.latency,
  };
}
