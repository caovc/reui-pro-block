import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`Display defaults persist across both collapsed groups ${primitive} ${width}px`, async ({
      page,
    }) => {
      await openPreference(page, primitive, width, "settings", 9);
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      const select = (name: string) => page.getByRole("combobox", { name, exact: true });
      const toggle = page.getByRole("switch", { name: "Auto-save drafts" });
      await expect(toggle).toBeChecked();
      await toggle.press("Space");
      for (const [name, option] of [
        ["Default view", "Calendar"],
        ["First day of week", "Sunday"],
        ["Color theme", "Dark"],
        ["Sidebar position", "Right"],
      ]) {
        await select(name).click();
        await page.getByRole("option", { name: option, exact: true }).click();
        await expect(select(name)).toContainText(option);
      }
      await button("General").press("Space");
      await expect(toggle).toBeHidden();
      await expect(select("Sidebar position")).toBeVisible();
      await button("Display").click();
      await expect(select("Sidebar position")).toBeHidden();
      await button("General").press("Enter");
      await expect(toggle).not.toBeChecked();
      await expect(select("Default view")).toContainText("Calendar");
      await button("Display").click();
      await expect(select("Color theme")).toContainText("Dark");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
}
