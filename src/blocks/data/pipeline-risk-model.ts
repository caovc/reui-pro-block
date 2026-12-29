import {
  initialBoard,
  nextCardId,
  visibleCards,
  saveCard,
  type Board,
  type CardData,
  type StageSeed,
  type Tone,
} from "../application/board-model.ts";
import {
  invoiceDateIsValid,
  invoiceDaySpan,
  invoiceShift,
} from "./grid-advanced-invoice-manager-model.ts";
import { salesTeam } from "./overview-pipeline-model.ts";

export const riskAnchor = "2026-06-30";
export const roles = [
  "Enterprise AE",
  "Account Executive",
  "Commercial AE",
  "Solutions AE",
  "Sales Manager",
];
export const executives = salesTeam.slice(0, roles.length);
export const severities = ["Clear", "Risk", "Blocked"] as const;
export type Risk = (typeof severities)[number];
export const riskTones: Record<Risk, Tone> = { Clear: "green", Risk: "amber", Blocked: "rose" };
export function severity(confidence: number): Risk {
  return confidence >= 70 ? "Clear" : confidence >= 45 ? "Risk" : "Blocked";
}
export function daysRemaining(close: string) {
  return invoiceDaySpan(riskAnchor, close);
}
function deal(title: string, amount: number, days: number, confidence: number, agent: number) {
  return {
    title,
    owner: executives[agent],
    amount: String(amount * 1000),
    date: invoiceShift(riskAnchor, days),
    confidence: String(confidence),
    risk: severity(confidence),
  };
}
export function riskBoard() {
  const stages: StageSeed[] = [
    {
      name: "Qualified",
      note: "Inbound fit",
      tone: "blue",
      add: "Add qualified deal",
      cards: [
        deal("Google", 184, 15, 66, 0),
        deal("Zoom", 126, 21, 74, 1),
        deal("Dropbox", 158, 34, 71, 2),
      ],
    },
    {
      name: "Discovery",
      note: "Buyer map",
      tone: "violet",
      add: "Add discovery deal",
      cards: [deal("Slack", 342, 6, 32, 4), deal("Stripe", 278, 10, 42, 0)],
    },
    {
      name: "Solution Fit",
      note: "Mutual plan",
      tone: "amber",
      add: "Add solution fit",
      cards: [deal("OpenAI", 515, 13, 59, 3), deal("Anthropic", 228, 22, 64, 2)],
    },
    {
      name: "Security",
      note: "DPA review",
      tone: "rose",
      add: "Add security review",
      cards: [
        deal("GitHub", 397, 8, 48, 1),
        deal("Supabase", 448, 18, 57, 4),
        deal("NVIDIA", 302, 27, 72, 3),
      ],
    },
    {
      name: "Procurement",
      note: "Terms and PO",
      tone: "ink",
      add: "Add procurement item",
      cards: [deal("PayPal", 305, 19, 61, 3), deal("Microsoft OneDrive", 264, 33, 76, 2)],
    },
    {
      name: "Closed-Won",
      note: "Closed this cycle",
      tone: "green",
      add: "Add won deal",
      cards: [],
    },
  ];
  return initialBoard(stages, "DEAL");
}
export function draftRisk(board: Board): CardData {
  return { ...deal("", 0, 30, 50, 0), id: nextCardId(board, "DEAL") };
}
export function dealIssue(row: CardData) {
  if (!row.title.trim() || row.title.trim().length > 80)
    return "Enter an account name of 1 to 80 characters.";
  if (
    !Number.isInteger(Number(row.amount)) ||
    Number(row.amount) < 1 ||
    Number(row.amount) > 99999999
  )
    return "Enter a deal value from 1 to 99,999,999.";
  if (!invoiceDateIsValid(row.date)) return "Choose a valid close date.";
  if (
    !row.confidence.trim() ||
    !Number.isInteger(Number(row.confidence)) ||
    Number(row.confidence) < 0 ||
    Number(row.confidence) > 100
  )
    return "Enter a confidence score from 0 to 100.";
  if (!executives.includes(row.owner)) return "Select a deal owner.";
  return "";
}
export function saveRisk(board: Board, lane: string, row: CardData) {
  if (dealIssue(row) || !Object.hasOwn(board.columns, lane)) return board;
  return saveCard(board, lane, {
    ...row,
    title: row.title.trim(),
    risk: severity(Number(row.confidence)),
  });
}
export const windows = [
  "All dates",
  "Next 7 days",
  "Next 14 days",
  "Next 30 days",
  "Later",
  "Overdue",
] as const;
export type RiskFilter = {
  owner: string;
  choice: string;
  query: string;
  period: (typeof windows)[number];
};
export const noFilter: RiskFilter = { owner: "", choice: "", query: "", period: "All dates" };
export function visibleRisk(board: Board, filter: RiskFilter) {
  const filtered = visibleCards(board, filter, "risk");
  if (filter.period === "All dates") return filtered;
  const through = {
    "Next 7 days": 7,
    "Next 14 days": 14,
    "Next 30 days": 30,
    Later: Infinity,
    Overdue: 0,
  }[filter.period];
  for (const lane in filtered) {
    filtered[lane] = filtered[lane].filter((row) => {
      const days = daysRemaining(row.date);
      if (filter.period === "Later") return days > 30;
      if (filter.period === "Overdue") return days < 0;
      return days >= 0 && days <= through;
    });
  }
  return filtered;
}
