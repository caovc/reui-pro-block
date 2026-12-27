import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Notification Channels " +
        primitive +
        " " +
        width +
        "px tab keyboard, per-cell edits and session restore",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 11);
        const tab = (name: string) => page.getByRole("tab", { name, exact: true });
        const cell = (name: string) => page.getByRole("checkbox", { name, exact: true });
        await expect(page.getByRole("tab")).toHaveCount(4);
        await expect(page.getByRole("checkbox")).toHaveCount(27);
        const assigned = cell("Task assigned to you · Slack");
        await expect(assigned).not.toBeChecked();
        await assigned.press("Space");
        await expect(assigned).toBeChecked();
        await expect(cell("Task assigned to you · Email")).toBeChecked();
        await expect(cell("File attachment added · Slack")).not.toBeChecked();
        await tab("Projects").press("ArrowRight");
        await expect(tab("Messages")).toBeFocused();
        await expect(tab("Messages")).toBeInViewport({ ratio: 0.99 });
        await tab("Messages").press("Enter");
        await expect(page.getByRole("checkbox")).toHaveCount(18);
        await expect(cell("New direct message · Slack")).toBeChecked();
        await cell("New direct message · Slack").click();
        await tab("Reports").click();
        await tab("Reports").press("ArrowRight");
        await expect(tab("System")).toBeFocused();
        await expect(tab("System")).toBeInViewport({ ratio: 0.99 });
        await tab("Reports").click();
        await expect(page.getByRole("checkbox")).toHaveCount(9);
        await expect(cell("Monthly performance report · Email")).toBeChecked();
        await tab("System").click();
        await expect(page.getByRole("checkbox")).toHaveCount(21);
        await expect(cell("Scheduled maintenance · Slack")).toBeChecked();
        await expect(cell("Password changed · In-app")).not.toBeChecked();
        await tab("Messages").click();
        await expect(cell("New direct message · Slack")).not.toBeChecked();
        await tab("Projects").click();
        await expect(assigned).toBeChecked();
        await page.reload();
        await expect(assigned).toBeChecked();
        await tab("Messages").click();
        await expect(cell("New direct message · Slack")).not.toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
