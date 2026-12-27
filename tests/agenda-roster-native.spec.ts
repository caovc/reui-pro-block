import { expect, test } from "@playwright/test";
import {
  button,
  chip,
  confirmRemoval,
  field,
  fits,
  openAgenda,
  tool,
} from "./agenda-native-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Shift roster " +
        primitive +
        " " +
        width +
        "px live coverage, assignment guards and publish locks",
      async ({ page }) => {
        await openAgenda(page, primitive, width, 4);
        const mobile = width === 390;
        await expect(button(page, "Select view")).toContainText(mobile ? "Day" : "Week");
        const vacancies = tool(page, mobile ? "2 Open" : "17 Open");
        await vacancies.click();
        await expect(chip(page, /^Dock AM,/)).toHaveCount(mobile ? 0 : 2);
        await vacancies.click();
        const search = field(page, "Search shifts or staff");
        const picking = chip(page, /^Pick AM,/);
        await expect(picking).toHaveCount(mobile ? 1 : 6);
        await search.fill("Robin Tate");
        await expect(chip(page, /^Dock AM,/).first()).toBeVisible();
        // Robin does not work the weekday 6 AM picks. The week view also
        // includes the 7 AM Saturday shift assigned to Robin, Leon and Jonah.
        await expect(chip(page, /^Pick AM, 6:00 AM/)).toHaveCount(0);
        await expect(picking).toHaveCount(mobile ? 0 : 1);
        if (!mobile) {
          await expect(picking).toHaveAccessibleName("Pick AM, 7:00 AM - 3:00 PM");
          await expect(picking.getByTitle("Robin Tate, Leon Chen, Jonah Rose")).toBeVisible();
        }
        await search.clear();
        await tool(page, "Departments").click();
        await page.getByRole("checkbox", { name: "Inbound Dock" }).click();
        await expect(chip(page, /^Dock AM,/)).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(tool(page, "Departments")).toBeFocused();
        await tool(page, "New shift").click();
        await fits(page);
        // Let the sheet take initial focus before opening its nested listbox.
        const title = field(page, "Shift");
        await expect(title).toBeFocused();
        await title.fill("Cover desk");
        const fill = field(page, "Assigned Staff");
        await fill.fill("Robin");
        await expect(fill).toBeFocused();
        await expect(fill).toHaveAttribute("aria-expanded", "true");
        const people = page.getByRole("listbox");
        await expect(people.getByRole("option")).toHaveCount(1);
        await people.getByRole("option", { name: "Robin Tate" }).click();
        await expect(page.locator('[data-slot="combobox-chip"]')).toContainText("Robin Tate");
        await page.keyboard.press("Tab");
        await expect(people).toBeHidden();
        await button(page, "Create Shift").click();
        await expect(page.getByRole("alert")).toContainText("already assigned");
        await page.getByRole("switch", { name: "Standby" }).click();
        await button(page, "Increase headcount").click();
        await expect(page.getByText("1 of 5 filled, 4 still open")).toBeVisible();
        await button(page, "Create Shift").click();
        const shift = chip(page, /^Cover desk,/);
        await shift.click();
        await button(page, "Publish").click();
        await shift.click();
        await expect(field(page, "Shift")).toBeDisabled();
        await expect(button(page, "Delete shift")).toHaveCount(0);
        await button(page, "Unpublish").click();
        await shift.click();
        await expect(field(page, "Shift")).toBeEditable();
        await confirmRemoval(page, "Delete shift");
        await expect(shift).toHaveCount(0);
        await fits(page);
      },
    );
  }
}
