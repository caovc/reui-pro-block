import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "Capacity usage " +
        primitive +
        " " +
        width +
        "px keeps alerts and downloads attached to the pinned cell",
      async ({ page }) => {
        await openMetric(page, primitive, width, 18);
        const articles = page.getByRole("article");
        await expect(articles).toHaveCount(3);
        const positions = await articles.evaluateAll(
          (cards) => new Set(cards.map((card) => card.getBoundingClientRect().top)).size,
        );
        expect(positions).toBe(width < 1024 ? 3 : 1);
        for (const [name, amount] of [
          ["Invoices Collected", "88"],
          ["Stock Replenished", "60"],
          ["Budget Utilized", "55"],
        ]) {
          const meter = page.getByRole("meter", { name: name + " usage" });
          await expect(meter).toHaveAttribute("aria-valuenow", amount);
          await expect(meter.locator('[data-slot="progress"]')).toHaveCount(40);
        }
        const budget = page.getByRole("article", { name: "Budget Utilized" });
        await expect(budget).toContainText("$1.4M");
        const menu = budget.getByRole("button", { name: "Budget Utilized actions" });
        const action = async (name: string) => {
          await menu.press("Enter");
          await page.getByRole("menuitem", { name, exact: true }).click();
        };
        await action("View Details");
        const details = page.getByRole("dialog", { name: "Budget Utilized details" });
        await expect(details).toContainText("$1,430,000");
        await expect(details).toContainText("$1,170,000");
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
        await action("Set Alert");
        await page.getByRole("button", { name: "Save alert" }).click();
        await expect(budget.getByText("Alert triggered · At least 55%")).toBeVisible();
        await action("Pin to Dashboard");
        await expect(articles.first()).toHaveAccessibleName("Budget Utilized");
        await expect(budget.getByText("Alert triggered · At least 55%")).toBeVisible();
        const download = page.waitForEvent("download");
        await action("Export Data");
        expect((await download).suggestedFilename()).toBe("budget-utilized.csv");
        await action("Unpin from Dashboard");
        await expect(articles.first()).toHaveAccessibleName("Invoices Collected");
        await action("Set Alert");
        await page.getByRole("button", { name: "Remove alert" }).click();
        await expect(budget.getByText(/Alert triggered/)).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
