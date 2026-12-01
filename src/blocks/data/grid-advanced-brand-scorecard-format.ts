import type { BrandMonthlyMetric } from "./grid-advanced-brand-scorecard-metrics";
import { merchMoney, merchPercent } from "./grid-advanced-merch-review-state";

const counts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
export function formatBrandPlotValue(
  metric: BrandMonthlyMetric | "weekly-net",
  value: number,
  compact = false,
) {
  if (metric.endsWith("Bps")) return merchPercent(value);
  if (metric === "reviewRating") return value.toFixed(1);
  if (metric === "orders" || metric === "newCustomers") return counts.format(value);
  return compact ? compactCurrency.format(value / 100) : merchMoney(value);
}
export const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
