import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "settings-4 " +
        primitive +
        " " +
        width +
        "px reviews, syncs, disconnects, removes, restores and adds apps",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 4);
        const view = page.locator('[data-preference="settings-4"]');
        const button = (name: string) => view.getByRole("button", { name, exact: true });
        const trigger = (name: string) => button("Open actions for " + name);
        const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const row = (name: string) => view.getByRole("listitem", { name, exact: true });
        await expect(view.getByRole("list")).toHaveCount(3);
        await expect(view.getByRole("listitem")).toHaveCount(9);
        await expect(row("Slack")).toContainText("Needs review");
        await trigger("Slack").press("Enter");
        await expect(page.getByRole("menuitem")).toHaveText([
          "Review setup",
          "Reconnect",
          "Remove connection",
        ]);
        await menu("Review setup").click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toHaveAccessibleName("Review setup");
        await dialog.getByRole("switch", { name: "Automatic updates" }).click();
        await dialog.getByRole("button", { name: "Reconnect" }).click();
        await expect(trigger("Slack")).toBeFocused();
        await expect(row("Slack")).toContainText("Connected");
        await trigger("Slack").click();
        await expect(page.getByRole("menuitem")).toHaveText([
          "Manage connection",
          "Sync now",
          "Disconnect",
          "Remove connection",
        ]);
        await menu("Manage connection").click();
        await expect(dialog.getByRole("switch", { name: "Automatic updates" })).not.toBeChecked();
        await page.keyboard.press("Escape");
        await expect(trigger("Slack")).toBeFocused();
        await trigger("Zoom").click();
        await expect(page.getByRole("menu")).toHaveAccessibleName("Open actions for Zoom");
        await expect(menu("Sync now")).toHaveCount(1);
        await menu("Sync now").click();
        await expect(view.getByRole("status")).toHaveText("Zoom sample sync 1 complete");
        await trigger("Zoom").click();
        await menu("Disconnect").click();
        await dialog.getByRole("button", { name: "Disconnect" }).click();
        await expect(row("Zoom")).toContainText("Disconnected");
        await trigger("Zoom").click();
        await menu("Reconnect").click();
        await expect(row("Zoom")).toContainText("Connected");
        await trigger("Zoom").click();
        await menu("Remove connection").click();
        await dialog.getByRole("button", { name: "Remove", exact: true }).click();
        await expect(row("Zoom")).toHaveCount(0);
        await button("Restore Zoom").click();
        await expect(row("Zoom")).toContainText("Connected");
        await trigger("Zoom").click();
        await menu("Sync now").click();
        await expect(view.getByRole("status")).toHaveText("Zoom sample sync 2 complete");
        await button("Add connection").click();
        await dialog.getByRole("combobox", { name: "Available service" }).click();
        await page.getByRole("option", { name: "Notion", exact: true }).click();
        await dialog.getByRole("button", { name: "Add connection" }).click();
        await expect(row("Notion")).toContainText("Connected");
        await expect(view.getByRole("listitem")).toHaveCount(10);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
