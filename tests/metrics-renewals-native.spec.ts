import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Subscription Alerts " +
        primitive +
        " " +
        width +
        "px plan mix, local renewal and undo per period",
      async ({ page }) => {
        await openMetric(page, primitive, width, 3);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const period = page.getByRole("combobox", { name: "Subscription period" });
        const rows = page.getByRole("list", { name: "Renewal reminders" }).getByRole("listitem");
        await expect(rows).toHaveCount(3);
        await expect(page.getByText("$128,400", { exact: true })).toBeVisible();
        await expect(
          page.getByRole("img", { name: "Free 60%, Pro 30%, Enterprise 10%" }),
        ).toBeVisible();
        await expect(
          page.locator('[data-reui-chart="c-chart-12"] .recharts-bar-rectangle path'),
        ).toHaveCount(3);
        await action("About Enterprise plans").hover();
        await expect(page.getByRole("tooltip")).toContainText("custom contracts");
        await action("Renew Birch Co").press("Enter");
        await expect(page.getByRole("dialog", { name: "Renew Birch Co?" })).toContainText(
          "Expires in 3 days",
        );
        await action("Cancel").click();
        await expect(action("Renew Birch Co")).toBeFocused();
        await action("Renew Birch Co").click();
        await action("Confirm renewal").click();
        await expect(rows.first()).toContainText("Renewed");
        await expect(rows.nth(1)).toContainText("5d");
        await period.click();
        await expect(page.getByRole("option")).toHaveCount(4);
        await page.getByRole("option", { name: "Last Month" }).click();
        await expect(rows).toHaveCount(2);
        await expect(page.getByText("$119,200", { exact: true })).toBeVisible();
        await expect(
          page.getByRole("img", { name: "Free 55%, Pro 32%, Enterprise 13%" }),
        ).toBeVisible();
        await period.click();
        await page.getByRole("option", { name: "This Month" }).click();
        await action("Undo renewal for Birch Co").click();
        await expect(rows.first()).toContainText("3d");
        await expect(action("Renew Birch Co")).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
