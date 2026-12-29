import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Cost periods, alerts, budget detail, activity tabs and CSV " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openSolution(page, primitive, width, "ai-ops", 9);
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const activity = page.getByRole("region", { name: "Cost Activity", exact: true });
        const spend = page.getByRole("region", { name: "Spend Pace", exact: true });
        const metric = button("Monthly Spend actions");
        await expect(page.getByRole("heading", { name: "Cost Dashboard" })).toBeVisible();
        await expect(activity).toContainText("20 records");
        await expect(spend).toContainText("$186K");
        await metric.press("Enter");
        await menu("View Report").click();
        await expect(page.getByRole("dialog", { name: "Monthly Spend report" })).toContainText(
          "Last 30 Days",
        );
        await page.keyboard.press("Escape");
        await expect(metric).toBeFocused();
        await metric.click();
        await menu("Add Alert").click();
        await expect(page.getByRole("dialog", { name: "Add Alert" })).toContainText(
          "Threshold reached.",
        );
        await button("Save alert").click();
        await expect(page.getByText("Threshold reached", { exact: true })).toBeVisible();
        await metric.click();
        await menu("Edit Alert").click();
        await button("Remove alert").click();
        await expect(page.getByText("Threshold reached", { exact: true })).toHaveCount(0);
        await metric.click();
        await menu("Remove").click();
        await expect(metric).toHaveCount(0);
        await button("Restore Monthly Spend").click();
        await expect(metric).toBeVisible();
        await spend.getByText("7D", { exact: true }).click();
        await expect(spend).toContainText("$45K");
        await button("Last 7 Days").click();
        await menu("Last 30 Days").click();
        await expect(spend).toContainText("$186K");
        await button("Review Events").click();
        const events = activity.getByRole("tab", { name: /Budget Events.*11/ });
        await expect(events).toHaveAttribute("aria-selected", "true");
        await expect(events).toBeFocused();
        await expect(activity).toContainText("11 records");
        await button("View All").click();
        await expect(activity.getByRole("tab", { name: /Providers.*7/ })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        const action = button("Open actions for Harbor Assistant");
        await action.click();
        await menu("View Budget").click();
        await expect(
          page.getByRole("dialog", { name: "Budget for Harbor Assistant" }),
        ).toContainText("$3,200");
        await page.keyboard.press("Escape");
        await expect(action).toBeFocused();
        await action.click();
        await menu("Mute Alerts").click();
        await action.click();
        await expect(menu("Unmute Alerts")).toBeVisible();
        const pending = page.waitForEvent("download");
        await menu("Export Row").click();
        const file = await pending;
        expect(file.suggestedFilename()).toBe("PROV-3311.csv");
        const csv = await readFile(await file.path(), "utf8");
        expect(csv).toContain("Muted");
        expect(csv).toContain("68200");
        await activity.getByRole("tab", { name: /Prompts.*9/ }).click();
        await expect(activity).toContainText("9 records");
        await expect(activity).toContainText("Returns reply");
        await expect(action).toHaveCount(0);
        const filtered = page.waitForEvent("download");
        await activity.getByRole("button", { name: "Export", exact: true }).click();
        const sheet = await readFile(await (await filtered).path(), "utf8");
        expect(sheet).toContain("PRM-6602");
        expect(sheet).not.toContain("PROV-3311");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
