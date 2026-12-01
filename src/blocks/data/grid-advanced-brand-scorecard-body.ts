import {
  merchMetrics,
  readMerchLines,
  type MerchBook,
  type MerchLine,
  type MerchMetricDisplay,
} from "./grid-advanced-merch-review-model.ts";
import { readCategoryPeriod } from "./grid-advanced-category-margin-metrics.ts";
import { readBrandActivity } from "./grid-advanced-brand-scorecard-activity.ts";
import type { BrandMonthlyMetric } from "./grid-advanced-brand-scorecard-metrics.ts";

export const brandSections = ["Sales", "Margin", "Customers", "Stock"] as const;
export type BrandSection = (typeof brandSections)[number];
export type BrandBodyMetric = MerchMetricDisplay & {
  id: string;
  section: BrandSection | "Additional";
  chartMetric?: BrandMonthlyMetric;
};
export type BrandBodyRow = {
  id: string;
  metric: BrandBodyMetric;
  children?: BrandBodyRow[];
};
const metric = (
  id: string,
  label: string,
  section: BrandSection,
  unit: MerchMetricDisplay["unit"],
  better: MerchMetricDisplay["better"],
  chartMetric?: BrandMonthlyMetric,
): BrandBodyMetric => ({ id, label, section, unit, better, chartMetric });

export const brandBodyMetrics: BrandBodyMetric[] = [
  metric("salesRank", "Sales rank", "Sales", "rank", "lower"),
  metric("netCents", "Net Sales", "Sales", "money", "higher", "netCents"),
  metric("growthBps", "Growth on LY", "Sales", "rate", "higher", "growthBps"),
  metric("orders", "Orders", "Sales", "units", "higher", "orders"),
  metric("averageOrderCents", "Average Order", "Sales", "money", "higher", "averageOrderCents"),
  metric("marginRank", "Margin rank", "Margin", "rank", "lower"),
  metric("marginBps", "Gross Margin", "Margin", "rate", "higher", "marginBps"),
  metric("markdownBps", "Markdown", "Margin", "rate", "lower", "markdownBps"),
  metric("returnBps", "Return Rate", "Margin", "rate", "lower", "returnBps"),
  metric(
    "profitPerStyleCents",
    "Profit per Style",
    "Margin",
    "money",
    "higher",
    "profitPerStyleCents",
  ),
  metric("customersRank", "Customers rank", "Customers", "rank", "lower"),
  metric("newCustomers", "New Customers", "Customers", "units", "higher", "newCustomers"),
  metric("repeatOrdersBps", "Repeat Orders", "Customers", "rate", "higher", "repeatOrdersBps"),
  metric("reviewRating", "Review Rating", "Customers", "rating", "higher", "reviewRating"),
  metric("stockRank", "Stock rank", "Stock", "rank", "lower"),
  metric("sellThroughBps", "Sell-through", "Stock", "rate", "higher", "sellThroughBps"),
  metric("agedStockBps", "Aged Stock", "Stock", "rate", "lower", "agedStockBps"),
  metric("stockCostCents", "Stock at Cost", "Stock", "money", "neutral", "stockCostCents"),
];
export const brandAdditionalMetrics: BrandBodyMetric[] = merchMetrics
  .filter((entry) => ["profitCents", "attainmentBps", "soldUnits", "coverWeeks"].includes(entry.id))
  .map((entry) => ({ ...entry, section: "Additional" }));

export function brandBodyRows(section = "all"): BrandBodyRow[] {
  if (section === "Additional")
    return brandAdditionalMetrics.map((entry) => ({ id: entry.id, metric: entry }));
  return brandSections
    .filter((name) => section === "all" || name === section)
    .map((name) => {
      const [parent, ...children] = brandBodyMetrics.filter((entry) => entry.section === name);
      return {
        id: parent.id,
        metric: parent,
        children: children.map((entry) => ({ id: entry.id, metric: entry })),
      };
    });
}

export function readBrandBody(lines: MerchLine[], months: string[]) {
  const selected = [...new Set(months)].sort();
  const period = readCategoryPeriod(lines, selected);
  const chosen = new Set(selected);
  const records = lines.flatMap((line) => line.months.filter((entry) => chosen.has(entry.month)));
  const total = (
    key: "grossCents" | "discountCents" | "returnedCents" | "units" | "returnedUnits",
  ) => records.reduce((sum, entry) => sum + entry[key], 0);
  const units = total("units");
  const eligibleGross = total("grossCents") - total("returnedCents");
  const end = selected.at(-1);
  const stock = end ? readMerchLines(lines, end) : null;
  const styles = lines.filter((line) =>
    line.months.some((entry) => chosen.has(entry.month)),
  ).length;
  const { complete: activityComplete, ...activity } = readBrandActivity(lines, selected);
  const profitPerStyleCents = styles
    ? Math.sign(period.profitCents) * Math.round(Math.abs(period.profitCents) / styles) || 0
    : null;
  const values: Record<string, number | null> = {
    netCents: period.observed ? period.netCents : null,
    growthBps: period.netYoYBps,
    marginBps: period.observed ? period.marginBps : null,
    markdownBps:
      eligibleGross > 0 ? Math.round((total("discountCents") / eligibleGross) * 10000) : null,
    returnBps: units > 0 ? Math.round((total("returnedUnits") / units) * 10000) : null,
    profitPerStyleCents,
    // Stock is a period-end snapshot. Closing units must never be summed across months.
    sellThroughBps: stock?.observed ? stock.sellThroughBps : null,
    ...activity,
    profitCents: period.observed ? period.profitCents : null,
    attainmentBps:
      period.observed && period.planCents > 0
        ? Math.round((period.netCents / period.planCents) * 10000)
        : null,
    soldUnits: period.observed ? units - total("returnedUnits") : null,
    coverWeeks: stock?.observed ? stock.coverWeeks : null,
  };
  return { values, complete: period.complete && activityComplete };
}

function competitionRanks(values: Array<number | null>, better: "higher" | "lower") {
  return values.map((value) =>
    value === null
      ? null
      : 1 +
        values.filter(
          (other) => other !== null && (better === "higher" ? other > value : other < value),
        ).length,
  );
}

export function readBrandScorecard(book: MerchBook, months: string[]) {
  const readings = new Map(
    book.brands.map((brand) => [
      brand.id,
      readBrandBody(
        book.lines.filter((line) => line.brandId === brand.id),
        months,
      ),
    ]),
  );
  const sectionRanks = new Map<BrandSection, Array<number | null>>();
  for (const section of brandSections) {
    const measures = brandBodyMetrics.filter(
      (entry) => entry.section === section && entry.unit !== "rank" && entry.better !== "neutral",
    );
    const ranks = measures.map((entry) =>
      competitionRanks(
        book.brands.map((brand) => readings.get(brand.id)!.values[entry.id]),
        entry.better as "higher" | "lower",
      ),
    );
    // Original local scoring: equally weight competition ranks of each available
    // section measure. Missing any component leaves the section unranked; ties
    // share a rank and do not depend on the visible search/sort order.
    const scores = book.brands.map((_, index) =>
      ranks.some((row) => row[index] === null)
        ? null
        : ranks.reduce((sum, row) => sum + row[index]!, 0) / ranks.length,
    );
    const ranked = competitionRanks(scores, "lower");
    sectionRanks.set(section, ranked);
    const rankId = brandBodyMetrics.find(
      (entry) => entry.section === section && entry.unit === "rank",
    )!.id;
    book.brands.forEach((brand, index) => {
      readings.get(brand.id)!.values[rankId] = ranked[index];
    });
  }
  const overall = competitionRanks(
    book.brands.map((_, index) => {
      const values = [...sectionRanks.values()].map((ranks) => ranks[index]);
      return values.some((value) => value === null)
        ? null
        : values.reduce<number>((sum, value) => sum + value!, 0) / values.length;
    }),
    "lower",
  );
  return {
    brands: readings,
    portfolio: readBrandBody(book.lines, months),
    overall: new Map(book.brands.map((brand, index) => [brand.id, overall[index]])),
  };
}
