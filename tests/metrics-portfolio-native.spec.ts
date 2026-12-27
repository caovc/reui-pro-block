import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "Portfolio allocation " +
        primitive +
        " " +
        width +
        "px uses independent periods, hints and manager lists",
      async ({ page }) => {
        await openMetric(page, primitive, width, 17);
        const sleeve = (name: string) => page.getByRole("article", { name, exact: true });
        const equities = sleeve("Equities");
        const income = sleeve("Fixed Income");
        const alternatives = sleeve("Alternatives");
        const meter = equities.getByRole("meter", { name: "Equities allocation" });
        await expect(meter).toHaveAttribute("aria-valuenow", "52");
        await expect(meter.locator('[data-slot="progress"]')).toHaveCount(40);
        await equities.getByRole("button", { name: "About Equities" }).hover();
        await expect(page.locator('[data-slot="tooltip-content"]')).toContainText("listed stocks");
        await page.keyboard.press("Escape");
        await equities.getByRole("tab", { name: "Month" }).focus();
        const quarter = equities.getByRole("tab", { name: "Quarter" });
        await page.keyboard.down("ArrowRight");
        try {
          await expect(quarter).toBeFocused();
          await expect(quarter).toHaveAttribute("aria-selected", "true");
        } finally {
          await page.keyboard.up("ArrowRight");
        }
        await expect(quarter).toBeFocused();
        await expect(quarter).toHaveAttribute("aria-selected", "true");
        await expect(meter).toHaveAttribute("aria-valuenow", "55");
        await expect(equities).toContainText("+6.2%");
        await expect(equities).toContainText("$6.1M");
        await expect(income).toContainText("vs last month");
        await income.getByRole("tab", { name: "Year" }).click();
        await expect(income).toContainText("-4.2%");
        await expect(income).toContainText("$3.5M");
        await alternatives.getByRole("tab", { name: "Week" }).click();
        await expect(alternatives).toContainText("14%");
        await expect(alternatives).toContainText("$1.4M");
        await expect(equities).toContainText("vs last quarter");
        const managers = equities.getByRole("button", { name: "Equities managers" });
        await managers.press("Enter");
        await expect(page.getByText("Mira Stone", { exact: true })).toBeVisible();
        await expect(
          page.locator('[data-slot="popover-content"]').getByRole("listitem"),
        ).toHaveCount(6);
        await page.keyboard.press("Escape");
        await expect(managers).toBeFocused();
        const positions = await page
          .getByRole("article")
          .evaluateAll(
            (cards) => new Set(cards.map((card) => card.getBoundingClientRect().top)).size,
          );
        expect(positions).toBe(width < 1024 ? 3 : 1);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
