import { useState, useRef } from "react";
import { toast } from "sonner";
import { createFilterQuery } from "@/components/reui/filters/filters-query";
import type { FilterQuery } from "@/components/reui/filters/filters-types";
import { blankDeal, startPipeline, type Opportunity } from "./pipeline-workspace-data";
import {
  checkOpportunity,
  clearTask,
  duplicate,
  normalizeWrite,
  relocate,
  restage,
  signalsFor,
  undoRows,
  visiblePipeline,
  writeRows,
  type GroupBy,
  type History,
  type Signal,
} from "./pipeline-workspace-model";
export type View = "Table" | "Board" | "Calendar" | "Timeline";
type Mode = "view" | "new" | "edit" | "delete";
export type PageRequest = { mode: Mode; row: Opportunity; trigger: HTMLElement | null };
export function usePipeline(forecast: boolean) {
  const [book, setBook] = useState<History>(() => ({ rows: startPipeline(forecast), undo: [] }));
  const [notice, announce] = useState("");
  const [panel, setPanel] = useState<PageRequest>();
  const [view, setView] = useState<View>(forecast ? "Board" : "Table");
  const [text, search] = useState("");
  const [owners, setOwners] = useState<string[]>([]);
  const [flags, setFlags] = useState<Signal[]>([]);
  const [query, setQuery] = useState<FilterQuery>(() => createFilterQuery());
  const [selected, select] = useState<string[]>([]);
  const [hidden, hide] = useState<string[]>([]);
  const [groupTable, setTable] = useState<GroupBy>(forecast ? "Owner" : "Account");
  const [groupBoard, setBoard] = useState<GroupBy>(forecast ? "Forecast" : "Stage");
  const [totals, setTotals] = useState(true);
  const [color, setColor] = useState<"Stage" | "Priority" | "None">("Stage");
  const [collapsed, collapse] = useState<string[]>(forecast ? [] : ["Closed Won", "Closed Lost"]);
  const [expanded, expand] = useState<string[]>(
    forecast ? ["Mira Stone", "Leo Grant"] : ["Brightwave Media", "Cobalt Logistics"],
  );
  const fallback = useRef<HTMLButtonElement>(null);
  const id = useRef(5100);
  const all = book.rows;
  const pool = visiblePipeline(all, text, query, owners, []);
  const rows = visiblePipeline(pool, "", createFilterQuery(), [], flags);
  const counts = (flag: Signal) => pool.filter((r) => signalsFor(r).includes(flag)).length;
  function open(mode: Mode, row: Opportunity, trigger: HTMLElement | null = null) {
    setPanel({ mode, row, trigger });
  }
  function close() {
    setPanel(undefined);
  }
  function add(
    trigger: HTMLElement | null,
    group?: GroupBy,
    to?: string,
    initial?: Partial<Opportunity>,
  ) {
    const next = { ...blankDeal("DEAL-" + id.current++), ...initial };
    open("new", group && to ? relocate(next, group, to) : next, trigger);
  }
  function undo() {
    setBook(undoRows);
    announce("Last change undone.");
    select([]);
    close();
  }
  function commit(next: Opportunity[], message: string) {
    const updated = writeRows(book, next);
    if (updated === book) return;
    setBook(updated);
    announce(message);
  }
  function apply(changes: Opportunity[], message = "Deal saved locally.") {
    const updated = new Map<string, Opportunity>();
    for (const change of changes) {
      const before = all.find((row) => row.id === change.id);
      if (before?.locked) continue;
      const issue = checkOpportunity(change);
      if (issue) {
        toast.error(issue);
        return false;
      }
      updated.set(change.id, normalizeWrite(change, before));
    }
    if (!updated.size) {
      toast.error("Finance has locked the selected deal.");
      return false;
    }
    const created = Array.from(updated.values()).filter(
      (row) => !all.some((original) => original.id === row.id),
    );
    commit([...created, ...all.map((row) => updated.get(row.id) ?? row)], message);
    if (created.length) {
      const item = created[0];
      expand((previous) => [
        ...new Set([...previous, item.account, item.owner, item.stage, item.forecast]),
      ]);
      if (!visiblePipeline(created, text, query, owners, flags).length) reset();
    }
    close();
    return true;
  }
  function reset() {
    search("");
    setQuery(createFilterQuery());
    setOwners([]);
    setFlags([]);
    select([]);
  }
  function clone(row: Opportunity) {
    const item = duplicate(row, "DEAL-" + id.current++);
    apply([item], "Deal duplicated.");
  }
  function remove(row: Opportunity) {
    if (row.locked) return;
    commit(
      all.filter((r) => r.id !== row.id),
      "Deal removed. Use Undo to restore it.",
    );
    select(selected.filter((id) => id !== row.id));
    close();
  }
  function listChange(next: View) {
    setView(next);
    select([]);
  }
  function outcome(item: Opportunity, won: boolean) {
    apply([restage(item, won ? "Closed Won" : "Closed Lost")]);
  }
  function complete(item: Opportunity) {
    apply([clearTask(item, true)], "Activity completed.");
  }
  return {
    forecast,
    all,
    rows,
    canUndo: !!book.undo.length,
    notice,
    undo,
    commit,
    apply,
    clone,
    remove,
    outcome,
    complete,
    fallback,
    panel,
    open,
    close,
    add,
    view,
    setView: listChange,
    text,
    search,
    query,
    setQuery,
    reset,
    owners,
    setOwners,
    flags,
    setFlags,
    counts,
    selected,
    select,
    hidden,
    hide,
    color,
    setColor,
    totals,
    setTotals,
    groupTable,
    groupBoard,
    setTable,
    setBoard,
    collapsed,
    collapse,
    expanded,
    expand,
  };
}
export type PipelineState = ReturnType<typeof usePipeline>;
export function toggle<T>(values: T[], value: T) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}
