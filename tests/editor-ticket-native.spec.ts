import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const row = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Ticket properties " +
        primitive +
        " " +
        width +
        "px isolates row saves and retains local notes",
      async ({ page }) => {
        await openEditor(page, primitive, width, 7);
        await expect(page.getByRole("button", { name: /^Edit / })).toHaveCount(11);
        await button(page, "Edit Channel").press("Enter");
        const channel = page.getByRole("textbox", { name: "Channel", exact: true });
        await expect(channel).toBeFocused();
        await channel.fill("bad name");
        await expect(button(page, "Save Channel")).toBeDisabled();
        await button(page, "Edit Priority").click();
        await row(page, "Priority").getByRole("combobox").click();
        await page.getByRole("option", { name: "Urgent", exact: true }).click();
        await expect(button(page, "Save all")).toBeDisabled();
        await button(page, "Save Priority").click();
        await expect(button(page, "Edit Priority")).toBeFocused();
        await expect(row(page, "Priority")).toContainText("Urgent");
        await expect(channel).toHaveValue("bad name");
        await channel.press("Escape");
        await expect(button(page, "Edit Channel")).toBeFocused();
        await expect(row(page, "Channel")).toContainText("identity-access");
        await button(page, "Edit Channel").click();
        await channel.fill("team-access");
        await channel.press("Enter");
        await expect(button(page, "Edit Channel")).toBeFocused();
        await expect(row(page, "Channel")).toContainText("team-access");
        await button(page, "Edit SLA").click();
        await row(page, "SLA").getByRole("switch").click();
        await button(page, "Edit Status").click();
        await row(page, "Status").getByRole("combobox").click();
        await page.getByRole("option", { name: "Pending", exact: true }).click();
        await button(page, "Discard all").click();
        await expect(row(page, "SLA")).toContainText("SLA Met");
        await expect(row(page, "Status")).toContainText("Open");
        const add = button(page, "Add note");
        await add.click();
        const dialog = page.getByRole("dialog", { name: "Add note" });
        await dialog.getByRole("textbox").fill("   ");
        await expect(button(page, "Save note")).toBeDisabled();
        await dialog.getByRole("textbox").fill("Confirm role assignments");
        await button(page, "Save note").click();
        await expect(add).toBeFocused();
        await expect(page.getByRole("region", { name: "Internal notes" })).toContainText(
          "Confirm role assignments",
        );
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }

  test(
    "Ticket properties " + primitive + " 320px saves chips, a date and a switch together",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 7);
      await button(page, "Edit Owners").click();
      await row(page, "Owners").locator('[data-slot="combobox-trigger"]').click();
      await page.getByRole("option", { name: /Nora Chen/ }).click();
      await page.getByPlaceholder("Select members").press("Escape");
      await button(page, "Edit Tags").click();
      await row(page, "Tags").locator('[data-slot="combobox-trigger"]').click();
      await page.getByRole("option", { name: "Support", exact: true }).click();
      await page.getByPlaceholder("Select labels").press("Escape");
      await button(page, "Edit Updates").click();
      await row(page, "Updates").getByRole("switch").click();
      await button(page, "Edit Due Date").click();
      await button(page, "Due Date").click();
      await page.locator('button[data-day="4/27/2026"]').click();
      await button(page, "Save all").click();
      await expect(button(page, "Edit Due Date")).toBeFocused();
      await expect(row(page, "Due Date")).toContainText("Apr 27, 2026");
      await expect(row(page, "Owners")).toContainText("Nora Chen");
      await expect(row(page, "Tags")).toContainText(/support/i);
      await expect(row(page, "Updates")).toContainText("Notifications off");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
