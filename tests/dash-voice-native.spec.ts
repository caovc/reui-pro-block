import { expect, test, type Page } from "@playwright/test";
import { button, dialog, fitsPage, openDashboard } from "./dash-shared-helpers";

async function choose(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Voice analytics " +
        primitive +
        " " +
        width +
        "px combines scopes, filters and local reports",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 4);
        const metrics = page.getByRole("group", { name: "Call metrics" });
        const calls = metrics.getByRole("button", { name: /^Calls/ });
        const range = page.getByRole("group", { name: "Chart range" });
        await expect(metrics.getByRole("button")).toHaveCount(6);
        await expect(calls).toContainText("482,032");
        await expect(range).toContainText("43,457");
        await metrics.getByRole("button", { name: /^Avg. duration/ }).click();
        const plot = page.getByRole("group", { name: /^Avg. duration over time/ });
        await plot.press("End");
        await expect(plot.getByRole("status")).toContainText("24 Aug");
        await button(page, "Configure").click();
        await page.getByRole("menuitemcheckbox", { name: "Min and Max" }).click();
        await expect(range).toHaveCount(0);
        await choose(page, "Date range", "Last 14 days");
        await choose(page, "Aggregation interval", "Weekly");
        await choose(page, "Agent scope", "Support");
        for (const option of ["Business Hours", "Weekdays"]) {
          await page.getByRole("button", { name: /^Add Filter/ }).click();
          await page.getByRole("menuitemradio", { name: option, exact: true }).click();
        }
        const filters = button(page, "Add Filter 2");
        await expect(filters).toBeVisible();
        expect(await filters.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
        await fitsPage(page);
        await expect(calls).toContainText("288,438");
        const ranking = page.getByRole("list", { name: "Agent ranking" });
        await expect(ranking.getByRole("listitem")).toHaveCount(4);
        await choose(page, "Agent metric", "Share");
        await expect(ranking.getByRole("listitem").first()).toContainText("63.3%");
        await button(page, "Add").click();
        await page.getByLabel("Report name").fill("Support report");
        await button(page, "Save report").click();
        await choose(page, "Agent scope", "Sales");
        await expect(calls).not.toContainText("288,438");
        await button(page, "Support report").click();
        await expect(calls).toContainText("288,438");
        await button(page, "View more").click();
        await expect(dialog(page, "Call details").locator("dt")).toHaveCount(2);
        const file = page.waitForEvent("download");
        await button(page, "Download CSV").click();
        expect((await file).suggestedFilename()).toBe("voice-calls.csv");
        await page.keyboard.press("Escape");
        await expect(button(page, "View more")).toBeFocused();
        await button(page, "Disconnect Slack").click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
        await button(page, "Disconnect Slack").click();
        await page.getByRole("alertdialog").getByRole("button", { name: "Disconnect" }).click();
        await expect(button(page, "Reconnect Slack")).toBeVisible();
        await button(page, "Manage").click();
        const manager = dialog(page, "Manage integrations");
        await manager.getByRole("button", { name: "Reconnect Slack" }).click();
        await manager.getByRole("button", { name: "Done" }).click();
        await expect(button(page, "Disconnect Slack")).toBeVisible();
        await fitsPage(page);
      },
    );
  }
}
