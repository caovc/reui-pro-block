import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Leads Overview " +
        primitive +
        " " +
        width +
        "px period updates badge, progress, thirty segments and source",
      async ({ page }) => {
        await openMetric(page, primitive, width, 4);
        const period = page.getByRole("combobox", { name: "Leads period" });
        const bar = page.getByRole("progressbar", { name: "New leads" });
        const meter = page.getByRole("meter", { name: "Returning leads" });
        await expect(page.getByText("21.43%", { exact: true })).toBeVisible();
        await expect(bar).toHaveAttribute("aria-valuenow", "21.43");
        await expect(meter).toHaveAttribute("aria-valuenow", "79");
        const segments = meter.locator('[data-slot="progress"]');
        await expect(segments).toHaveCount(30);
        await expect(meter.locator('[data-slot="progress"][aria-valuenow="100"]')).toHaveCount(24);
        await page.getByRole("button", { name: "About Conversion Rate" }).hover();
        await expect(page.getByRole("tooltip")).toContainText("converted to customers");
        await period.press("Enter");
        await expect(page.getByRole("option")).toHaveCount(5);
        await page.getByRole("option", { name: "Last Month" }).click();
        await expect(page.getByText("72", { exact: true })).toBeVisible();
        await expect(page.getByText("168", { exact: true })).toBeVisible();
        await expect(page.getByText("30.00%", { exact: true })).toBeVisible();
        await expect(bar).toHaveAttribute("aria-valuenow", "30");
        await expect(meter).toHaveAttribute("aria-valuenow", "70");
        await expect(meter.locator('[data-slot="progress"][aria-valuenow="100"]')).toHaveCount(21);
        await expect(page.getByText("Google", { exact: true })).toBeVisible();
        await expect(page.getByText("11.3%", { exact: true })).toBeVisible();
        await period.click();
        await page.getByRole("option", { name: "All Time" }).click();
        await expect(page.getByText("2,244", { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
