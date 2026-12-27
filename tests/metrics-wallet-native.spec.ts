import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Wallet Balance " + primitive + " " + width + "px decimal validation, allocation and undo",
      async ({ page }) => {
        await openMetric(page, primitive, width, 5);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const opening = page.getByText("$10,976.95", { exact: true });
        const shares = page.locator('dl[aria-label="Currency allocation"] dd');
        await expect(shares).toHaveText(["30%", "20%", "15%", "20%", "15%"]);
        const bars = page.locator('[aria-hidden="true"] > [data-slot="separator"]');
        await expect(bars).toHaveCount(5);
        const sizes = await bars.evaluateAll((nodes) =>
          nodes.map((node) => node.getBoundingClientRect().width),
        );
        expect(Math.abs(sizes[0] / sizes[2] - 2)).toBeLessThan(0.01);
        await expect(opening).toBeVisible();
        await action("Topup").press("Enter");
        const amount = page.getByRole("textbox", { name: "Demo amount" });
        await amount.fill("4.123");
        await expect(page.getByRole("alert")).toContainText("two decimal places");
        await expect(action("Add demo funds")).toBeDisabled();
        await amount.fill("1.00");
        await action("Cancel").click();
        await expect(action("Topup")).toBeFocused();
        await expect(opening).toBeVisible();
        await action("Topup").click();
        await expect(amount).toHaveValue("");
        await amount.fill("2500.25");
        await expect(page.getByRole("dialog", { name: "Topup" })).toContainText("$13,477.20");
        await action("Add demo funds").click();
        await expect(page.getByText("$13,477.20", { exact: true })).toBeVisible();
        await expect(page.getByText("+29.8%", { exact: true })).toBeVisible();
        await expect(shares).toHaveText(["43%", "17%", "12%", "16%", "12%"]);
        await action("Topup").click();
        await amount.fill("0.01");
        await amount.press("Enter");
        await expect(page.getByText("$13,477.21", { exact: true })).toBeVisible();
        await action("Undo topup").click();
        await expect(page.getByText("$13,477.20", { exact: true })).toBeVisible();
        await action("Undo topup").click();
        await expect(opening).toBeVisible();
        await expect(shares).toHaveText(["30%", "20%", "15%", "20%", "15%"]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
