import { expect, test } from "@playwright/test";
import { button, fits, openAgenda, tool } from "./agenda-native-helpers";

const filters = [
  "Calendars",
  "Calendars",
  "Streams",
  "Departments",
  "Choose chairs",
  "Ownership filter",
];
const triggers = ["Add event", "New event", "New booking", "New shift", "New Booking", "New event"];
test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320]) {
    for (const id of [1, 2, 3, 4, 5, 6] as const) {
      test(
        "Compact agenda " +
          id +
          " " +
          primitive +
          " " +
          width +
          "px restores focus after filters and entry sheets",
        async ({ page }) => {
          await openAgenda(page, primitive, width, id);
          await expect(page.locator("html")).toHaveClass(/dark/);
          const filter = tool(page, filters[id - 1]);
          await filter.press("Enter");
          await expect(page.getByRole("checkbox").first()).toBeVisible();
          await fits(page);
          await page.keyboard.press("Escape");
          await expect(filter).toBeFocused();
          // In the month grid each day also has an Add event control.
          // Deal Calendar places the primary action in its page header.
          const trigger = (id === 6 ? button : tool)(page, triggers[id - 1]);
          await expect(trigger).toHaveCount(1);
          await trigger.press("Enter");
          const editor = page.getByRole("dialog");
          await expect(editor).toBeVisible();
          await expect(
            editor.getByRole("button", { name: "Cancel", exact: true }),
          ).toBeInViewport();
          await fits(page);
          await page.keyboard.press("Escape");
          await expect(editor).toHaveCount(0);
          await expect(trigger).toBeFocused();
        },
      );
    }
  }
}
