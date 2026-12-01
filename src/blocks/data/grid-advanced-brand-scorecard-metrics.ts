import { readMerchLines, type MerchLine } from "./grid-advanced-merch-review-model.ts";
import { readCategoryPeriod } from "./grid-advanced-category-margin-metrics.ts";

import { readBrandActivity } from "./grid-advanced-brand-scorecard-activity.ts";

export type BrandMonthlyMetric =
  | Exclude<keyof ReturnType<typeof readBrandActivity>, "complete">
  | "netCents"
  | "growthBps"
  | "marginBps"
  | "markdownBps"
  | "returnBps"
  | "sellThroughBps"
  | "profitPerStyleCents";

// Keep the recorded months, currency and basis-point conventions of the local
// merchandising model. A partial scope stays identifiable; missing is not zero.
export function readBrandMonthlyMetrics(lines: MerchLine[], months: string[]) {
  return [...new Set(months)].sort().map((month) => {
    const { complete: _activityComplete, ...activity } = readBrandActivity(lines, [month]);
    const reading = readMerchLines(lines, month);
    const period = readCategoryPeriod(lines, [month]);
    const eligibleGrossCents = reading.grossCents - reading.returnedCents;
    const recordedStyles = new Set(
      lines
        .filter((line) => line.months.some((record) => record.month === month))
        .map((line) => line.id),
    ).size;
    return {
      ...activity,
      month,
      observed: reading.observed,
      complete: period.complete,
      netCents: reading.observed ? reading.netCents : null,
      growthBps: period.netYoYBps,
      marginBps: reading.observed ? reading.marginBps : null,
      // Returns are removed before markdowns in the original fixture and editor.
      markdownBps:
        reading.observed && eligibleGrossCents > 0
          ? Math.round((reading.discountCents / eligibleGrossCents) * 10000)
          : null,
      returnBps: reading.observed ? reading.returnBps : null,
      sellThroughBps: reading.observed ? reading.sellThroughBps : null,
      // Sum integer profits first, then round the average once to currency
      // precision. Half cents round away from zero for both gains and losses.
      profitPerStyleCents: recordedStyles
        ? Math.sign(reading.profitCents) *
            Math.round(Math.abs(reading.profitCents) / recordedStyles) || 0
        : null,
    };
  });
}

export type BrandMonthlyReading = ReturnType<typeof readBrandMonthlyMetrics>[number];

export function summarizeBrandMonths(readings: BrandMonthlyReading[], metric: BrandMonthlyMetric) {
  const measured = readings.flatMap((reading) => {
    const value = reading[metric];
    return value === null ? [] : [{ month: reading.month, value }];
  });
  const ordered = measured.map((reading) => reading.value).sort((left, right) => left - right);
  const count = ordered.length;
  const low = ordered[0] ?? null;
  const high = ordered.at(-1) ?? null;
  const middle = Math.floor(count / 2);
  return {
    expectedCount: readings.length,
    count,
    complete:
      count > 0 && count === readings.length && readings.every((reading) => reading.complete),
    low,
    high,
    // Keep an exact half-unit median for even counts. Display formatting can
    // round once; selecting an arbitrary one of the middle months cannot.
    median: count
      ? count % 2
        ? ordered[middle]
        : (ordered[middle - 1] + ordered[middle]) / 2
      : null,
    lowMonths: measured.filter((reading) => reading.value === low).map((reading) => reading.month),
    highMonths: measured
      .filter((reading) => reading.value === high)
      .map((reading) => reading.month),
  };
}
