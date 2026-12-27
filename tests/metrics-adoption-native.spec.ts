import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";
import { exerciseReport } from "./metrics-gauge-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "Feature adoption " +
        primitive +
        " " +
        width +
        "px updates weighted cohorts and retains history",
      async ({ page }) => {
        await openMetric(page, primitive, width, 14);
        await expect(page.getByRole("meter")).toHaveCount(8);
        await expect(page.getByText("84%", { exact: true })).toBeVisible();
        const partners = page.getByRole("meter", { name: "Partners" });
        await expect(partners).toHaveAttribute("aria-valuenow", "0");
        await expect(partners.locator('[data-slot="progress"]')).toHaveCount(6);
        await exerciseReport(
          page,
          "Feature Adoption",
          "189/225 · 84%",
          "207/225 · 92%",
          "feature-adoption",
        );
        await expect(partners).toHaveAttribute("aria-valuenow", "20");
        await expect(page.getByText("92%", { exact: true })).toBeVisible();
      },
    );
  }
}
