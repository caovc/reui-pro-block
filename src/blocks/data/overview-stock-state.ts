import { useState } from "react";
import { toast } from "sonner";
import { exportDashboard } from "../application/dash-shared-csv";
import { useReviewHistory } from "./grid-advanced-review-ui";
import type { SortingState } from "./grid-advanced-model-grid";
import { usePeoplePanel } from "./members-state";
import { stockRows, type StockRow } from "./stock-metrics";
import type { StockRequest } from "./stock-controls";
import type { SheetRequest } from "./stock-actions";
import {
  initialCatalog,
  inventorySummary,
  type Catalog,
  type Period,
} from "./overview-stock-model";

type Panel =
  | { kind: "new" | "count" | "report" | "categories" | "alerts" }
  | { kind: "product"; row: StockRow; trigger: HTMLButtonElement };

export function useOverview(shop: boolean) {
  const { value, commit, undo, canUndo } = useReviewHistory(() => initialCatalog(shop));
  const [period, setPeriod] = useState<Period>("Last 30 days");
  const [sheet, setSheet] = useState<SheetRequest | null>(null);
  const [sorting, sort] = useState<SortingState>([]);
  const [pagination, page] = useState({ pageSize: 5, pageIndex: 0 });
  const [category, setCategory] = useState("");
  const all = shop ? "All products" : "All SKUs";
  const [scope, setScope] = useState(all);
  const panels = usePeoplePanel<Panel>();
  const rows = stockRows(value.book);
  const summary = inventorySummary(rows, shop, period);
  function changeScope(next: string) {
    setScope(next);
    page({ ...pagination, pageIndex: 0 });
  }
  function filterCategory(next: string) {
    setCategory(next);
    changeScope(all);
    sort([]);
  }
  function save(next: Catalog, message: string) {
    commit(() => next);
    panels.controls.close();
    setSheet(null);
    toast.success(message);
  }
  const request: StockRequest = (action, targets, trigger) => {
    if (action === "view" && shop)
      panels.show({ kind: "product", row: targets[0], trigger }, trigger);
    else setSheet({ action, targets, trigger });
  };
  function report() {
    exportDashboard(
      shop ? "shop-summary" : "warehouse-summary",
      summary.stats.map((stat) => ({
        Metric: stat.name,
        Period: period,
        Value: stat.value,
        Previous: stat.previous,
        "Change (%)": stat.delta,
      })),
    );
  }
  return {
    ...panels,
    shop,
    period,
    setPeriod,
    rows,
    summary,
    sheet,
    request,
    closeSheet: () => setSheet(null),
    catalog: value,
    ...value,
    save,
    undo,
    canUndo,
    scope,
    changeScope,
    filterCategory,
    category,
    pagination,
    page,
    sort,
    sorting,
    report,
  };
}
export type StockOverview = ReturnType<typeof useOverview>;
