// Original local workspace data. An April date can roll into May without timezone conversion.
export const moduleStatuses = ["Planned", "Backlog", "In Progress"] as const;
type Status = (typeof moduleStatuses)[number];
type Kind = "System" | "Feature" | "Area";
export type ProjectModule = {
  id: number;
  name: string;
  kind: Kind;
  owner: string;
  domain: string;
  start: number;
  days: number;
  status: Status;
  done: number;
  total: number;
  favorite: boolean;
};

export const team = [
  "Mira Stone",
  "Amari Jones",
  "Simone Carter",
  "Nora Hale",
  "Lena Brooks",
  "Sofia Reyes",
  "Kenji Mori",
  "Nina Ortiz",
  "Eli Morgan",
  "Jonah Kim",
  "Rhea Chen",
];

const blueprint: [string, Kind, number, string, number, number, Status, number, number][] = [
  ["Access Matrix", "System", 3, "admin", 22, 14, "In Progress", 11, 26],
  ["API Console", "Feature", 4, "api", 12, 14, "In Progress", 29, 32],
  ["Block Library", "Feature", 5, "blocks", 24, 16, "Planned", 10, 30],
  ["Data Retention", "System", 6, "privacy", 27, 17, "Backlog", 7, 32],
  ["Docs Portal", "Area", 7, "docs", 21, 14, "In Progress", 2, 14],
  ["Help Center", "Area", 5, "help", 23, 18, "Planned", 9, 23],
  ["Integration Hub", "Area", 6, "integrations", 20, 14, "In Progress", 14, 24],
  ["License Billing", "Feature", 8, "billing", 18, 14, "In Progress", 21, 33],
  ["Pro Onboarding", "Feature", 9, "pro", 19, 14, "Backlog", 0, 18],
  ["Registry Sync", "System", 3, "registry", 17, 14, "Planned", 8, 32],
  ["Release Notes", "Area", 0, "updates", 15, 18, "In Progress", 15, 18],
  ["Sales Insights", "Feature", 10, "reports", 19, 21, "Backlog", 3, 19],
  ["Search Index", "System", 1, "search", 28, 10, "Planned", 5, 24],
  ["Service Health", "System", 4, "health", 26, 21, "In Progress", 6, 18],
  ["Team Directory", "Area", 2, "team", 8, 14, "In Progress", 22, 23],
  ["Usage Rules", "System", 1, "quotas", 26, 18, "Planned", 3, 16],
  ["Workspace Setup", "Area", 7, "workspace", 28, 14, "Backlog", 2, 16],
];

export const initialModules: ProjectModule[] = blueprint.map(
  ([name, kind, owner, subdomain, start, days, status, done, total], index) => ({
    id: index + 1,
    name,
    kind,
    owner: team[owner],
    domain: subdomain + ".bricklane.example",
    start,
    days,
    status,
    done,
    total,
    favorite: index < 2,
  }),
);

export const moduleMetrics = [
  {
    title: "Revenue",
    description: "Bricklane, 28 days",
    color: "#05b67f",
    aggregate: "sum",
    values: [
      1520, 1330, 1420, 2230, 2290, 2260, 2140, 2390, 2570, 2230, 2010, 2220, 2330, 2080, 2110,
      2350, 2350, 2250, 2510, 2230, 2320, 2550, 2340, 2630, 2570, 2420, 2440, 2310,
    ],
  },
  {
    title: "Signups",
    description: "Last 28 days",
    color: "#367dff",
    aggregate: "sum",
    values: [
      152, 105, 101, 112, 145, 165, 172, 163, 161, 154, 151, 163, 168, 171, 165, 145, 150, 162, 152,
      144, 141, 137, 158, 152, 164, 159, 163, 163,
    ],
  },
  {
    title: "Active Licenses",
    description: "Bricklane Cloud, 28 days",
    color: "#9255ed",
    aggregate: "latest",
    values: [
      3071, 3075, 3082, 3088, 3097, 3108, 3114, 3120, 3129, 3138, 3145, 3152, 3162, 3171, 3179,
      3183, 3197, 3204, 3217, 3224, 3232, 3239, 3244, 3255, 3261, 3266, 3280, 3297,
    ],
  },
] satisfies {
  title: string;
  description: string;
  color: string;
  aggregate: "sum" | "latest";
  values: number[];
}[];

export function moduleTotal(metric: (typeof moduleMetrics)[number]) {
  return metric.aggregate === "sum"
    ? metric.values.reduce((sum, count) => sum + count, 0)
    : (metric.values.at(-1) ?? 0);
}

export function progress(module: ProjectModule) {
  return module.total ? Math.round((module.done / module.total) * 100) : 0;
}

const formatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit" });
export function windowDates(module: ProjectModule) {
  const day = (n: number) => formatter.format(new Date(2026, 3, n));
  return day(module.start) + " - " + day(module.start + module.days);
}

export function moduleMatches(module: ProjectModule, query: string) {
  const fields = [module.name, module.owner, module.domain, module.kind, module.status]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => fields.includes(word));
}

export function newModule(modules: ProjectModule[], source?: ProjectModule): ProjectModule {
  const id = Math.max(0, ...modules.map((item) => item.id)) + 1;
  let number = id;
  let name: string;
  do {
    const suffix = source ? " copy " + number : " " + number;
    name = (source?.name ?? "Untitled module").slice(0, 80 - suffix.length).trimEnd() + suffix;
    number += 1;
  } while (renameError(modules, id, name));
  if (source) return { ...source, id, name, favorite: false };
  return {
    id,
    name,
    kind: "Feature",
    owner: team[0],
    domain: "draft-" + id + ".bricklane.example",
    start: 28,
    days: 14,
    status: "Backlog",
    done: 0,
    total: 1,
    favorite: false,
  };
}

export function renameError(modules: ProjectModule[], id: number, name: string) {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return "Enter a module name.";
  if (normalized.length > 80) return "Use at most 80 characters.";
  return modules.some((module) => module.id !== id && module.name.toLowerCase() === normalized)
    ? "Choose a unique module name."
    : "";
}

export function moduleReport(modules: ProjectModule[]) {
  return modules.map((item) => ({
    Module: item.name,
    Type: item.kind,
    Owner: item.owner,
    Domain: item.domain,
    Window: windowDates(item),
    Status: item.status,
    "Tasks done": item.done,
    Tasks: item.total,
    "Progress (%)": progress(item),
    Favorite: item.favorite ? "Yes" : "No",
  }));
}
