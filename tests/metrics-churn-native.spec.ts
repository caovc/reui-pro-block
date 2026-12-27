import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

const summaries = {
  7: [
    ["Total Sales & Cost", "$932.04k", "+4.7%", "+42.04k vs prev. 60 days"],
    ["New Customers", "1,304", "+4.3%", "+54 vs last quarter"],
    ["Churn Rate", "2.6%", "-10.3%", "-0.3 pp vs prev. 30 days"],
  ],
  8: [
    ["Active Projects", "18", "+12.5%", "From Jan 01 - Jul 31, 2026"],
    ["Orders Processed", "3,544", "+3.8%", "From Jan 01 - Jul 31, 2026"],
    ["Churned Users", "87", "-2.2%", "From Jan 01 - Jul 31, 2026"],
  ],
  12: [
    ["Support Tickets", "350", "7 Open, 343 Closed"],
    ["Resolved", "98%", "+2.1% this month"],
    ["Satisfaction Rate", "4.8", "Avg. (out of 5)"],
  ],
} as const;

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    for (const id of [7, 8, 12] as const) {
      test(
        "Read-only stats " +
          id +
          " " +
          primitive +
          " " +
          width +
          "px compares three periods or support outcomes",
        async ({ page }) => {
          await openMetric(page, primitive, width, id);
          const scope = page.locator('[data-metric="stats-' + id + '"]');
          await expect(scope.getByRole("button")).toHaveCount(0);
          await expect(scope.locator('[data-slot="frame-panel"]')).toHaveCount(id === 7 ? 1 : 3);
          await expect(scope.locator('[data-slot="icon-tile"]')).toHaveCount(id === 7 ? 0 : 3);
          for (const [name, value, badge, detail] of summaries[id]) {
            const card = scope.getByRole("article", { name, exact: true });
            await expect(card.getByRole("heading")).toHaveText(name);
            await expect(card.locator("strong")).toHaveText(value);
            await expect(card.locator('[data-slot="badge"]')).toHaveText(badge);
            if (detail) await expect(card).toContainText(detail);
          }
          const metrics = await scope.getByRole("article").evaluateAll((cards) =>
            cards.map((card) => {
              const { left, right, top, bottom } = card.getBoundingClientRect();
              return { left, right, top, bottom, overflow: card.scrollWidth - card.clientWidth };
            }),
          );
          expect(metrics).toHaveLength(3);
          for (const [i, metric] of metrics.entries()) {
            expect(metric.overflow).toBe(0);
            expect(metric.left).toBeGreaterThan(0);
            expect(metric.right).toBeLessThan(width);
            if (!i) continue;
            const previous = metrics[i - 1];
            if (width < 640) {
              expect(metric.left).toBe(previous.left);
              expect(metric.top).toBeGreaterThanOrEqual(previous.bottom);
            } else {
              expect(metric.top).toBe(previous.top);
              expect(metric.left).toBeGreaterThanOrEqual(previous.right);
            }
          }
        },
      );
    }
  }
}
