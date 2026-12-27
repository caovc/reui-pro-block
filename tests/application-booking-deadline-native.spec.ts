import { expect, test } from "@playwright/test";
import { button, fitsBooking, openBooking } from "./application-booking-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Due Date Picker " +
        primitive +
        " " +
        width +
        "px applies a deadline, cancels edits and removes it",
      async ({ page }) => {
        await openBooking(page, primitive, width, 10);
        const action = (name: string) => button(page, name);
        await expect(action("Today")).toHaveAttribute("aria-pressed", "true");
        await expect(action("10:00")).toHaveAttribute("aria-pressed", "true");
        await expect(action("12:00")).toBeDisabled();
        await expect(action("12:30")).toBeDisabled();
        await action("Tomorrow").click();
        await expect(page.getByRole("heading", { name: "Wednesday, 1" })).toBeVisible();
        await action("Later this week").click();
        await expect(page.getByRole("heading", { name: "Thursday, 2" })).toBeVisible();
        await action("Next week").click();
        await expect(page.getByRole("combobox", { name: "Month" })).toContainText("July");
        await action("20:00").click();
        await action("Apply").click();
        await expect(page.getByText("Due Jul 6, 2026 at 20:00", { exact: true })).toBeVisible();
        await action("Next month").click();
        await expect(page.getByRole("combobox", { name: "Month" })).toContainText("August");
        await action("Saturday, August 1, 2026").click();
        await action("08:30").click();
        await action("Cancel").click();
        await expect(action("Next week")).toHaveAttribute("aria-pressed", "true");
        await expect(action("20:00")).toHaveAttribute("aria-pressed", "true");
        await action("No date").click();
        await expect(page.getByRole("heading", { name: "Select a date" })).toBeVisible();
        await action("Apply").click();
        await expect(page.getByText("Deadline removed.", { exact: true })).toBeVisible();
        await action("Today").click();
        await action("Cancel").click();
        await expect(action("No date")).toHaveAttribute("aria-pressed", "true");
        await fitsBooking(page);
      },
    );
  }
}
