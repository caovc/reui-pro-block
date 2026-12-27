import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "settings-16 " +
        primitive +
        " " +
        width +
        "px configures preview apps, installs a service and builds a local connector",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 16);
        const view = page.locator('[data-preference="settings-16"]');
        const button = (name: string) => view.getByRole("button", { name, exact: true });
        const dialog = page.getByRole("dialog");
        const row = (name: string) => view.getByRole("listitem", { name, exact: true });
        const activity = dialog.getByRole("switch", { name: "Include activity reports" });
        await expect(view.getByRole("listitem")).toHaveCount(7);
        await expect(row("Claude")).toContainText("Preview");
        await expect(button("Install Claude")).toBeVisible();
        await expect(button("Configure Cursor")).toBeVisible();
        await button("Install Google Calendar").press("Enter");
        await expect(dialog).toHaveAccessibleName("Install Google Calendar");
        await dialog.getByRole("combobox", { name: "Destination" }).click();
        await page.getByRole("option", { name: "Project log" }).click();
        await expect(dialog.getByRole("combobox", { name: "Destination" })).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(activity).toBeFocused();
        await activity.press("Space");
        await expect(activity).not.toBeChecked();
        await dialog.getByRole("button", { name: "Install", exact: true }).click();
        await expect(row("Google Calendar")).toContainText("Connected");
        await expect(view.getByRole("status")).toContainText("Project log");
        await button("Configure Google Calendar").click();
        await expect(activity).not.toBeChecked();
        await expect(dialog.getByRole("combobox", { name: "Destination" })).toContainText(
          "Project log",
        );
        await activity.click();
        await page.keyboard.press("Escape");
        await expect(button("Configure Google Calendar")).toBeFocused();
        await button("Configure Google Calendar").click();
        await expect(activity).not.toBeChecked();
        await dialog.getByRole("button", { name: "Disconnect" }).click();
        await expect(row("Google Calendar")).toContainText("Available");
        await button("Build Connector").click();
        const name = dialog.getByRole("textbox", { name: "Connector name" });
        const add = dialog.getByRole("button", { name: "Add connector" });
        await expect(add).toBeDisabled();
        await name.fill(" slack ");
        await expect(add).toBeDisabled();
        await expect(dialog.getByRole("alert")).toHaveText(
          "This connector name is already in use.",
        );
        await name.fill(" Studio Ledger ");
        await add.click();
        await expect(row("Studio Ledger")).toContainText("Connected");
        await expect(view.getByRole("listitem")).toHaveCount(8);
        await button("Configure Studio Ledger").click();
        await activity.click();
        await dialog.getByRole("button", { name: "Save changes" }).click();
        await button("Configure Studio Ledger").click();
        await expect(activity).not.toBeChecked();
        await dialog.getByRole("button", { name: "Cancel" }).click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
