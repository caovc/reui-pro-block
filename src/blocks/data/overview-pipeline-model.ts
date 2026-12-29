export const stages = ["Discovery", "Proposal", "Negotiation"] as const;
export const motions = ["Renewal", "Expansion", "New Logo"] as const;
export const salesTeam = [
  "Mira Stone",
  "Leo Grant",
  "Sana Qureshi",
  "Alex Johnson",
  "Nora Vale",
  "Theo Park",
  "Lena Wade",
  "Eva Dunn",
  "Mo Park",
];
export type Deal = {
  id: string;
  account: string;
  domain: string;
  owner: string;
  stage: (typeof stages)[number];
  motion: (typeof motions)[number];
  amount: number;
  probability: number;
  steps: number;
  completed: number;
  start: string;
  close: string;
  favorite: boolean;
  archived: boolean;
};

const sample: [
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  boolean?,
][] = [
  ["Arc Education", 2, 0, 0, 34, 2, 6, 16, 38, 36000],
  ["Bluewick Energy", 1, 0, 2, 37, 2, 7, 23, 52, 41200],
  ["Beacon Media", 0, 1, 2, 55, 4, 9, 7, 24, 54000],
  ["Cedar Logistics", 2, 2, 0, 75, 6, 8, 10, 28, 38400, true],
  ["Evergreen Foods", 3, 1, 0, 64, 5, 8, 8, 33, 32600],
  ["Helm Manufacturing", 4, 2, 1, 61, 4, 7, 5, 30, 64000, true],
  ["Keel Transit", 5, 1, 1, 46, 3, 7, 19, 46, 61200],
  ["Luna Hospitality", 6, 0, 2, 19, 1, 6, 22, 50, 24900],
  ["Northline Clinics", 1, 1, 2, 42, 3, 7, 13, 40, 43000],
  ["Orbital Software", 0, 2, 1, 68, 5, 8, 11, 32, 63000],
  ["Pine Studio", 7, 0, 1, 27, 2, 8, 10, 41, 29000],
  ["Quarry Stone", 8, 1, 0, 48, 3, 7, 17, 37, 38200],
  ["Ridge Coffee", 0, 2, 2, 79, 6, 7, 4, 28, 48700],
  ["Signal Audio", 4, 0, 1, 31, 2, 7, 11, 32, 41000],
  ["Vale Estates", 5, 2, 0, 83, 5, 6, 2, 30, 55900],
];
function june(day: number) {
  return new Date(Date.UTC(2026, 5, day)).toISOString().slice(0, 10);
}
export function accountDomain(name: string) {
  return (
    (name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 60) || "account") + ".example"
  );
}
export const pipeline: Deal[] = sample.map(
  (
    [
      account,
      owner,
      stage,
      motion,
      probability,
      completed,
      steps,
      start,
      close,
      amount,
      favorite = false,
    ],
    index,
  ) => ({
    id: "deal-" + (index + 1),
    account,
    domain: accountDomain(account),
    owner: salesTeam[owner],
    stage: stages[stage],
    motion: motions[motion],
    probability,
    completed,
    steps,
    start: june(start),
    close: june(close),
    amount,
    favorite,
    archived: false,
  }),
);

export function newDeal(rows: Deal[], original?: Deal): Deal {
  const id = "deal-" + (rows.length + 1);
  return original
    ? { ...original, id, account: original.account + " (copy)", favorite: false, archived: false }
    : {
        id,
        account: "",
        domain: "",
        owner: salesTeam[0],
        stage: stages[0],
        motion: motions[2],
        amount: 25000,
        probability: 25,
        steps: 8,
        completed: 2,
        start: june(25),
        close: june(55),
        favorite: false,
        archived: false,
      };
}

export function dealDays(row: Deal) {
  return (Date.parse(row.close) - Date.parse(row.start)) / 86400000;
}
export function dealIssue(row: Deal) {
  if (!row.account.trim()) return "Enter the account name.";
  if (!Number.isInteger(row.amount) || row.amount < 1 || row.amount > 99999999)
    return "Use a whole dollar amount between 1 and 99,999,999.";
  if (!Number.isInteger(row.probability) || row.probability < 0 || row.probability > 100)
    return "Probability must be a whole percentage from 0 to 100.";
  if (!Number.isFinite(dealDays(row)) || dealDays(row) < 0)
    return "The close date must be on or after the start date.";
  return "";
}
export function visibleDeals(
  rows: Deal[],
  search: string,
  filters: string[],
  favorite: boolean,
  archived: boolean,
) {
  const q = search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      row.archived === archived &&
      (!favorite || row.favorite) &&
      (!filters.length || filters.includes(row.stage)) &&
      [row.account, row.domain, row.owner, row.motion, row.stage].some((label) =>
        label.toLowerCase().includes(q),
      ),
  );
}

// The 15 local deals are the working set inside a larger demo portfolio.
// Keep the rest fixed so editing the working set updates both live totals.
export function pipelineMetrics(rows: Deal[]) {
  const active = rows.filter((row) => !row.archived);
  const sum = (items: Deal[], weighted: boolean) =>
    items.reduce(
      (n, row) => n + (weighted ? Math.round((row.amount * row.probability) / 100) : row.amount),
      0,
    );
  return {
    open: 42 + active.length - pipeline.length,
    total: 1940000 + sum(active, false) - sum(pipeline, false),
    forecast: 612000 + sum(active, true) - sum(pipeline, true),
  };
}
