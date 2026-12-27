import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "KPI callouts " + primitive + " " + width + "px retain focus after reading the three reports",
      async ({ page }) => {
        await openMetric(page, primitive, width, 15);
        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(3);
        const rows = await cards.evaluateAll(
          (elements) =>
            new Set(elements.map((element) => element.getBoundingClientRect().top)).size,
        );
        expect(rows).toBe(width < 768 ? 3 : 1);
        const url = page.url();
        for (const [name, title, figure] of [
          ["Read full story", "NPS Improvement", "614"],
          ["See user insights", "Active Users", "5,380"],
          ["View ARR breakdown", "ARR Growth", "−$150K"],
        ]) {
          const trigger = page.getByRole("button", { name, exact: true });
          await trigger.press("Enter");
          await expect(page.getByRole("dialog", { name: title, exact: true })).toContainText(
            figure,
          );
          await page.keyboard.press("Escape");
          await expect(trigger).toBeFocused();
        }
        expect(page.url()).toBe(url);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
