import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";
import { exerciseReport } from "./metrics-gauge-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "Compliance checks " +
        primitive +
        " " +
        width +
        "px uses the same denominator for results and gauge",
      async ({ page }) => {
        await openMetric(page, primitive, width, 13);
        const meter = page.getByRole("meter", { name: "Checks passing" });
        await expect(meter).toHaveAttribute("aria-valuenow", "67");
        await expect(meter.locator('[data-slot="progress"]')).toHaveCount(30);
        await expect(page.getByText("20/30 checks passing")).toBeVisible();
        await exerciseReport(
          page,
          "Compliance Checks",
          "20/30 · 67%",
          "25/30 · 83%",
          "compliance-checks",
        );
        await expect(meter).toHaveAttribute("aria-valuenow", "83");
        await expect(page.getByText("25/30 checks passing")).toBeVisible();
      },
    );
  }
}
