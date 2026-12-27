import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "KPI Scorecard " + primitive + " " + width + "px pin, share, cancel, remove and restore",
      async ({ page }) => {
        await openMetric(page, primitive, width, 2);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(4);
        await expect(cards.first()).toContainText("$892.2M");
        await expect(cards.nth(1)).toContainText("12,800");
        await expect(cards.nth(2)).toContainText("-1.2%");
        await expect(cards.last()).toContainText("2.3%");
        expect(
          new Set(
            await cards.evaluateAll((nodes) =>
              nodes.map((node) => getComputedStyle(node).backgroundColor),
            ),
          ).size,
        ).toBe(4);
        const menu = action("Refunds actions");
        await menu.click();
        await item("Pin to Dashboard").click();
        await expect(cards.first()).toHaveAccessibleName("Refunds");
        await menu.click();
        await item("Share").click();
        const share = page.getByRole("dialog", { name: "Share" });
        await expect(share).toContainText("320 · -1.2%");
        await expect(share).toContainText("Last month: 340");
        await action("Copy snapshot").click();
        await expect(share.getByRole("status")).toContainText(/Snapshot copied|manually/);
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
        await menu.click();
        await item("Remove").click();
        await action("Cancel").click();
        await expect(cards).toHaveCount(4);
        await menu.click();
        await item("Remove").click();
        await action("Remove").click();
        await expect(cards).toHaveCount(3);
        await action("Restore Refunds").press("Enter");
        await expect(cards.first()).toHaveAccessibleName("Refunds");
        await menu.click();
        await item("Unpin from Dashboard").click();
        await expect(cards.nth(2)).toHaveAccessibleName("Refunds");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
