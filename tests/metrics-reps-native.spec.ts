import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openMetric } from "./application-metrics-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Rep Performance " +
        primitive +
        " " +
        width +
        "px quarterly follow-ups, conflict guard and report download",
      async ({ page }) => {
        await openMetric(page, primitive, width, 6);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const period = page.getByRole("combobox", { name: "Sales quarter" });
        const pipeline = page.getByRole("progressbar", { name: "Pipeline Progress" });
        await expect(pipeline).toHaveAttribute("aria-valuenow", "76");
        await expect(page.getByText("$182.4k", { exact: true })).toBeVisible();
        await period.click();
        await expect(page.getByRole("option")).toHaveCount(4);
        await page.getByRole("option", { name: "Q4 - 2024" }).click();
        await expect(pipeline).toHaveAttribute("aria-valuenow", "84");
        await expect(page.getByText("$209.3k", { exact: true })).toBeVisible();
        await action("Staff Performance actions").click();
        await page.getByRole("menuitem", { name: "Pin to Dashboard" }).click();
        await expect(page.getByRole("img", { name: "Pinned to dashboard" })).toBeVisible();
        await expect(action("Staff Performance actions")).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(action("Schedule")).toBeFocused();
        await action("Schedule").press("Enter");
        const topic = page.getByRole("textbox", { name: "Topic" });
        await topic.fill("   ");
        await expect(action("Add follow-up")).toBeDisabled();
        await topic.fill("Review signed accounts");
        await expect(action("Choose follow-up date")).toContainText("Nov 11, 2024");
        await action("Add follow-up").click();
        const activity = page.getByRole("list", { name: "Recent Activity" });
        await expect(activity).toContainText("Review signed accounts · 10:00");
        await action("Schedule").click();
        await expect(page.getByRole("alert")).toContainText("already scheduled");
        await expect(action("Add follow-up")).toBeDisabled();
        await page.getByRole("combobox", { name: "Time", exact: true }).click();
        await page.getByRole("option", { name: "11:00" }).click();
        await expect(action("Add follow-up")).toBeEnabled();
        await action("Cancel").click();
        await action("Full Report").click();
        const report = page.getByRole("dialog", { name: "Full Report" });
        await expect(report).toContainText("Q4 - 2024");
        await expect(report).toContainText("Review signed accounts");
        await expect(report.getByRole("listitem")).toHaveCount(4);
        const pending = page.waitForEvent("download");
        await action("Export CSV").click();
        const download = await pending;
        expect(download.suggestedFilename()).toBe("sales-q4-2024.csv");
        const csv = await readFile(await download.path(), "utf8");
        expect(csv).toContain("Review signed accounts");
        expect(csv).toContain("2024-11-11 10:00");
        expect(csv).toContain("$209.3k");
        await action("Done").click();
        await expect(action("Full Report")).toBeFocused();
        await period.click();
        await page.getByRole("option", { name: "Q3 - 2024" }).click();
        await expect(activity).not.toContainText("Review signed accounts");
        await expect(pipeline).toHaveAttribute("aria-valuenow", "76");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
