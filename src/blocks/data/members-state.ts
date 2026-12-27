import { useState, useRef } from "react";
import type { SortingState } from "./grid-advanced-model-grid";
import { createFilterQuery, createFilterRule } from "@/components/reui/filters/filters-query";
import type { FilterQuery } from "@/components/reui/filters/filters-types";
import { matchPeople, type Person } from "./members-people-model";

function defaultQuery() {
  return createFilterQuery([
    createFilterRule({ id: "initial-name", path: ["name"], operator: "contains" }),
  ]);
}

export function useDirectory<T extends Person>(initial: T[]) {
  const [rows, setRows] = useState(initial);
  const [sorting, sort] = useState<SortingState>([{ id: "name", desc: false }]);
  const [selection, select] = useState<string[]>([]);
  const [query, setQuery] = useState<FilterQuery>(defaultQuery);
  const [pagination, page] = useState({ pageIndex: 0, pageSize: 10 });
  function filter(next: FilterQuery) {
    setQuery(next);
    select([]);
    page((current) => ({ ...current, pageIndex: 0 }));
  }
  function save(rows: T[], revealNew = false) {
    setRows(rows);
    if (revealNew) {
      sort([]);
      filter(defaultQuery());
    } else select([]);
  }
  return {
    rows,
    sorting,
    sort,
    selection,
    select,
    selected: matchPeople(rows, selection),
    query,
    filter,
    pagination,
    page,
    save,
  };
}

export function usePeoplePanel<P>() {
  const [panel, setPanel] = useState<P | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const active = useRef<P | null>(null);
  const fallback = useRef<HTMLButtonElement | null>(null);
  function show(panel: P, from?: HTMLElement | null) {
    if (from !== undefined) trigger.current = from;
    active.current = panel;
    setPanel(panel);
  }
  function restore(event: Event) {
    event.preventDefault();
    if (active.current !== panel) return;
    const button = trigger.current;
    if (button?.isConnected && !button.matches(":disabled")) button.focus();
    else fallback.current?.focus();
  }
  return { panel, show, fallback, controls: { close: () => setPanel(null), restore } };
}
