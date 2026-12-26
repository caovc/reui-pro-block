export const viewToggles = [
  { key: "autoSave", label: "Auto Save", detail: "Save roadmap edits automatically." },
  { key: "smartFilters", label: "Smart Filters", detail: "Suggest filters for the current view." },
  { key: "groupTotals", label: "Group Totals", detail: "Show the number of items in each group." },
  {
    key: "pinnedColumns",
    label: "Pinned Columns",
    detail: "Keep priority columns in view while scrolling.",
  },
] as const;

export const layouts = [
  { title: "Command Deck", detail: "Actions on the left with a wide status board." },
  { title: "Insight Rail", detail: "A focused review with details on the right." },
] as const;

export type ViewSettings = Record<(typeof viewToggles)[number]["key"], boolean> & {
  layout: (typeof layouts)[number]["title"];
};

const halfHours = Array.from(
  { length: 48 },
  (_, i) => String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"),
);

export const relayOptions = {
  start: halfHours,
  end: halfHours,
  clock: ["Asia/Tashkent", "Europe/Berlin", "America/New York", "Asia/Singapore"],
  channel: ["Workspace inbox", "Email digest", "Mobile push", "Incident room"],
  cadence: ["Hourly", "Twice daily", "Daily", "Manual only"],
  route: ["Ops brief", "Manager pulse", "Handoff thread", "Silent log"],
  delay: ["Immediate", "10 minutes", "30 minutes", "Next cycle"],
};
export type RelaySettings = Record<keyof typeof relayOptions, string> & {
  label: string;
  workdays: boolean;
  escalation: boolean;
  retry: boolean;
};

type Preferences = { view: ViewSettings; relay: RelaySettings };

export const defaults: Preferences = {
  view: {
    autoSave: true,
    smartFilters: true,
    groupTotals: false,
    pinnedColumns: true,
    layout: "Command Deck",
  },
  relay: {
    label: "Launch desk relay",
    start: "18:30",
    end: "08:00",
    clock: "Asia/Tashkent",
    channel: "Workspace inbox",
    cadence: "Twice daily",
    workdays: true,
    route: "Ops brief",
    escalation: true,
    delay: "10 minutes",
    retry: true,
  },
};

type StorageAccess = Pick<Storage, "setItem" | "getItem">;
const backup = new Map<string, string>();
const keys = { view: "bricklane:sheet-6:view:v1", relay: "bricklane:sheet-8:relay:v1" };

export function savePreferences<K extends keyof Preferences>(
  kind: K,
  values: Preferences[K],
  storage?: StorageAccess,
) {
  const raw = JSON.stringify(values);
  const key = keys[kind];
  try {
    (storage ?? window.sessionStorage).setItem(key, raw);
    backup.delete(key);
  } catch {
    // A storage-restricted preview can keep edits for this page's lifetime.
    backup.set(key, raw);
  }
}

export function loadPreferences<K extends keyof Preferences>(
  kind: K,
  storage?: StorageAccess,
): Preferences[K] {
  const key = keys[kind];
  const initial = defaults[kind];
  try {
    const raw = backup.get(key) ?? (storage ?? window.sessionStorage).getItem(key);
    if (!raw) return initial;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return initial;
    const stored = parsed as Record<string, unknown>;
    const fields = Object.entries(initial);
    if (fields.some(([name, expected]) => typeof stored[name] !== typeof expected)) return initial;
    if (kind === "view" && !layouts.some((item) => item.title === stored.layout)) return initial;
    if (
      kind === "relay" &&
      (!String(stored.label).trim() ||
        Object.entries(relayOptions).some(
          ([name, values]) => !values.includes(String(stored[name])),
        ))
    )
      return initial;
    return Object.fromEntries(fields.map(([name]) => [name, stored[name]])) as Preferences[K];
  } catch {
    return initial;
  }
}

export function metricSummary(
  activated: number,
  total: number,
  priorPercent: number,
  targetPercent: number,
) {
  const percent = Number(((activated / total) * 100).toFixed(1));
  return {
    percent,
    delta: Number((percent - priorPercent).toFixed(1)),
    readiness: Math.round((100 * percent) / targetPercent),
  };
}
