import { initialPrompts } from "./ops-prompts-model.ts";

export const tokenPools = [
  { id: "PROV-3311", name: "Harbor Assistant", team: "Support", unitRate: 185 },
  { id: "PROV-3312", name: "Beacon Reasoning", team: "Revenue", unitRate: 240 },
  { id: "PROV-3313", name: "Mosaic Batch", team: "Accounts", unitRate: 39 },
  { id: "PROV-3314", name: "Cedar Review", team: "Safety", unitRate: 90 },
  { id: "PROV-3315", name: "Slate Summaries", team: "Operations", unitRate: 26 },
];
export const tokenPrompts = initialPrompts().map(({ id, name }) => ({ id, name }));
export const budgets = ["Within Budget", "Pending Invoice", "Over Budget"] as const;
export type TokenSpend = {
  id: string;
  date: string;
  provider: string;
  prompt: string;
  input: number;
  output: number;
  cents: number;
  cap: number;
  budget: (typeof budgets)[number];
};

const entries: [number, number, number, number, number, number, number, number][] = [
  [12, 1, 0, 11420000, 3200000, 1658910, 83, 1],
  [10, 1, 0, 3500000, 1080000, 556765, 77, 1],
  [12, 0, 1, 1740000, 624000, 441872, 65, 0],
  [10, 0, 1, 920000, 420000, 278390, 48, 0],
  [11, 2, 10, 5250000, 860000, 188610, 57, 0],
  [11, 4, 4, 3200000, 260000, 89240, 106, 2],
  [10, 4, 9, 1500000, 175000, 52100, 35, 0],
  [12, 3, 2, 380000, 91000, 42820, 64, 0],
];

export function initialSpend(): TokenSpend[] {
  return entries.map(([day, pool, prompt, input, output, cents, cap, budget], index) => ({
    id: "TOK-6208-" + (1350 + index),
    date: "2026-06-" + day,
    provider: tokenPools[pool].id,
    prompt: tokenPrompts[prompt].id,
    input,
    output,
    cents,
    cap,
    budget: budgets[budget],
  }));
}
export function tokenProvider(row: TokenSpend) {
  return tokenPools.find((pool) => pool.id === row.provider)!;
}
export function tokenPrompt(row: TokenSpend) {
  return tokenPrompts.find((prompt) => prompt.id === row.prompt)!;
}
export function tokenCount(value: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(
    value,
  );
}
export function tokenExport(row: TokenSpend) {
  return {
    Usage: row.id,
    Date: row.date,
    Provider: tokenProvider(row).name,
    Prompt: tokenPrompt(row).name,
    Input: row.input,
    Output: row.output,
    USD: (row.cents / 100).toFixed(2),
    Budget: row.budget,
    "Cap percent": row.cap,
  };
}

export type TokenDraft = {
  provider: string;
  prompt: string;
  input: string;
  output: string;
  budget: string;
};

export const initialTokenDraft: TokenDraft = {
  provider: tokenPools[0].id,
  prompt: tokenPrompts[1].id,
  input: "1200000",
  output: "360000",
  budget: budgets[1],
};

export function createSpend(rows: TokenSpend[], draft: TokenDraft): TokenSpend | string {
  const { input, output, provider, prompt, budget } = draft;
  if (
    !tokenPools.some((pool) => pool.id === provider) ||
    !tokenPrompts.some((item) => item.id === prompt)
  )
    return "Choose a provider and a prompt.";
  if (![input, output].every((v) => /^\d{1,9}$/.test(v)) || Number(input) + Number(output) === 0)
    return "Enter whole token counts, with at least one token in total.";
  const status = budgets.find((name) => name === budget);
  if (!status) return "Choose a budget status.";
  const pool = tokenPools.find((item) => item.id === provider)!;
  const cents = Math.max(
    1,
    Math.round(((Number(input) + 3 * Number(output)) * pool.unitRate) / 1000),
  );
  // The sample budget state belongs to the operator. The preview derives
  // the cap and amount from its local provider rates.
  const cap = status === "Over Budget" ? 111 : status === "Pending Invoice" ? 81 : 61;
  return {
    id: "TOK-6208-" + (1350 + rows.length),
    date: "2026-06-12",
    provider,
    prompt,
    input: Number(input),
    output: Number(output),
    cents,
    cap,
    budget: status,
  };
}
