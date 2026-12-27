import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`General settings import valid origins atomically and restore the sample ${primitive} ${width}px`, async ({
      page,
    }) => {
      await openPreference(page, primitive, width, "settings", 3);

      const button = (name: string) => page.getByRole("button", { name, exact: true });
      const project = page.getByRole("textbox", { name: "Project name", exact: true });
      const open = button("Add origin");
      const dialog = page.getByRole("dialog", { name: "Allowed origins" });
      const upload = async (text: string) => {
        const pick = page.waitForEvent("filechooser");
        await button("Import from file").click();
        await (
          await pick
        ).setFiles({ name: "origins.txt", mimeType: "text/plain", buffer: Buffer.from(text) });
      };
      await project.fill("Shipping team");
      await upload("https://first.example\nhttps://second.example/path");
      await expect(page.getByText(/Invalid origin on line 2/)).toBeVisible();
      await open.click();
      await expect(dialog.getByText("https://first.example", { exact: true })).toHaveCount(0);
      await dialog.getByRole("button", { name: "Done" }).click();
      await expect(open).toBeFocused();
      await upload("https://new.example\nhttps://new.example:443");
      await expect(page.getByText("Allowed origins updated from origins.txt.")).toBeVisible();
      await open.click();
      await expect(dialog.getByText("https://new.example", { exact: true })).toHaveCount(1);
      const origin = dialog.getByRole("textbox", { name: "New origin" });
      await origin.fill("https://NEW.example/");
      await origin.press("Enter");
      await expect(dialog.getByText("This origin is already allowed.")).toBeVisible();
      await origin.fill("https://second.example");
      await origin.press("Enter");
      await expect(dialog.getByText("https://second.example", { exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(open).toBeFocused();
      await page.getByRole("switch", { name: /Compact Mode/ }).press("Space");
      await button("Save changes").click();
      await expect(
        page.getByText("Local preferences saved for Shipping team with 5 allowed origins."),
      ).toHaveCount(1);
      if (width < 640) {
        const success = page.locator("[data-sonner-toast]").filter({ hasText: "Settings saved" });
        await expect(success).toHaveAttribute("data-y-position", "top");
      }
      await button("Reset").click();
      await expect(project).toHaveValue("Delivery Console");
      await expect(page.getByRole("switch", { name: /Compact Mode/ })).not.toBeChecked();
      await open.click();
      await expect(dialog.getByText("https://new.example", { exact: true })).toHaveCount(0);
      await dialog.getByRole("button", { name: "Done" }).click();
      await expect(open).toBeFocused();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
}
