import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Task progress " +
        primitive +
        " " +
        width +
        "px updates completion, queues and work estimate",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
        await openMetric(page, primitive, width, 9);
        const scope = page.locator('[data-metric="stats-9"]');
        const picker = scope.getByRole("combobox", { name: "Task period" });
        const meter = scope.getByRole("progressbar", { name: "Tasks done" });
        await expect(scope.getByRole("heading")).toHaveText("Tasks Overview");
        await expect(picker).toContainText("This Month");
        await expect(scope.locator("dt")).toHaveText(["Backlog", "In Progress", "In Review"]);
        await expect(scope.locator("dd")).toHaveText(["28", "14", "8"]);
        await expect(scope.getByText("96", { exact: true })).toBeVisible();
        await expect(meter).toHaveAttribute("aria-valuenow", "66");
        await expect(scope).toContainText("1w 4d 2h");
        await picker.focus();
        await page.keyboard.press("Enter");
        await expect(page.getByRole("option")).toHaveText([
          "All Time",
          "This Month",
          "Last Month",
          "This Year",
          "Last Year",
        ]);
        await page.keyboard.press("Escape");
        await expect(picker).toBeFocused();
        await expect(picker).toContainText("This Month");
        for (const [range, done, progress, queues, estimate] of [
          ["All Time", "1,489", "93", ["68", "34", "12"], "4w 2d"],
          ["Last Year", "635", "95", ["21", "9", "1"], "1w 1d 4h"],
          ["This Year", "781", "91", ["44", "23", "11"], "2w 4d 5h"],
          ["Last Month", "108", "80", ["12", "9", "6"], "4d 4h"],
          ["This Month", "96", "66", ["28", "14", "8"], "1w 4d 2h"],
        ] as const) {
          await picker.click();
          await page.getByRole("option", { name: range, exact: true }).click();
          await expect(picker).toContainText(range);
          await expect(meter).toHaveAttribute("aria-valuenow", progress);
          await expect(scope.getByText(done, { exact: true })).toBeVisible();
          await expect(scope.locator("dd")).toHaveText([...queues]);
          await expect(scope).toContainText(estimate);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
