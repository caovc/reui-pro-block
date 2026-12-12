import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`${primitive} ${width}px Booking Page offers date-specific availability`, async ({
      page,
    }) => {
      const style = width === 390 ? "sera" : "nova";
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(
        `${primitive === "base" ? "./base/" : "./"}#/preview/application/schedule/schedule-4?${preset}`,
      );
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);

      await expect(page.locator('button[data-day="10/21/2026"]')).toBeDisabled();
      const day = (number: number) => page.locator(`button[data-day="10/${number}/2026"]`);
      const confirm = page.getByRole("button", { name: "Confirm booking", exact: true });
      const firstSlot = page.getByRole("button", { name: "09:00", exact: true });
      const nextSlot = page.getByRole("button", { name: "10:30", exact: true });
      const host = page.getByRole("region", { name: "Appointment details" });
      await expect(day(22)).toHaveAccessibleName(/appointments available/i);
      await expect(day(22)).toHaveAttribute("data-selected-single", "true");
      await expect(host).toContainText("Alex Morgan");
      await expect(host).toContainText("Google Meet");
      await expect(host).toContainText("30 minutes");
      await expect(nextSlot).toBeDisabled();
      await expect(confirm).toBeDisabled();
      await firstSlot.click();
      await expect(firstSlot).toHaveAttribute("aria-pressed", "true");
      await expect(confirm).toBeEnabled();

      await day(22).press("ArrowRight");
      await expect(day(23)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(day(23)).toBeFocused();
      await expect(day(23)).toHaveAttribute("data-selected-single", "true");
      await expect(host).toContainText("Mina Patel");
      await expect(host).toContainText("Zoom");
      await expect(host).toContainText("45 minutes");
      await expect(firstSlot).toBeDisabled();
      await expect(firstSlot).toHaveAttribute("aria-pressed", "false");
      await expect(confirm).toBeDisabled();
      await nextSlot.click();
      await page.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(nextSlot).toBeFocused();
      await expect(confirm).toBeDisabled();

      await nextSlot.click();
      await confirm.click();
      const confirmation = page
        .getByRole("region", { name: "Booking page" })
        .locator("footer")
        .getByRole("status");
      await expect(confirmation).toContainText("Mina Patel");
      await expect(confirmation).toContainText("Friday, October 23");
      await expect(confirmation).toContainText("10:30");
      await expect(page.getByRole("button", { name: "Booked", exact: true })).toBeDisabled();

      await day(24).click();
      await expect(day(24)).toHaveAccessibleName(/no appointments/i);
      await expect(page.getByText("No slots available", { exact: true })).toBeVisible();
      await expect(host).not.toContainText("Mina Patel");
      await expect(nextSlot).toHaveCount(0);
      await expect(confirm).toBeDisabled();
      await day(23).click();
      await expect(nextSlot).toBeEnabled();
      await expect(confirm).toBeDisabled();
    });
  }
}
