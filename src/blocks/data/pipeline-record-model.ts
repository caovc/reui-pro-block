import { invoiceMoney } from "./grid-advanced-invoice-manager-model.ts";
import { stages, salesTeam } from "./overview-pipeline-model.ts";

export const salesStages = ["Qualified", ...stages, "Closed Won", "Closed Lost"] as const;
export type Stage = (typeof salesStages)[number];
export const probability: Record<Stage, number> = {
  Qualified: 15,
  Discovery: 35,
  Proposal: 55,
  Negotiation: 75,
  "Closed Won": 100,
  "Closed Lost": 0,
};
export const deskTeam = [
  salesTeam[0],
  salesTeam[4],
  "Emma Wilson",
  salesTeam[1],
  salesTeam[2],
  salesTeam[3],
];
export function closed(stage: Stage) {
  return stage === "Closed Won" || stage === "Closed Lost";
}
export function dollars(cents: number) {
  return invoiceMoney(cents, "USD", cents % 100 !== 0);
}
export function weighted(cents: number, stage: Stage) {
  return Math.round((cents * probability[stage]) / 100);
}
export function shortCurrency(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(cents / 100);
}
export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((token) => token[0])
    .join("")
    .toUpperCase();
}
export function selectOptions<T extends string>(values: readonly T[]) {
  return values.map((value) => ({ value, label: value }));
}
export type Touch = "Email" | "Call" | "Note";
export type JournalItem = {
  id: number;
  title: string;
  when: string;
  content: string;
  author: string;
  type: Touch;
};
export const history: JournalItem[] = [
  {
    id: 4,
    title: "Pricing call · Connected",
    when: "2h ago",
    content:
      "Agreed on 45 seats at a 12% discount. Daniel requested a revised order form before Friday.",
    author: deskTeam[0],
    type: "Call",
  },
  {
    id: 3,
    title: "Security questionnaire returned",
    when: "Yesterday",
    content:
      "Sent the compliance report and data agreement to legal. All security questions are resolved.",
    author: deskTeam[1],
    type: "Email",
  },
  {
    id: 2,
    title: "Workflow demo · 6 attendees",
    when: "Jun 11",
    content: "The operations team reviewed the reporting and approval workflows.",
    author: deskTeam[0],
    type: "Note",
  },
  {
    id: 1,
    title: "Discovery with VP Marketing",
    when: "Jun 4",
    content: "Two teams need 45 seats before their Q2 budget closes.",
    author: deskTeam[2],
    type: "Call",
  },
];
export function addJournal(items: JournalItem[], type: Touch, content: string) {
  const body = content.trim();
  if (!body || body.length > 1000) return items;
  const entry = {
    id: items[0].id + 1,
    title: type === "Note" ? "Internal note" : type + " logged",
    when: "Just now",
    author: deskTeam[0],
    type,
    content: body,
  };
  return [entry, ...items];
}
