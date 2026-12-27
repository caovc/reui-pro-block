import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`Privacy saves reporting and ad choices and discards later changes ${primitive} ${width}px`, async ({
      page,
    }) => {
      await openPreference(page, primitive, width, "settings", 2);
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      const toggle = (name: string) => page.getByRole("switch", { name, exact: true });
      const search = toggle("Show up in search results");
      await expect(search).not.toBeChecked();
      await search.press("Space");
      await button("Enable all").click();
      await expect(button("Enable all")).toHaveAttribute("aria-pressed", "true");
      await expect(toggle("Allow use location")).not.toBeChecked();
      await button("Setup").click();
      const dialog = page.getByRole("dialog", { name: "Ad Personalization Settings" });
      await dialog.getByRole("switch", { name: "Interests" }).press("Space");
      await dialog.getByRole("button", { name: "Apply" }).click();
      await expect(button("Setup")).toBeFocused();
      await button("Save changes").click();
      await expect(page.getByRole("status")).toContainText("saved in this preview");
      await search.press("Space");
      await button("Disable all").click();
      await button("Cancel").click();
      await expect(search).toBeChecked();
      await expect(button("Enable all")).toHaveAttribute("aria-pressed", "true");
      await button("Setup").click();
      const interests = dialog.getByRole("switch", { name: "Interests" });
      await expect(interests).toBeChecked();
      await interests.press("Space");
      await page.keyboard.press("Escape");
      await expect(button("Setup")).toBeFocused();
      await button("Setup").click();
      await expect(interests).toBeChecked();
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).toBeHidden();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
}
