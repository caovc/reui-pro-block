import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Notification Digest " +
        primitive +
        " " +
        width +
        "px briefing and independent email and in-app routes",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 5);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const checkbox = (name: string) => page.getByRole("checkbox", { name, exact: true });
        for (const [label, value] of [
          ["Time", "92"],
          ["Channel", "97"],
          ["Scope", "78"],
        ]) {
          await expect(
            page.getByRole("progressbar", { name: label + " readiness" }),
          ).toHaveAttribute("aria-valuenow", value);
        }
        await action("Time info").hover();
        await expect(page.getByRole("tooltip")).toContainText("weekday");
        const toggle = page.getByRole("switch", { name: "Morning Digest" });
        await expect(toggle).toBeChecked();
        await toggle.press("Space");
        await expect(toggle).not.toBeChecked();
        const table = page.getByRole("table", { name: "Alert Type" });
        await expect(table.getByRole("checkbox")).toHaveCount(12);
        await expect(table.getByRole("checkbox", { checked: true })).toHaveCount(10);
        const mail = checkbox("Shared files · Email");
        const app = checkbox("Shared files · In App");
        await expect(mail).toBeChecked();
        await expect(app).not.toBeChecked();
        await app.click();
        await expect(app).toBeChecked();
        await mail.press("Space");
        await expect(mail).not.toBeChecked();
        await expect(checkbox("Ownership changes · In App")).toBeChecked();
        if (width < 640)
          expect(
            await page
              .locator('[data-slot="scroll-area-viewport"]')
              .first()
              .evaluate((element) => element.scrollLeft),
          ).toBeGreaterThan(0);
        const back = action("Back to Profile");
        await back.click();
        await expect(toggle).toBeHidden();
        await expect(action("Return to notifications")).toBeFocused();
        await action("Return to notifications").press("Enter");
        await expect(back).toBeFocused();
        await expect(mail).not.toBeChecked();
        await page.reload();
        await expect(toggle).not.toBeChecked();
        await expect(app).toBeChecked();
        await expect(mail).not.toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
