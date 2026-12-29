import {
  invoiceDaySpan,
  invoiceShift,
  invoiceDateIsValid,
} from "./grid-advanced-invoice-manager-model.ts";
import { matchesPlanningFilter, type PlanningFilterNode } from "./grid-advanced-planning-common.ts";
import { closed, salesStages, type Stage } from "./pipeline-record-model.ts";
import {
  anchor,
  calls,
  defaultChance,
  accountList,
  reps,
  type Call,
  type Opportunity,
} from "./pipeline-workspace-data.ts";
export const groupNames = ["Account", "Owner", "Stage", "Forecast", "None"] as const;
export type GroupBy = (typeof groupNames)[number];
export const moves = [
  "Not called",
  "Pipeline",
  "Best case",
  "Commit",
  "Closed Won",
  "Closed Lost",
  "Omit",
] as const;
export const signals = ["Slipped", "No next step", "Rotting", "Overdue activity"] as const;
export type Signal = (typeof signals)[number];
export const target = 600000;
const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 0,
});
const millions = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});
export function abbreviated(amount: number) {
  return (Math.abs(amount) >= 1_000_000 ? millions : money).format(amount);
}
export function inQuarter(row: Opportunity) {
  return row.close >= "2026-07-01" && row.close <= "2026-09-30";
}

export function displayLabel(value: string) {
  return value.replace("Closed Won", "Closed won").replace("Closed Lost", "Closed lost");
}
export function accountFor(row: Opportunity) {
  return accountList.find(([company]) => company === row.account) ?? accountList[0];
}
export function staleDays(row: Opportunity) {
  return invoiceDaySpan(row.last, anchor);
}
export function signalsFor(row: Opportunity): Signal[] {
  if (closed(row.stage)) return [];
  const flags: Signal[] = [];
  if (row.original && row.original < row.close) flags.push("Slipped");
  if (!row.next) flags.push("No next step");
  const ceiling = {
    Qualified: 14,
    Discovery: 10,
    Proposal: 7,
    Negotiation: 5,
    "Closed Won": 0,
    "Closed Lost": 0,
  }[row.stage];
  if (staleDays(row) > ceiling) flags.push("Rotting");
  if (row.next && row.due && row.due < anchor) flags.push("Overdue activity");
  return flags;
}
export function visiblePipeline(
  rows: Opportunity[],
  text: string,
  query: PlanningFilterNode,
  owners: string[],
  flags: Signal[],
) {
  const needle = text.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (!owners.length || owners.includes(row.owner)) &&
      (!flags.length || flags.some((flag) => signalsFor(row).includes(flag))) &&
      [row.title, row.owner, row.account, row.id, row.next, row.stage, row.note].some((value) =>
        value.toLowerCase().includes(needle),
      ) &&
      matchesPlanningFilter(
        {
          title: row.title,
          owner: row.owner,
          account: row.account,
          stage: row.stage,
          forecast: lane(row, "Forecast"),
          amount: row.amount,
          confidence: row.confidence,
          priority: row.priority,
        },
        query,
      ),
  );
}
export function pipelineSummary(rows: Opportunity[]) {
  const current = rows.filter((row) => !closed(row.stage));
  const amount = current.reduce((sum, item) => sum + item.amount, 0);
  const weighted = Math.round(
    current.reduce(
      (sum, item) => sum + (item.forecast === "Omit" ? 0 : item.amount * item.confidence),
      0,
    ) / 100,
  );
  return {
    amount,
    weighted,
    confidence: amount ? Math.round((weighted * 100) / amount) : 0,
    open: current.length,
    overdue: current.filter((row) => row.close < anchor).length,
    earliest: current.map((row) => row.close).sort()[0],
  };
}
export function dealsSummary(rows: Opportunity[]) {
  const amount = (key: string, openQuarter = true) =>
    rows
      .filter((row) => lane(row, "Forecast") === key && (!openQuarter || inQuarter(row)))
      .reduce((sum, r) => sum + r.amount, 0);
  const won = amount("Closed Won"),
    commit = amount("Commit"),
    best = amount("Best case"),
    called = won + commit;
  return {
    won,
    commit,
    best,
    called,
    pipeline: amount("Pipeline", false),
    gap: Math.max(0, target - called),
    percent: Math.round((100 * called) / target),
    pace: Math.round((target * 12) / 92),
  };
}
export function lane(row: Opportunity, group: GroupBy) {
  switch (group) {
    case "Account":
      return row.account;
    case "Owner":
      return row.owner;
    case "Stage":
      return row.stage;
    case "Forecast":
      return closed(row.stage) ? row.stage : row.forecast;
    case "None":
      return "All deals";
  }
}
export function lanesFor(group: GroupBy): readonly string[] {
  switch (group) {
    case "Account":
      return accountList.map(([name]) => name);
    case "Owner":
      return reps;
    case "Stage":
      return salesStages;
    case "Forecast":
      return moves;
    case "None":
      return ["All deals"];
  }
}
export function splitDeals(rows: Opportunity[], group: GroupBy, empty = false) {
  const result: Record<string, Opportunity[]> = {};
  for (const name of lanesFor(group)) {
    const choices = rows.filter((row) => lane(row, group) === name);
    if (empty || choices.length) result[name] = choices;
  }
  return result;
}
export function restage(row: Opportunity, stage: Stage): Opportunity {
  if (row.locked || row.stage === stage) return row;
  return { ...row, stage, confidence: defaultChance[stage], updated: anchor };
}
export function relocate(row: Opportunity, group: GroupBy, target: string): Opportunity {
  if (row.locked || lane(row, group) === target || !lanesFor(group).includes(target)) return row;
  if (group === "Owner") return { ...row, owner: target };
  if (group === "Account") return { ...row, account: target };
  if (group === "Stage" || target === "Closed Won" || target === "Closed Lost")
    return restage(row, target as Stage);
  if (group === "Forecast" && calls.some((value) => value === target))
    return { ...(closed(row.stage) ? restage(row, "Qualified") : row), forecast: target as Call };
  return row;
}

export function changeClose(row: Opportunity, close: string, opened = row.opened) {
  return row.locked || !invoiceDateIsValid(close) || !invoiceDateIsValid(opened) || opened > close
    ? row
    : {
        ...row,
        close,
        opened,
        original: row.original || (close === row.close ? "" : row.close),
        updated: anchor,
      };
}
export function clearTask(row: Opportunity, complete = false) {
  return row.locked
    ? row
    : { ...row, next: "", due: "", updated: anchor, last: complete ? anchor : row.last };
}
export function changeTask(row: Opportunity, start: Date, end: Date, allDay: boolean) {
  if (
    row.locked ||
    closed(row.stage) ||
    !row.next ||
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    start >= end
  )
    return row;
  const minutes = Math.round((end.getTime() - start.getTime()) / 60000);
  const date = start.toISOString();
  return {
    ...row,
    due: date.slice(0, 10),
    time: allDay ? "" : date.slice(11, 16),
    minutes: Math.max(1, minutes),
    updated: anchor,
  };
}
export function checkOpportunity(row: Opportunity) {
  if (!row.title.trim()) return "Enter a deal title.";
  if (!Number.isSafeInteger(row.amount) || row.amount < 1 || row.amount > 99999999)
    return "Enter a whole dollar amount from 1 to 99,999,999.";
  if (!Number.isInteger(row.confidence) || row.confidence < 0 || row.confidence > 100)
    return "Enter confidence from 0 to 100.";
  if (!invoiceDateIsValid(row.opened) || !invoiceDateIsValid(row.close) || row.close < row.opened)
    return "Choose a close date on or after the opening date.";
  if (row.next.trim() && !invoiceDateIsValid(row.due)) return "Set a date for the next step.";
  return "";
}
export function normalizeWrite(row: Opportunity, previous?: Opportunity) {
  const next = row.next.trim();
  return {
    ...row,
    title: row.title.trim(),
    next,
    due: next ? row.due : "",
    time: next ? row.time : "",
    updated: anchor,
    original:
      previous?.original || (previous && previous.close !== row.close ? previous.close : ""),
    confidence: closed(row.stage) ? defaultChance[row.stage] : row.confidence,
    minutes: row.time
      ? row.minutes >= 1440
        ? 30
        : row.minutes
      : Math.max(1, Math.ceil(row.minutes / 1440)) * 1440,
  };
}
export function duplicate(row: Opportunity, id: string) {
  const draft = closed(row.stage) ? restage({ ...row, locked: false }, "Qualified") : row;
  return {
    ...draft,
    id,
    locked: false,
    title: row.title + " (copy)",
    opened: anchor,
    close: draft.close < anchor ? invoiceShift(anchor, 45) : draft.close,
    original: "",
    last: anchor,
    updated: anchor,
  };
}
export type History = { rows: Opportunity[]; undo: Opportunity[][] };
export function writeRows(history: History, rows: Opportunity[]): History {
  if (rows.length === history.rows.length && rows.every((row, i) => row === history.rows[i]))
    return history;
  return { rows, undo: [...history.undo.slice(-39), history.rows] };
}
export function undoRows(history: History): History {
  return history.undo.length
    ? { rows: history.undo.at(-1)!, undo: history.undo.slice(0, -1) }
    : history;
}
export function moveVisible(
  all: Opportunity[],
  group: GroupBy,
  ordered: Record<string, Opportunity[]>,
  moved: string,
) {
  const source = all.find((row) => row.id === moved);
  if (!source || source.locked) return all;
  const projected = Object.entries(ordered).flatMap(([to, rows]) =>
    rows.map((row) => (row.id === moved ? relocate(source, group, to) : row)),
  );
  const visibleIds = new Set(projected.map((row) => row.id));
  if (
    visibleIds.size !== projected.length ||
    !visibleIds.has(moved) ||
    projected.some((item) => !all.some((row) => row.id === item.id))
  )
    return all;
  let index = 0;
  return all.map((row) => (visibleIds.has(row.id) ? projected[index++] : row));
}
