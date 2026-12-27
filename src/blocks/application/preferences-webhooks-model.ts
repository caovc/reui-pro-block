export const eventNames = [
  "Invoice paid",
  "Customer updated",
  "Subscription changed",
  "Payout completed",
  "Dispute opened",
];
export type EndpointDraft = { name: string; url: string; event: string };
export type Endpoint = EndpointDraft & {
  id: number;
  enabled: boolean;
  retry: boolean;
  lastMinutes: number | null;
  rotationDays: number;
  validityDays: number;
  revision: number;
};
export type DeliveryHint = { level: "Healthy" | "Warning" | "Critical"; detail: string };
const fixtures: [name: string, host: string, path: string, minutes: number, rotation: number][] = [
  ["Billing Pipeline", "events", "billing", 2, 12],
  ["Customer Ledger", "ingest", "customers", 5, 28],
  ["Subscription Orchestrator", "ops", "subscriptions", 8, 25],
  ["Finance Reconciliation", "ledger", "payouts", 11, 9],
  ["Risk Intake", "risk", "disputes", 47, 6],
];

export const initialEndpoints: Endpoint[] = fixtures.map(
  ([name, host, path, lastMinutes, rotationDays], index) => ({
    id: index + 1,
    name,
    url: "https://" + host + ".bricklane.example/webhooks/" + path,
    event: eventNames[index],
    enabled: index !== 3,
    retry: index === 2,
    lastMinutes,
    rotationDays,
    validityDays: index === 1 ? 45 : 30,
    revision: 1,
  }),
);

export function deliveryState(endpoint: Endpoint) {
  return !endpoint.enabled ? "Paused" : endpoint.retry ? "Retrying" : "Delivering";
}

export function deliveryHints(row: Endpoint) {
  const alerts: DeliveryHint[] = [];
  if (!row.enabled)
    return [
      {
        level: "Warning",
        detail: row.name + " is paused and not receiving new events.",
      } satisfies DeliveryHint,
    ];
  if (row.retry)
    alerts.push({
      level: "Critical",
      detail: row.name + " has deliveries waiting for retry review.",
    });
  const untilDue = row.validityDays - row.rotationDays;
  if (untilDue <= 0) alerts.push({ level: "Critical", detail: "Signing secret rotation is due." });
  else if (untilDue <= 5)
    alerts.push({
      level: "Warning",
      detail: "Signing secret rotation is due within " + untilDue + " days.",
    });
  else if (row.rotationDays >= 28)
    alerts.push({
      level: "Warning",
      detail:
        "Signing secret was rotated " + row.rotationDays + "d ago. Consider refreshing it soon.",
    });
  if (row.lastMinutes !== null && row.lastMinutes >= 30)
    alerts.push({
      level: "Warning",
      detail: "Last delivery landed " + row.lastMinutes + "m ago. Check if that delay is expected.",
    });
  if (!alerts.length)
    alerts.push({
      level: "Healthy",
      detail:
        row.name +
        (row.lastMinutes === null
          ? " is ready for the first event."
          : " is delivering subscribed events normally."),
    });
  return alerts;
}

export function changeEndpoint(row: Endpoint, action: "toggle" | "rotate" | "retry"): Endpoint {
  if (action === "toggle") return { ...row, enabled: !row.enabled };
  if (action === "rotate") return { ...row, rotationDays: 0, revision: row.revision + 1 };
  return row.enabled && row.retry ? { ...row, retry: false, lastMinutes: 0 } : row;
}

function cleanEndpoint(value: string) {
  const text = value.trim();
  if (!/^https:\/\/[^/?#]/i.test(text) || /[\s\\?#]/.test(text)) return "";
  try {
    const url = new URL(text);
    return url.username || url.password || !url.hostname ? "" : url.href;
  } catch {
    return "";
  }
}

export function endpointIssue(draft: EndpointDraft, others: Endpoint[]) {
  const name = draft.name.trim();
  if (!name) return "Enter an endpoint name.";
  if (others.some((row) => row.name.toLowerCase() === name.toLowerCase()))
    return "Choose a unique endpoint name.";
  const url = cleanEndpoint(draft.url);
  if (!url) return "Use an HTTPS endpoint without credentials, query strings or fragments.";
  if (others.some((row) => cleanEndpoint(row.url) === url))
    return "That endpoint URL already exists.";
  if (!eventNames.includes(draft.event)) return "Choose an event.";
  return "";
}

export function saveEndpoint(
  draft: EndpointDraft,
  rows: Endpoint[],
  existing?: Endpoint,
): Endpoint {
  const prior = existing ?? {
    id: Math.max(0, ...rows.map((row) => row.id)) + 1,
    enabled: true,
    retry: false,
    lastMinutes: null,
    rotationDays: 0,
    validityDays: 30,
    revision: 1,
  };
  return { ...prior, name: draft.name.trim(), url: cleanEndpoint(draft.url), event: draft.event };
}
