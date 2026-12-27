import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Profile settings " +
        primitive +
        " " +
        width +
        "px retains a saved time slot and chips across cancel",
      async ({ page }) => {
        await openEditor(page, primitive, width, 1);
        const form = page.getByRole("form", { name: "Profile settings" });
        const save = form.getByRole("button", { name: "Save changes" });
        const cancel = form.getByRole("button", { name: "Cancel" });
        const name = form.getByLabel("Full Name");
        await expect(page.getByText("84% complete")).toBeVisible();
        await name.fill("  ");
        await save.click();
        await expect(name).toBeFocused();
        await expect(form.getByText("Enter a full name.")).toBeVisible();
        await name.fill("Mira Stone");
        await form.getByText("Sep 18, 1991", { exact: true }).click();
        await page.locator('button[data-day="9/19/1991"]').click();
        await expect(form.getByText("Sep 19, 1991", { exact: true })).toBeVisible();
        const slot = form.getByText("April 24th, 2026 - 10:30", { exact: true });
        await slot.click();
        const calendar = page.getByRole("dialog", { name: "Availability calendar" });
        await expect(calendar.getByRole("button", { name: "09:00", exact: true })).toBeDisabled();
        await calendar.locator('button[data-day="4/27/2026"]').click();
        await expect(calendar.getByText("Monday, 27", { exact: true })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(slot).toBeVisible();
        await slot.click();
        await calendar.locator('button[data-day="4/27/2026"]').click();
        await calendar.getByRole("button", { name: "11:30", exact: true }).click();
        await expect(form.getByText("April 27th, 2026 - 11:30", { exact: true })).toBeVisible();
        const input = form.getByRole("combobox", { name: "Specialties" });
        await input.fill("Proto");
        await page.getByRole("option", { name: "Prototyping" }).click();
        await page.keyboard.press("Escape");
        await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(3);
        const hire = form.getByRole("switch", { name: "Available to hire" });
        await hire.click();
        await save.click();
        await expect(form.getByRole("status")).toContainText("Profile saved");
        const remove = form.getByRole("button", { name: "Remove Prototyping", exact: true });
        await remove.click();
        await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(2);
        await name.fill("Uncommitted name");
        await hire.click();
        await form.getByRole("combobox", { name: "Visibility" }).click();
        await page.getByRole("option", { name: "Private" }).click();
        await cancel.click();
        await expect(name).toHaveValue("Mira Stone");
        await expect(hire).not.toBeChecked();
        await expect(form.getByRole("combobox", { name: "Visibility" })).toContainText("Team only");
        await expect(form.locator('[data-slot="combobox-chip"]')).toHaveCount(3);
        await expect(remove).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }

  test(
    "Profile settings " + primitive + " 320px rolls back an avatar removal",
    async ({ page }) => {
      await openEditor(page, primitive, 320, 1);
      const file = page.locator('input[aria-label="Upload profile photo"]');
      await file.setInputFiles({
        name: "photo.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("No image"),
      });
      await expect(page.getByRole("alert")).toContainText("photo.txt");
      await file.setInputFiles({
        name: "avatar.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
          "base64",
        ),
      });
      await expect(page.getByText("100% complete")).toBeVisible();
      const avatar = page.getByRole("img", { name: "Avatar" });
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(avatar).toHaveJSProperty("naturalWidth", 1);
      await page.getByRole("button", { name: "Remove", exact: true }).click();
      await expect(avatar).toHaveCount(0);
      await page.getByRole("button", { name: "Cancel" }).click();
      await expect(avatar).toHaveJSProperty("naturalWidth", 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
