import { STRATA_NOW_MS, type StrataEnvironment } from "../../templates/workflow/strata-domain.ts";
import {
  createStrataNeonDraft,
  validateStrataNeonDraft,
} from "../../templates/workflow/strata-source-providers.ts";
import {
  createStrataSourcesState,
  type StrataSource,
  type StrataSourceDataset,
  type StrataSourcesState,
} from "../../templates/workflow/strata-sources-model.ts";

export interface Dataset extends StrataSourceDataset {
  upstream?: string;
  accepted?: boolean;
}

export interface Connection extends StrataSource {
  datasets: Dataset[];
  code?: string;
  rotation?: number;
  alertOnFailure?: boolean;
}

export interface Connections extends StrataSourcesState {
  sources: Connection[];
}

export function createConnections(): Connections {
  const state: Connections = createStrataSourcesState();
  // Both samples include a pending field on a linked table.
  for (const [index, source] of state.sources.entries()) {
    source.code = "CON-" + (100 + index);
    source.datasets = source.datasets.map((dataset): Dataset => {
      const drift =
        dataset.state === "drifted" || ["refunds", "public.refunds"].includes(dataset.name);
      return drift ? { ...dataset, state: "drifted", upstream: "review_code" } : dataset;
    });
  }
  return state;
}

export function duplicateConnection(state: Connections, source: Connection): Connections {
  let serial = state.sequence;
  const stem = source.name.slice(0, 64);
  const used = new Set(state.sources.map((record) => record.name.toLowerCase()));
  while (used.has(`${stem}-copy-${serial}`.toLowerCase())) serial++;
  const id = "copy-" + serial;
  const copy: Connection = {
    ...source,
    id,
    code: "CON-" + serial,
    name: `${stem}-copy-${serial}`,
    syncEnabled: false,
    rotation: 0,
    lastAttemptMs: STRATA_NOW_MS,
    datasets: source.datasets.map((row, index) => ({ ...row, id: `${id}-dataset-${index}` })),
  };
  return { ...state, sources: [...state.sources, copy], sequence: serial + 1 };
}

export function removeConnection(state: Connections, id: string): Connections {
  return {
    ...state,
    sources: state.sources.filter((source) => source.id !== id),
    runs: state.runs.filter((run) => run.sourceId !== id),
    history: state.history.filter((day) => day.sourceId !== id),
  };
}

export function editConnection(
  state: Connections,
  id: string,
  update: (source: Connection) => Connection,
): Connections {
  return {
    ...state,
    sources: state.sources.map((source) => (source.id === id ? update(source) : source)),
  };
}

// An unlinked table still has a pending column when the user links it again.
export function changeDataset(
  source: Connection,
  id: string,
  change: { linked: boolean } | { accepted: boolean },
): Connection {
  const datasets = source.datasets.map((dataset): Dataset => {
    if (dataset.id !== id) return dataset;
    const accepted = "accepted" in change ? change.accepted : dataset.accepted;
    const linked = "linked" in change ? change.linked : dataset.state !== "unlinked";
    return {
      ...dataset,
      accepted,
      state: !linked ? "unlinked" : dataset.upstream && !accepted ? "drifted" : "in-sync",
    };
  });
  return { ...source, datasets };
}

export const intervals = {
  "Every 15m": 15,
  Hourly: 60,
  "Every 6h": 360,
  Daily: 1440,
  Streaming: 0,
};

export function nextSync(source: Connection) {
  if (!source.syncEnabled) return "Paused";
  const interval = intervals[source.cadence as keyof typeof intervals];
  if (!interval) return source.cadence;
  const step = interval * 60_000;
  const elapsed = STRATA_NOW_MS - source.lastAttemptMs;
  const time = source.lastAttemptMs + (Math.floor(elapsed / step) + 1) * step;
  return utc(time);
}

export function utc(ms: number) {
  return new Date(ms).toISOString().slice(11, 16) + " UTC";
}

export type Configuration = {
  name: string;
  environment: StrataEnvironment;
  endpoint: string;
  cadence: string;
  ownerId: string;
  alertOnFailure: boolean;
};

export function configuration(source: Connection): Configuration {
  const { name, environment, endpoint, cadence, ownerId, alertOnFailure = true } = source;
  return { name, environment, endpoint, cadence, ownerId, alertOnFailure };
}

export function authorization(source: Connection) {
  if (source.category === "Databases") return "Password";
  if (source.provider === "Stripe") return "API key";
  return "OAuth";
}

export function configurationErrors(
  source: Connection,
  config: Configuration,
  sources: Connection[],
  creating: boolean,
) {
  const errors: { name?: string; endpoint?: string } = {};
  const name = config.name.trim().toLowerCase();
  if (!name) errors.name = "Enter a connection name.";
  else if (
    sources.some((item) => (creating || source.id !== item.id) && item.name.toLowerCase() === name)
  ) {
    errors.name = "This connection name is already in use.";
  }
  if (source.category === "Databases") {
    const endpoint = config.endpoint.trim();
    const redis = source.provider === "Redis";
    const port = redis && /:(\d{1,5})$/.exec(endpoint);
    const host = port ? endpoint.slice(0, port.index) : endpoint;
    const validation = validateStrataNeonDraft({ ...createStrataNeonDraft(), host });
    if (redis && (validation.host || (port && (+port[1] === 0 || +port[1] > 65535)))) {
      errors.endpoint = "Enter a Redis hostname with an optional port from 1 to 65535.";
    } else if (validation.host) {
      errors.endpoint = validation.host;
    }
  }
  return errors;
}

const sampleFields: Record<string, string[]> = {
  charges: ["id", "amount", "currency", "status", "receipt_email", "created"],
  balance_transactions: ["id", "amount", "currency", "fee", "created"],
  refunds: ["id", "charge_id", "amount", "status", "created"],
  payouts: ["id", "amount", "status", "created"],
  disputes: ["id", "charge_id", "status", "created"],
  customers: ["id", "email", "created"],
  "public.orders": ["id", "email", "amount", "status", "created"],
  "public.line_items": ["id", "order_id", "amount", "currency"],
  "public.refunds": ["id", "order_id", "amount", "status"],
  "public.sessions": ["id", "email", "status", "created"],
  users: ["id", "email", "status", "created"],
};

const types: Record<string, string> = {
  amount: "decimal(12,2)",
  fee: "decimal(12,2)",
  created: "timestamp",
  currency: "char(3)",
};

function quote(name: string) {
  return '"' + name.replaceAll('"', '""') + '"';
}

function sampleCell(field: string, index: number, masked: boolean) {
  switch (field) {
    case "id":
      return `row_${index}`;
    case "order_id":
      return `ord_${index + 200}`;
    case "charge_id":
      return `ch_${index + 900}`;
    case "amount":
      return (((index * 1_376) % 120_000) / 100).toFixed(2);
    case "fee":
      return ((index % 12) + 1).toFixed(2);
    case "status":
      return ["pending", "succeeded", "succeeded", "failed"][index % 4];
    case "currency":
      return ["USD", "EUR", "GBP"][index % 3];
    case "receipt_email":
    case "email":
      return masked ? "m••••@bricklane.example" : `member${index}@bricklane.example`;
    case "created":
      return new Date(STRATA_NOW_MS - index * 6000).toISOString().slice(0, 19).replace("T", " ");
    case "review_code":
      return `R${index % 100}`;
    default:
      return "—";
  }
}

export function sampleData(dataset: Dataset, draw: number, masked: boolean) {
  const fields = sampleFields[dataset.name] ?? ["id", "status", "created"];
  const visible = dataset.upstream && dataset.accepted ? [...fields, dataset.upstream] : fields;
  const columns = visible.map((field) => ({
    field,
    type: types[field] ?? "text",
    private: field === "email" || field === "receipt_email",
  }));
  const start = 100 + draw * 8;
  const rows = Array.from({ length: 8 }, (_, row) =>
    columns.map(({ field }) => sampleCell(field, start + row, masked)),
  );
  const list = columns.map((column) =>
    column.private && masked
      ? `'m••••@bricklane.example' AS ${quote(column.field)}`
      : quote(column.field),
  );
  const table = dataset.name.split(".").map(quote).join(".");
  const query = `SELECT ${list.join(", ")} FROM ${table} LIMIT 8 OFFSET ${draw * 8};`;
  return { columns, rows, query };
}
