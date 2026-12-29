import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Evaluation ranges, failure expansion, regression filtering and columns " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openSolution(page, primitive, width, "agents", 8);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const suites = page.getByRole("region", { name: "Suite Results", exact: true });
        const cases = page.getByRole("region", { name: "Case Results", exact: true });
        const nightly = page.getByRole("region", { name: "Pass Rate Trend", exact: true });
        const toggle = page.getByRole("switch", { name: "Regressions Only" });
        const picker = button("May 12, 2026 - Jun 10, 2026");
        const range = page.getByRole("dialog", { name: "Report date range" });
        await expect(page.getByRole("heading", { name: "Evaluation Report" })).toBeVisible();
        await expect(nightly).toContainText("94.6%");
        await expect(nightly).toContainText("-0.1 pts");
        await expect(suites).toContainText("212 of 224 cases passed");
        await expect(suites.getByRole("progressbar")).toHaveCount(3);
        await button("Toggle remaining suites").press("Enter");
        await expect(suites.getByRole("progressbar")).toHaveCount(5);
        await button("Toggle remaining suites").press("Space");
        await expect(suites.getByRole("progressbar")).toHaveCount(3);
        await picker.click();
        await range.getByRole("button", { name: "Yesterday", exact: true }).click();
        await button("Cancel").click();
        await expect(picker).toBeFocused();
        await picker.click();
        await range.getByRole("button", { name: "Last 7 days", exact: true }).click();
        await button("Apply").click();
        await expect(range).toBeHidden();
        await expect(button("Jun 4, 2026 - Jun 10, 2026")).toBeFocused();
        await expect(nightly).toContainText("Jun 04 to Jun 10");
        await expect(button("Collapse failing case detail")).toHaveCount(4);
        const first = cases.getByRole("row").filter({ hasText: "EVAL-5114" });
        await first.getByRole("button", { name: "Collapse failing case detail" }).press("Enter");
        await expect(cases.getByText("Opening sounds apologetic")).toHaveCount(0);
        await first.getByRole("button", { name: "Expand failing case detail" }).press("Space");
        await expect(cases.getByText("Opening sounds apologetic")).toBeVisible();
        await toggle.press("Space");
        await expect(toggle).toBeChecked();
        await expect(button("Expand failing case detail")).toHaveCount(3);
        await expect(cases.getByRole("row")).toHaveCount(4);
        await expect(cases).toContainText("EVAL-5107");
        await expect(cases).not.toContainText("EVAL-5168");
        await first.getByRole("button", { name: "Expand failing case detail" }).click();
        await expect(cases.getByText("Opening sounds apologetic")).toBeVisible();
        await button("Clear").click();
        await button("Filters").click();
        for (const value of ["Impact", "is", "High"]) {
          await page.getByRole("option", { name: value, exact: true }).click();
        }
        await expect(cases.getByRole("row")).toHaveCount(3);
        await button("Reviewer").click();
        await page.getByRole("menuitem", { name: "Pin to left", exact: true }).click();
        await expect(page.getByRole("menu")).toHaveCount(0);
        await button("Unpin Reviewer column").click();
        await button("Delta").click();
        await page.getByRole("menuitem", { name: "Desc", exact: true }).click();
        await expect(cases.getByRole("row").nth(1)).toContainText("EVAL-5107");
        const pending = page.waitForEvent("download");
        await button("Export").click();
        const file = await pending;
        expect(file.suggestedFilename()).toBe("evaluation-report.csv");
        const csv = await readFile(await file.path(), "utf8");
        expect(csv).toContain("EVAL-5131");
        expect(csv).toContain("EVAL-5107");
        expect(csv.indexOf("EVAL-5107")).toBeLessThan(csv.indexOf("EVAL-5131"));
        expect(csv).not.toContain("EVAL-5114");
        await button("Clear").click();
        await toggle.click();
        await expect(cases.getByRole("row").nth(1)).toContainText("EVAL-5119");
        await expect(button("Collapse failing case detail")).toHaveCount(3);
        await button("Go to page 2").click();
        await expect(button("Collapse failing case detail")).toHaveCount(4);
        await expect(cases).toContainText("6 - 10 of 10");
        await button("Refresh").click();
        await expect(page.getByText("Nightly evals · generated Jun 10, 02:15")).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
