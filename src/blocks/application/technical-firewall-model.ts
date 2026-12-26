/** Synthetic firewall history for a read-only preview. All addresses come from RFC 5737. */
import type {
  FilterField,
  FilterNode,
  FilterQuery,
  FilterRule,
} from "@/components/reui/filters/filters-types";

export type RuleAction = "Block" | "Allow" | "Challenge" | "Log";
export type RuleDraft = {
  name: string;
  description: string;
  action: RuleAction;
  query: FilterQuery;
  expiry: string;
  priority: string;
  enabled: boolean;
};

export const countries = {
  VN: "Vietnam",
  CA: "Canada",
  US: "United States",
  GB: "United Kingdom",
  DE: "Germany",
  BR: "Brazil",
  JP: "Japan",
  AU: "Australia",
};
const services = ["payments-api", "webhook-worker", "status-renderer", "ledger-worker"];
const methods = ["GET", "POST", "PUT", "HEAD"];
const lists = ["Office network", "Uptime monitors", "Partner services"];
const names = {
  ip: "ip.src",
  country: "ip.country",
  asn: "ip.asn",
  lists: "ip.lists",
  service: "http.service",
  method: "http.method",
  path: "http.path",
  userAgent: "http.user_agent",
  botScore: "client.bot_score",
  rate: "client.rate_per_minute",
};

export type FirewallEvent = {
  ray: string;
  timestamp: string;
  ip: string;
  country: keyof typeof countries;
  asn: number;
  lists: string[];
  service: string;
  method: string;
  path: string;
  userAgent: string;
  botScore: number;
  rate: number;
};

function options(values: string[]) {
  return values.map((value) => ({ value, label: value }));
}

export const fieldDefinitions: FilterField[] = [
  { id: "ip", label: "IP address", type: "text", placeholder: "192.0.2.42" },
  {
    id: "country",
    label: "Country",
    type: "select",
    options: Object.entries(countries).map(([value, label]) => ({ value, label })),
  },
  { id: "asn", label: "ASN", type: "number", placeholder: "64498" },
  { id: "lists", label: "IP list", type: "multiselect", options: options(lists) },
  { id: "service", label: "Service", type: "select", options: options(services) },
  { id: "method", label: "Method", type: "select", options: options(methods) },
  { id: "path", label: "Path", type: "text", placeholder: "/reports" },
  { id: "userAgent", label: "User agent", type: "text", placeholder: "User agent" },
  { id: "botScore", label: "Bot score", type: "number", placeholder: "1–99" },
  { id: "rate", label: "Rate per minute", type: "number", placeholder: "Requests" },
];

export function validateCondition(rule: FilterRule): string | null {
  const key = rule.path[0];
  const field = fieldDefinitions.find((item) => item.id === key);
  if (!field) return "Choose a field.";
  if (!rule.operator) return "Choose a condition.";
  if (rule.operator === "empty" || rule.operator === "not_empty") return null;
  const values = Array.isArray(rule.value) ? rule.value : [rule.value];
  if (!values.length || values.some((value) => value == null || String(value).trim() === ""))
    return "Enter a value.";
  if (key === "ip" && !/^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(String(rule.value)))
    return "Enter an IPv4 address.";
  if (
    key === "ip" &&
    String(rule.value)
      .split(".")
      .some((part) => Number(part) > 255)
  )
    return "Enter an IPv4 address.";
  if (
    field.options &&
    values.some((value) => !field.options?.some((option) => option.value === value))
  )
    return "Choose an available option.";
  if (field.type === "number") {
    const minimum = key === "rate" ? 0 : 1;
    const maximum = key === "botScore" ? 99 : key === "asn" ? 4294967295 : Number.MAX_SAFE_INTEGER;
    if (
      values.some(
        (value) =>
          typeof value !== "number" ||
          !Number.isSafeInteger(value) ||
          value < minimum ||
          value > maximum,
      )
    )
      return key === "botScore"
        ? "Enter a whole score from 1 to 99."
        : key === "asn"
          ? "Enter an ASN from 1 to 4294967295."
          : "Enter a non-negative whole rate.";
    if (rule.operator === "between" || rule.operator === "not_between") {
      if (values.length !== 2) return "Enter both bounds.";
      if (values[0] > values[1]) return "The first bound must not exceed the second.";
    }
  }
  return null;
}

/** Build the display and local predicate together, without evaluating user text as code. */
export function previewCondition(node: FilterNode): {
  expression: string;
  matches: (event: FirewallEvent) => boolean;
} | null {
  if (node.type === "group") {
    if (!node.rules.length) return null;
    const children = node.rules.map(previewCondition);
    const complete = children.filter((child) => child !== null);
    if (complete.length !== children.length) return null;
    const expression = complete
      .map((child, index) =>
        node.rules[index].type === "group" ? "(" + child.expression + ")" : child.expression,
      )
      .join(" " + node.combinator + " ");
    return {
      expression,
      matches: (event) =>
        node.combinator === "and"
          ? complete.every((child) => child.matches(event))
          : complete.some((child) => child.matches(event)),
    };
  }
  if (validateCondition(node)) return null;
  const key = node.path[0] as keyof typeof names;
  const values = Array.isArray(node.value) ? node.value : [node.value];
  const expected = String(values[0]);
  const number = Number(values[0]);
  const compare: Record<string, (actual: FirewallEvent[keyof typeof names]) => boolean> = {
    contains: (actual) => String(actual).includes(expected),
    not_contains: (actual) => !String(actual).includes(expected),
    starts_with: (actual) => String(actual).startsWith(expected),
    ends_with: (actual) => String(actual).endsWith(expected),
    is: (actual) => String(actual) === expected,
    is_not: (actual) => String(actual) !== expected,
    is_any_of: (actual) => values.includes(actual),
    is_none_of: (actual) => !values.includes(actual),
    has_any_of: (actual) => Array.isArray(actual) && values.some((value) => actual.includes(value)),
    has_all_of: (actual) =>
      Array.isArray(actual) && values.every((value) => actual.includes(value)),
    has_none_of: (actual) =>
      Array.isArray(actual) && !values.some((value) => actual.includes(value)),
    eq: (actual) => actual === number,
    neq: (actual) => actual !== number,
    gt: (actual) => Number(actual) > number,
    gte: (actual) => Number(actual) >= number,
    lt: (actual) => Number(actual) < number,
    lte: (actual) => Number(actual) <= number,
    between: (actual) => Number(actual) >= number && Number(actual) <= Number(values[1]),
    not_between: (actual) => Number(actual) < number || Number(actual) > Number(values[1]),
    empty: (actual) => !String(actual).length,
    not_empty: (actual) => !!String(actual).length,
  };
  if (!Object.hasOwn(compare, node.operator)) return null;
  const operand =
    node.operator === "empty" || node.operator === "not_empty"
      ? ""
      : " " + JSON.stringify(node.value);
  const expression = names[key] + " " + node.operator + operand;
  return {
    expression: node.negated ? "not (" + expression + ")" : expression,
    matches: (event) => compare[node.operator](event[key]) !== Boolean(node.negated),
  };
}

export const savedRule: RuleDraft = {
  name: "Block scanner probes",
  description: "Keep preview routes and sample clients off public services.",
  action: "Block",
  enabled: true,
  expiry: "Never",
  priority: "4 of 12",
  query: {
    id: "rule",
    type: "group",
    combinator: "or",
    rules: [
      { id: "private", type: "rule", path: ["path"], operator: "starts_with", value: "/private/" },
      { id: "preview", type: "rule", path: ["path"], operator: "contains", value: "/preview/" },
      { id: "test", type: "rule", path: ["userAgent"], operator: "contains", value: "TestClient" },
      {
        id: "archive",
        type: "rule",
        path: ["userAgent"],
        operator: "contains",
        value: "ArchiveReader",
      },
    ],
  },
};

const reviewEvents = [1, 9, 22, 34, 43, 52, 73, 87, 103];
const pool: [string, keyof typeof countries, number][] = [
  ["192.0.2.24", "CA", 64496],
  ["203.0.113.12", "VN", 64498],
  ["198.51.100.9", "US", 64497],
  ["203.0.113.81", "GB", 64499],
  ["192.0.2.77", "DE", 64500],
  ["198.51.100.221", "BR", 64501],
  ["192.0.2.13", "JP", 64502],
  ["203.0.113.19", "AU", 64503],
];

export const recentTraffic: FirewallEvent[] = Array.from({ length: 150 }, (_, i) => {
  const [ip, country, asn] = pool[i % pool.length];
  const sample = reviewEvents.indexOf(i);
  const path =
    sample >= 0 && sample % 4 === 0
      ? "/private/summary"
      : sample >= 0 && sample % 4 === 1
        ? "/reports/preview/daily"
        : ["/health", "/orders", "/invoices", "/reports", "/account", "/status", "/updates"][i % 7];
  return {
    ray: "deca26ed" + (777777 + i * 1711).toString(16).padStart(8, "0"),
    timestamp: new Date(Date.UTC(2026, 8, 29, 14, 19, 53) - i * 16000).toISOString(),
    ip,
    country,
    asn,
    lists: sample >= 0 || i % 3 !== 0 ? [] : [lists[(i / 3) % lists.length]],
    service: services[(i + 3) % services.length],
    method: sample >= 0 || path === "/health" ? "GET" : methods[i % methods.length],
    path,
    userAgent:
      sample >= 0 && sample % 4 === 2
        ? "TestClient/1.0"
        : sample >= 0 && sample % 4 === 3
          ? "ArchiveReader/2.0"
          : ["PaymentsClient/3.0", "Bricklane/8.1", "StatusClient/1.2"][i % 3],
    botScore: sample >= 0 ? 2 + sample : 12 + ((i * 17) % 87),
    rate: sample >= 0 ? 98 + sample * 4 : 2 + ((i * 7) % 150),
  };
});
export const sampledLog = recentTraffic.slice(0, 112);

const probe = previewCondition(savedRule.query)!;

export function requestDecision(event: FirewallEvent) {
  const checks = [
    { label: "Allowlist", hit: event.lists.includes("Office network"), verdict: "Allowed" },
    { label: "Blocklist", hit: false, verdict: "Blocked" },
    { label: "Allow health checks", hit: event.path === "/health", verdict: "Allowed" },
    {
      label: "Allow partner services",
      hit: event.lists.includes("Partner services"),
      verdict: "Allowed",
    },
    { label: "Block retired routes", hit: event.path === "/retired", verdict: "Blocked" },
    {
      label: savedRule.name,
      hit: probe.matches(event),
      verdict: "Blocked",
      expression: probe.expression,
    },
    { label: "Challenge traffic bursts", hit: event.rate > 100, verdict: "Challenged" },
    { label: "Default policy", hit: true, verdict: "Allowed" },
  ] as const;
  const index = checks.findIndex((check) => check.hit);
  const match = checks[index];
  const status = match.verdict === "Blocked" ? 403 : match.verdict === "Challenged" ? 429 : 200;
  return {
    steps: checks.slice(0, index + 1),
    match,
    status,
    expression: "expression" in match ? match.expression : undefined,
    json: JSON.stringify(
      {
        ray_id: event.ray,
        time: event.timestamp,
        verdict: match.verdict.toLowerCase(),
        matched: { label: match.label, action: match.verdict.toLowerCase() },
        status,
        client: {
          ip: event.ip,
          country: event.country,
          asn: event.asn,
          bot_score: event.botScore,
          rate_per_minute: event.rate,
          lists: event.lists,
        },
        request: {
          method: event.method,
          path: event.path,
          service: event.service,
          user_agent: event.userAgent,
        },
      },
      null,
      2,
    ),
  };
}
