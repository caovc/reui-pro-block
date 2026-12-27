import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`Security settings keep session controls separate from login and plan access ${primitive} ${width}px`, async ({
      page,
    }) => {
      await openPreference(page, primitive, width, "settings", 10);
      const toggle = (name: string) => page.getByRole("switch", { name, exact: true });
      const timeout = page.getByRole("combobox", { name: "Session timeout" });
      await expect(timeout).toContainText("4 hours");
      await timeout.click();
      await page.getByRole("option", { name: "30 minutes" }).click();
      const factor = toggle("Enforce two-factor authentication");
      await factor.press("Space");
      await expect(factor).toBeChecked();
      await toggle("Magic link login").press("Space");
      await expect(page.getByText(/Members have no sign-in/)).toBeHidden();
      await toggle("Password authentication").click();
      await expect(page.getByText(/Members have no sign-in/)).toBeVisible();
      await toggle("Magic link login").press("Space");
      await expect(page.getByText(/Members have no sign-in/)).toBeHidden();
      await expect(timeout).toContainText("30 minutes");
      const plans = page.getByRole("region", { name: "Access Restrictions" });
      await expect(plans.getByText("Business", { exact: true })).toHaveCount(2);
      await expect(plans.getByRole("switch")).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
}
