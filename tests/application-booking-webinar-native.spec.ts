import { expect, test } from "@playwright/test";
import { button, fitsBooking, openBooking } from "./application-booking-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Webinar RSVP " +
        primitive +
        " " +
        width +
        "px keeps local preferences and a single reply across panels",
      async ({ page }) => {
        await openBooking(page, primitive, width, 7);
        const overview = button(page, "Wednesday, 4:00 PM");
        const live = page.getByRole("switch", { name: "Live stream" });
        const recording = page.getByRole("switch", { name: "Recording" });
        await expect(page.getByText("Wednesday, Jul 1, 2026")).toBeVisible();
        await expect(live).not.toBeChecked();
        await expect(recording).toBeChecked();
        await live.click();
        await recording.click();
        await overview.click();
        await expect(overview).toHaveAttribute("aria-expanded", "false");
        await expect(live).not.toBeVisible();
        await overview.press("Enter");
        await expect(live).toBeChecked();
        await expect(recording).not.toBeChecked();
        await expect(page.getByRole("img", { name: / confirmed$/ })).toHaveCount(2);
        await expect(page.getByRole("img", { name: / pending$/ })).toHaveCount(1);
        await button(page, "Presenters").click();
        await expect(page.getByText("Product Lead")).not.toBeVisible();
        for (const reply of ["Yes", "Skip", "Maybe"]) {
          await button(page, reply).click();
          await expect(button(page, reply)).toHaveAttribute("aria-pressed", "true");
          await expect(
            page.getByRole("group", { name: "Joining?" }).getByRole("button", { pressed: true }),
          ).toHaveCount(1);
        }
        await button(page, "Agenda").click();
        await expect(button(page, "Maybe")).not.toBeVisible();
        await button(page, "Agenda").click();
        await expect(button(page, "Maybe")).toHaveAttribute("aria-pressed", "true");
        await fitsBooking(page);
      },
    );
  }
}
