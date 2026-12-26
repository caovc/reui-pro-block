import { STRATA_NOW_MS } from "../../templates/workflow/strata-domain.ts";
import {
  SLO_DAY_MS,
  aggregateSloEvents,
  calculateSloBudget,
  classifySloBudget,
  sloOutageAllowanceSeconds,
  sloRequestAllowance,
  type SloEventBucket,
  type SloIndicator,
  type StrataSloDraft,
} from "../../templates/workflow/strata-slo-engine.ts";
import {
  createStrataSloState,
  strataSloDailyRequests,
} from "../../templates/workflow/strata-services-model.ts";

export type ObjectiveDraft = Omit<StrataSloDraft, "indicator"> & {
  indicator: SloIndicator | "correctness";
  threshold: number | null;
};

interface Incident {
  id: string;
  name: string;
  time: number;
  minutes: number;
  failures: number;
}

export interface ObjectiveRecord {
  id: string;
  values: ObjectiveDraft;
  muted: boolean;
  measured: ObjectiveDraft;
  buckets: SloEventBucket[];
  incidents: Incident[];
  excluded: string[];
}

export const indicatorNames = {
  availability: "Availability",
  latency: "Latency",
  freshness: "Freshness",
  correctness: "Correctness",
};

export const thresholds = {
  latency: { unit: "ms", initial: 300, step: 50 },
  freshness: { unit: "minutes", initial: 15, step: 1 },
};

export function thresholdFor(indicator: ObjectiveDraft["indicator"]) {
  return indicator === "latency" || indicator === "freshness" ? thresholds[indicator] : null;
}

export function blankObjective(): ObjectiveDraft {
  return {
    name: "",
    serviceId: "payments-api",
    ownerId: "sofia",
    indicator: "availability",
    threshold: null,
    goodEvent: "",
    objectivePct: 99.9,
    windowDays: 28,
    alertsEnabled: true,
    fastBurnEnabled: true,
    slowBurnEnabled: true,
  };
}

const hour = SLO_DAY_MS / 24;
const minute = hour / 60;

export function eventUnit(draft: ObjectiveDraft) {
  if (draft.indicator === "correctness") return "records";
  if (draft.indicator === "freshness") return "samples";
  return "requests";
}

export function estimateBudget(draft: ObjectiveDraft) {
  const volume = strataSloDailyRequests(draft.serviceId);
  const seconds = Math.floor(
    sloOutageAllowanceSeconds(draft.objectivePct, draft.windowDays) + 1e-6,
  );
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return {
    allowance: sloRequestAllowance(draft.objectivePct, draft.windowDays, volume),
    time: [hours && `${hours}h`, minutes && `${minutes}m`, `${seconds % 60}s`]
      .filter(Boolean)
      .join(" "),
  };
}

export const compactCount = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function utcDay(time: number) {
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

// The ledger objective has daily counts and two attributable incidents. Recent
// hours keep their individual observations for the multi-window burn rules.
function ledgerExample(id: string): ObjectiveRecord {
  const values: ObjectiveDraft = {
    ...blankObjective(),
    name: "Ledger write integrity",
    indicator: "correctness",
    serviceId: "ledger-worker",
    ownerId: "leila",
    goodEvent: "Ledger entries committed once, with matching debit and credit totals.",
    objectivePct: 99.99,
    windowDays: 30,
  };
  const incidents = [
    {
      id: "INC-317",
      name: "Journal replay backlog",
      time: STRATA_NOW_MS - 4 * SLO_DAY_MS + hour,
      minutes: 26,
      failures: 593,
    },
    {
      id: "INC-302",
      name: "Replica handover",
      time: STRATA_NOW_MS - 9 * SLO_DAY_MS + 3 * hour,
      minutes: 18,
      failures: 1154,
    },
  ];
  const daily = strataSloDailyRequests(values.serviceId);
  const buckets: SloEventBucket[] = [];
  for (let days = 30; days > 3; days--) {
    const startMs = STRATA_NOW_MS - days * SLO_DAY_MS;
    const endMs = startMs + SLO_DAY_MS;
    const incident = incidents.find((event) => event.time >= startMs && event.time < endMs);
    buckets.push({ sloId: id, startMs, endMs, total: daily, bad: 16 + (incident?.failures ?? 0) });
  }
  for (let left = 72; left > 0; left--) {
    const startMs = STRATA_NOW_MS - left * hour;
    const total = Math.floor((daily * left) / 24) - Math.floor((daily * (left - 1)) / 24);
    buckets.push({ sloId: id, startMs, endMs: startMs + hour, total, bad: left % 2 });
  }
  return { id, values, muted: false, measured: values, buckets, incidents, excluded: [] };
}

export function initialObjectives(): ObjectiveRecord[] {
  const { definitions, ledger } = createStrataSloState();
  const first = ledgerExample("SLO-110");
  return [
    first,
    ...definitions
      .filter((item) => item.id !== first.id)
      .map(({ id, muted, ...draft }) => {
        const values = { ...draft, threshold: thresholdFor(draft.indicator)?.initial ?? null };
        return {
          id,
          muted,
          values,
          measured: values,
          buckets: ledger.filter((item) => item.sloId === id),
          incidents: [],
          excluded: [],
        };
      }),
  ];
}

export function duplicateObjective(record: ObjectiveRecord, id: string): ObjectiveRecord {
  return {
    ...record,
    id,
    values: { ...record.values, name: record.values.name + " (copy)" },
    buckets: record.buckets.map((bucket) => ({ ...bucket, sloId: id })),
    excluded: [...record.excluded],
  };
}

export const burnWindows = [
  { label: "5 minutes", span: 5 * minute },
  { label: "30 minutes", span: 30 * minute },
  { label: "1 hour", span: hour },
  { label: "6 hours", span: 6 * hour },
  { label: "3 days", span: 72 * hour },
];

export function measureObjective(record: ObjectiveRecord) {
  const { values, measured } = record;
  // Editing the measurement source cannot reassign another service's history.
  if (
    values.serviceId !== measured.serviceId ||
    values.indicator !== measured.indicator ||
    values.threshold !== measured.threshold
  )
    return null;
  const { windowDays, objectivePct } = values;
  const start = STRATA_NOW_MS - windowDays * SLO_DAY_MS;
  const events = record.incidents.filter(
    (event) => event.time >= start && event.time < STRATA_NOW_MS,
  );
  const omitted = events.filter((event) => record.excluded.includes(event.id));
  const samples = record.buckets.map((bucket) => {
    const bad = omitted.reduce(
      (count, event) =>
        event.time >= bucket.startMs && event.time < bucket.endMs ? count - event.failures : count,
      bucket.bad,
    );
    return { ...bucket, bad };
  });
  function budget(from: number, to: number) {
    const counts = aggregateSloEvents(samples, from, to);
    return calculateSloBudget(objectivePct, counts.total, counts.bad);
  }
  const current = budget(start, STRATA_NOW_MS);
  if (current.remainingPct === null) return null;
  const daily = Array.from({ length: windowDays }, (_, index) => {
    const end = start + (index + 1) * SLO_DAY_MS;
    return { end, bad: budget(end - SLO_DAY_MS, end).bad };
  });
  let spent = 0;
  const remaining = daily.map(({ bad }) => {
    spent += bad;
    return 100 - (spent * 100) / current.allowedBad;
  });
  const hourly = Array.from({ length: 72 }, (_, index) => {
    const end = STRATA_NOW_MS - (71 - index) * hour;
    return budget(end - hour, end).burnRate ?? 0;
  });
  const rates = burnWindows.map(
    ({ span }) => budget(STRATA_NOW_MS - span, STRATA_NOW_MS).burnRate ?? 0,
  );
  const rules = [
    {
      name: "Fast Burn",
      action: "Page",
      channels: "1h + 5m",
      long: rates[2],
      short: rates[0],
      limit: 14.4,
      enabled: values.fastBurnEnabled,
    },
    {
      name: "Medium Burn",
      action: "Page",
      channels: "6h + 30m",
      long: rates[3],
      short: rates[1],
      limit: 6,
      enabled: values.fastBurnEnabled,
    },
    {
      name: "Slow Burn",
      action: "Ticket",
      channels: "3d + 6h",
      long: rates[4],
      short: rates[3],
      limit: 1,
      enabled: values.slowBurnEnabled,
    },
  ].map((rule) => ({
    ...rule,
    status:
      !values.alertsEnabled || !rule.enabled
        ? "Off"
        : record.muted
          ? "Muted"
          : rule.long > rule.limit && rule.short > rule.limit
            ? "Firing"
            : "Clear",
  }));
  const recent = budget(STRATA_NOW_MS - 3 * SLO_DAY_MS, STRATA_NOW_MS);
  const dailySpend = recent.bad / 3;
  const daysLeft =
    current.remainingBad <= 0 ? 0 : dailySpend ? current.remainingBad / dailySpend : null;
  const forecast = Array.from(
    { length: 7 },
    (_, index) => ((current.remainingBad - dailySpend * (index + 1)) / current.allowedBad) * 100,
  );
  return {
    ...current,
    health: classifySloBudget(current.remainingPct),
    events,
    daily,
    remaining,
    hourly,
    rates,
    rules,
    daysLeft,
    forecast,
  };
}

export type ObjectiveStats = NonNullable<ReturnType<typeof measureObjective>>;

// JSON also forms a YAML 1.2 document. A referenced SLI lets operators bind
// their own query without exporting fictitious production credentials.
export function openSlo(record: ObjectiveRecord) {
  const { id, values } = record;
  const metric = thresholdFor(values.indicator);
  return JSON.stringify(
    {
      apiVersion: "openslo/v1",
      kind: "SLO",
      metadata: {
        name: id.toLowerCase(),
        displayName: values.name,
        labels: { owner: values.ownerId },
      },
      spec: {
        service: values.serviceId,
        description: values.goodEvent || values.name,
        indicator: {
          ref: [
            values.serviceId,
            values.indicator,
            ...(metric ? [values.threshold, metric.unit] : []),
          ].join("-"),
        },
        timeWindow: [{ duration: `${values.windowDays}d`, isRolling: true }],
        budgetingMethod: "Occurrences",
        objectives: [{ target: Number((values.objectivePct / 100).toFixed(6)) }],
      },
    },
    null,
    2,
  );
}
