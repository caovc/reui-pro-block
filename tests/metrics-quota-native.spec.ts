import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "API quota " +
        primitive +
        " " +
        width +
        "px reconciles service calls and credit and restores focus",
      async ({ page }) => {
        await openMetric(page, primitive, width, 11);
        const card = page.locator('[data-metric="stats-11"]');
        await expect(card.getByRole("heading")).toHaveText("API Call Quota");
        await expect(card).toContainText("Used calls: 2150");
        await expect(card).toContainText("$4.30");
        await expect(card).toContainText("2850 free calls left");
        await expect(card.locator("time")).toHaveAttribute("datetime", "2027-01-01");
        await expect(card.getByRole("progressbar", { name: "API calls used" })).toHaveAttribute(
          "aria-valuenow",
          "43",
        );
        const trigger = card.getByRole("button", { name: "View API usage" });
        await trigger.press("Enter");
        const detail = page.getByRole("dialog", { name: "API usage", exact: true });
        await expect(detail).toBeVisible();
        const table = detail.getByRole("table", { name: "Usage by service" });
        await expect(table.getByRole("row")).toHaveCount(4);
        await expect(table.getByRole("cell")).toHaveText([
          "Search",
          "1240",
          "$2.48",
          "Reports",
          "650",
          "$1.30",
          "Sync",
          "260",
          "$0.52",
        ]);
        await expect(detail.locator("dd")).toHaveText(["$4.30", "−$4.30", "$0.00"]);
        expect(await detail.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(
          0,
        );
        await page.keyboard.press("Escape");
        await expect(detail).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.click();
        await detail.getByRole("button", { name: "Done" }).click();
        await expect(detail).toBeHidden();
        await expect(trigger).toBeFocused();
      },
    );
  }
}
