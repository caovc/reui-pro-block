import { useState } from "react";
import { toast } from "sonner";
import { usePeoplePanel } from "./members-state";
import type { SortingState } from "./grid-advanced-model-grid";
import { initialOrders, tasks as initialTasks } from "./overview-travel-data";
import {
  filters,
  filterOrders,
  newOrder,
  orderDetails,
  travelTotals,
  updateOrder,
  type Booking,
  type OrderChange,
} from "./overview-travel-model";

type Panel =
  | { kind: "order" | "cancel"; id: string }
  | { kind: "event"; trip: number }
  | { kind: "new" };

export function useTravel() {
  const [orders, save] = useState(initialOrders);
  const [tasks, setTasks] = useState(initialTasks);
  const [trip, select] = useState(-1);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState(filters[0]);
  const [pagination, page] = useState({ pageIndex: 0, pageSize: 10 });
  const [sorting, sort] = useState<SortingState>([]);
  const panels = usePeoplePanel<Panel>();
  const [notice, setNotice] = useState<{ panel: Panel; message: string } | null>(null);
  const { panel, show, controls } = panels;
  const rows = orders.map(orderDetails);
  const selected = panel && "id" in panel ? rows.find((row) => row.id === panel.id) : null;
  const summary = travelTotals(rows);
  const data = filterOrders(rows, search, filter, trip);
  function first() {
    page({ ...pagination, pageIndex: 0 });
  }
  function applyEvent(index: number) {
    first();
    setSearch("");
    setFilter(filters[0]);
    select(index);
  }
  function create(draft: Booking) {
    const next = newOrder(orders, draft);
    if (!next) return;
    save([next, ...orders]);
    applyEvent(-1);
    sort([]);
    controls.close();
    toast.success(next.id + " created locally. Nothing was sent.");
  }
  function change(id: string, action: OrderChange) {
    const order = orders.find((row) => row.id === id);
    if (!order) return;
    const updated = updateOrder(order, action);
    if (order === updated) return;
    save(orders.map((row) => (row.id === id ? updated : row)));
    const message =
      action === "deposit"
        ? "Deposit recorded in this demo. No payment was taken."
        : action === "cancel"
          ? id + " cancelled locally."
          : action === "fulfill"
            ? id + " fulfilled in this preview."
            : "";
    // Keep order feedback inside the active sheet, clear of the next footer action.
    if (message) {
      if (panel?.kind === "order") setNotice({ panel, message });
      else toast.success(message);
    }
    if (!panel && filter !== filters[0])
      requestAnimationFrame(() => document.getElementById("travel-orders")?.focus());
  }
  function toggleTask(id: number) {
    setTasks((tasks) =>
      tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    );
  }
  function addTask(title: string) {
    if (!title.trim()) return;
    setTasks((tasks) => [
      {
        id: tasks.length + 1,
        label: title.trim(),
        trip,
        due: "Today",
        owner: "Eva Wu",
        done: false,
      },
      ...tasks,
    ]);
  }
  return {
    ...panels,
    orderNotice: notice?.panel === panel ? notice.message : "",
    rows,
    data,
    search,
    filter,
    trip,
    tasks,
    summary,
    selected,
    first,
    applyEvent,
    pagination,
    page,
    sorting,
    sort,
    setSearch: (next: string) => {
      first();
      setSearch(next);
    },
    setFilter: (next: string) => {
      first();
      setFilter(next);
    },
    open: (id: string, from?: HTMLElement | null) => show({ kind: "order", id }, from),
    cancel: (id: string, from?: HTMLElement | null) => show({ kind: "cancel", id }, from),
    create,
    change,
    toggleTask,
    addTask,
  };
}

export type TravelFlow = ReturnType<typeof useTravel>;
