import { expect, test } from "@playwright/test";
import { button, fitsBooking, openBooking } from "./application-booking-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Team Attendance " +
        primitive +
        " " +
        width +
        "px filters people while keeping the full-team totals",
      async ({ page }) => {
        await openBooking(page, primitive, width, 5);
        const filter = page.getByRole("button", { name: /^Filter/ });
        const more = page.getByRole("button", { name: /^4 more:/ });
        const heading = page.getByRole("heading", { name: /Birch Studio/ });
        const month = page.getByRole("combobox", { name: "Month", exact: true });
        const totals = page.getByRole("group", { name: "Team totals" });
        await expect(heading).toContainText("Today");
        await expect(month).toContainText("June");
        await expect(filter).toContainText("3");
        await more.click();
        const team = page.locator('[data-slot="popover-content"]');
        await expect(team.getByRole("heading", { name: "Team" })).toBeVisible();
        await expect(team.locator('[data-slot="avatar"]')).toHaveCount(8);
        await page.keyboard.press("Escape");
        await expect(more).toBeFocused();
        for (const [index, name] of ["Present", "Absent", "Delayed"].entries()) {
          await filter.click();
          const option = page.getByRole("menuitemcheckbox", { name, exact: true });
          await expect(option).toBeChecked();
          await option.click();
          await expect(filter).toContainText(String(2 - index));
          await expect(totals).toContainText("6/8");
          await expect(totals.getByText("1/8", { exact: true })).toHaveCount(2);
        }
        await expect(page.getByText("No statuses selected.")).toBeVisible();
        await button(page, "All").click();
        await expect(more).toBeVisible();
        await month.click();
        await page.getByRole("option", { name: "July", exact: true }).click();
        await button(page, "Wednesday, July 1, 2026").click();
        await expect(heading).toContainText("Jul 1");
        await expect(totals.getByRole("img", { name: / trend$/ })).toHaveCount(3);
        await fitsBooking(page);
      },
    );
  }
}
