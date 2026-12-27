import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Personal profile " +
        primitive +
        " " +
        width +
        "px edits a shared identity and restores the last saved timezone",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 3);
        const form = page.getByRole("form", { name: "Personal details" });
        const first = form.getByLabel("First Name", { exact: true });
        await page.getByRole("button", { name: "Review Details" }).click();
        await expect(first).toBeFocused();
        const email = form.getByLabel("Primary Email Address", { exact: true });
        await expect(email).toHaveJSProperty("readOnly", true);
        await form.getByRole("button", { name: "Edit", exact: true }).press("Enter");
        await expect(email).toBeFocused();
        await email.fill("broken");
        const save = form.getByRole("button", { name: "Save Changes" });
        await save.click();
        await expect(email).toBeFocused();
        await expect(form.getByText("Enter a valid email address.")).toBeVisible();
        await email.fill("Mira@Studio.example");
        await expect(form.getByText("Unverified", { exact: true })).toBeVisible();
        const zone = form.getByPlaceholder("Select a timezone");
        await zone.fill("Shanghai");
        await page.getByRole("option", { name: "(GMT+8) Shanghai", exact: true }).click();
        await form.getByLabel("Start Week On", { exact: true }).click();
        await page.getByRole("option", { name: "Sunday", exact: true }).click();
        await save.click();
        await expect(form.getByText("Profile saved in this preview.")).toBeVisible();
        await expect(email).toHaveValue("mira@studio.example");
        await expect(email).toHaveJSProperty("readOnly", true);
        await first.fill("Temporary");
        await zone.fill("London");
        await page.getByRole("option", { name: "(GMT+0) London", exact: true }).click();
        await form.getByRole("button", { name: "Reset" }).click();
        await expect(first).toHaveValue("Mira");
        await expect(zone).toHaveValue("(GMT+8) Shanghai");
        await expect(form.getByLabel("Start Week On", { exact: true })).toContainText("Sunday");
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }

  test(
    "Personal profile " + primitive + " 320px checks image formats and local preview reset",
    async ({ page }) => {
      await openPreference(page, primitive, 320, "profile", 3);
      await page.getByRole("button", { name: "Dismiss" }).click();
      await expect(page.getByText("Profile updates are shared")).toHaveCount(0);
      const file = page.locator('input[aria-label="Upload profile image"]');
      await file.setInputFiles({
        name: "invalid.webp",
        mimeType: "image/webp",
        buffer: Buffer.from("unsupported"),
      });
      await expect(page.getByRole("alert")).toContainText("invalid.webp");
      await file.setInputFiles({
        name: "ok.gif",
        mimeType: "image/gif",
        buffer: Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64"),
      });
      const avatar = page.getByRole("img", { name: "Avatar", exact: true });
      await expect(avatar).toHaveJSProperty("naturalWidth", 1);
      await page.getByRole("button", { name: "Save Changes" }).click();
      await page.getByRole("button", { name: "Remove current image", exact: true }).click();
      await expect(avatar).toHaveCount(0);
      await page.getByRole("button", { name: "Reset" }).click();
      await expect(avatar).toHaveJSProperty("naturalWidth", 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
