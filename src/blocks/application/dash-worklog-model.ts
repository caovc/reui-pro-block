import { addDays, format, isSameMonth, startOfWeek } from "date-fns";

export const firstWeek = new Date(2026, 2, 23);
export const workTypes = ["Client", "Internal", "Support"] as const;
export type Entry = { minutes: number; kind: (typeof workTypes)[number]; note: string };
export type Ledger = Record<string, Entry | undefined>;
export const teams = ["People", "Client delivery", "Product", "Operations", "Support"];
export const targets = ["Tracked time", "Under target", "On target", "Over target"];
export const billing = ["Billable status", "Mostly billable", "Mixed", "Internal only"];
export const emptyFilters = { query: "", team: teams[0], target: targets[0], billing: billing[0] };
export type WorkFilters = typeof emptyFilters;

export const coworkers = [
  { id: 1, name: "Amara Ortiz", role: "Client delivery lead", team: "Client delivery", target: 32 },
  { id: 2, name: "Theo Mercer", role: "Platform engineer", team: "Product", target: 40 },
  { id: 3, name: "Lena Hoffman", role: "Content systems editor", team: "Product", target: 30 },
  { id: 4, name: "Iris Calder", role: "Design systems lead", team: "Product", target: 32 },
  { id: 5, name: "Samir Vale", role: "Partner success manager", team: "Support", target: 35 },
  { id: 6, name: "Nina Flores", role: "Launch producer", team: "Client delivery", target: 28 },
  { id: 7, name: "Owen Hart", role: "QA automation engineer", team: "Product", target: 40 },
  { id: 8, name: "Cleo Warner", role: "Brand editor", team: "Operations", target: 26 },
  { id: 9, name: "Jules Park", role: "Revenue operations analyst", team: "Operations", target: 20 },
];

// Keep local day stamps, not UTC conversions that shift dates for some time zones.
export const monday = (day: Date) => startOfWeek(day, { weekStartsOn: 1 });
export function weekDays(start: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday(start), i);
    return {
      key: format(date, "yyyy-MM-dd"),
      title: format(date, "EEE, MMM d"),
      label: format(date, "EEEE, MMM d"),
    };
  });
}
export type WeekDay = ReturnType<typeof weekDays>[number];

export function weekText(start: Date) {
  const from = monday(start);
  const to = addDays(from, 6);
  return format(from, "MMM d") + " - " + format(to, isSameMonth(from, to) ? "d" : "MMM d");
}

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h ? h + "h" : "", m ? m + "m" : ""].filter(Boolean).join(" ") || "–";
}

export const logKey = (id: number, day: WeekDay) => id + "/" + day.key;

// Each row pairs a duration and type with a separate local work note.
const sample: [number[], string, string[]][] = [
  [
    [6.5, 5.5, 7, 6, 4.5],
    "CICCC",
    [
      "Account kickoff and migration plan",
      "Staffing review",
      "Pilot setup",
      "Escalation workshop",
      "Renewal draft",
    ],
  ],
  [
    [8, 8, 7.5, 8, 8],
    "CCCCC",
    [
      "Validate gateway recovery",
      "Retry queue",
      "Tenant synchronization",
      "Test sign-in states",
      "Add usage metrics",
    ],
  ],
  [
    [5, 4.5, 5, 3.5, 4],
    "ICICC",
    [
      "Editorial review",
      "Revise deployment guide",
      "Documentation cleanup",
      "Walkthrough script",
      "Email checklist",
    ],
  ],
  [
    [6, 6.5, 6, 6.5, 4],
    "CCICC",
    [
      "Review timesheet layout",
      "Usage review",
      "Pattern library audit",
      "Workspace themes",
      "Handoff edits",
    ],
  ],
  [
    [7, 7.5, 6.5, 8, 7],
    "SSCCS",
    [
      "Launch support desk",
      "Quarterly review prep",
      "Migration checklist",
      "Scoping session",
      "Support notes",
    ],
  ],
  [
    [5, 5.5, 5.5, 4, 4],
    "CCCIC",
    [
      "Plan editorial calendar",
      "Stage landing content",
      "Prepare asset list",
      "Team retrospective",
      "Follow up on launch",
    ],
  ],
  [
    [8, 8, 8, 6, 5, 2],
    "CCCSCS",
    [
      "Release test plan",
      "Verify import scenarios",
      "Check nested lists",
      "Cover launch queue",
      "Timesheet testing",
      "Follow up on weekend requests",
    ],
  ],
  [
    [4.5, 5, 4, 3.5, 4],
    "IICCI",
    [
      "Metadata review",
      "Editorial QA",
      "Customer interview notes",
      "Help center snippets",
      "Release copy",
    ],
  ],
  [
    [4, 4.5, 3.5, 3, 3],
    "ICCIC",
    [
      "Reconcile accounts",
      "Forecast growth",
      "Usage report",
      "Margin review",
      "Close delivery week",
    ],
  ],
];

export function seedLedger(): Ledger {
  const days = weekDays(firstWeek);
  const records: Ledger = {};
  sample.forEach(([hours, types, notes], person) => {
    hours.forEach((value, i) => {
      records[logKey(coworkers[person].id, days[i])] = {
        kind: types[i] === "C" ? "Client" : types[i] === "I" ? "Internal" : "Support",
        minutes: value * 60,
        note: notes[i],
      };
    });
  });
  return records;
}

export function weekRows(days: WeekDay[], ledger: Ledger) {
  return coworkers.map((person) => {
    const entries = days.map((day) => ledger[logKey(person.id, day)]);
    const minutes = entries.reduce((sum, entry) => sum + (entry?.minutes ?? 0), 0);
    const billable = entries.reduce(
      (sum, entry) => sum + (entry && entry.kind !== "Internal" ? entry.minutes : 0),
      0,
    );
    const ratio = minutes / (person.target * 60);
    return {
      ...person,
      entries,
      minutes,
      billable,
      percent: Math.round(ratio * 100),
      targetBand: ratio > 1 ? "Over target" : ratio >= 0.9 ? "On target" : "Under target",
      billingBand:
        minutes === 0
          ? ""
          : billable === 0
            ? "Internal only"
            : billable / minutes >= 0.75
              ? "Mostly billable"
              : "Mixed",
    };
  });
}

export type WeekRow = ReturnType<typeof weekRows>[number];
export function workMatches(item: WeekRow, filters: WorkFilters) {
  const terms = filters.query.trim().toLowerCase().split(/\s+/);
  const identity = (item.name + " " + item.role).toLowerCase();
  return (
    terms.every((word) => identity.includes(word)) &&
    (filters.team === teams[0] || filters.team === item.team) &&
    (filters.target === targets[0] || filters.target === item.targetBand) &&
    (filters.billing === billing[0] || filters.billing === item.billingBand)
  );
}

export function toEntry(hours: number | null, kind: string, note: string): Entry | undefined {
  const selected = workTypes.find((value) => value === kind);
  if (
    !selected ||
    !hours ||
    hours <= 0 ||
    hours > 24 ||
    !Number.isInteger(hours * 4) ||
    note.trim().length > 180
  )
    return;
  return { kind: selected, minutes: hours * 60, note: note.trim() };
}

export function workReport(days: WeekDay[], rows: WeekRow[]) {
  return rows.flatMap((row) =>
    days.map((day, i) => {
      const entry = row.entries[i];
      return {
        Person: row.name,
        Role: row.role,
        Team: row.team,
        Date: day.key,
        Hours: (entry?.minutes ?? 0) / 60,
        Type: entry?.kind ?? "Off",
        Note: entry?.note ?? "",
        "Weekly target": row.target,
        "Target (%)": row.percent,
      };
    }),
  );
}
