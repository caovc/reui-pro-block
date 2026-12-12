import { expect, test, type Page } from "@playwright/test";

async function openBooking(page: Page, primitive: "radix" | "base", width: number, style = "nova") {
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/schedule/schedule-4?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`${primitive} ${width}px Booking Page offers date-specific availability`, async ({
      page,
    }) => {
      await openBooking(page, primitive, width, width === 390 ? "sera" : "nova");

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
      await page.getByRole("button", { name: "Next month" }).click();
      await page.locator('button[data-day="11/6/2026"]').click();
      await nextSlot.click();
      await page.getByRole("button", { name: "Reset", exact: true }).click();
      await expect(day(22)).toHaveAttribute("data-selected-single", "true");
      await expect(day(22)).toBeFocused();
      await expect(host).toContainText("Alex Morgan");
      await expect(nextSlot).toBeDisabled();
      await expect(confirm).toBeDisabled();

      await day(23).click();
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
      await expect(host.getByRole("heading", { name: "Select a date" })).toBeVisible();
      await expect(host).not.toContainText("Mina Patel");
      await expect(nextSlot).toHaveCount(0);
      await expect(confirm).toBeDisabled();
      await day(23).click();
      await expect(nextSlot).toBeEnabled();
      await expect(confirm).toBeDisabled();
    });

    test(`${primitive} ${width}px Booking Page keeps the calendar and single-column times inside the card`, async ({
      page,
    }) => {
      await openBooking(page, primitive, width);
      const frame = page.getByRole("region", { name: "Booking page" });
      const host = frame.getByRole("region", { name: "Appointment details" });
      await expect(host.getByText("Alex Morgan")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const card = (await frame.boundingBox())!;
      expect(card.width).toBeCloseTo(width === 390 ? 310 : 768, 0);
      const panel = (await host.boundingBox())!;
      const avatar = (await host.locator('[data-slot="avatar"]').boundingBox())!;
      expect(Math.abs(avatar.x + avatar.width / 2 - panel.x - panel.width / 2)).toBeLessThan(2);
      const calendar = (await frame.locator("table").boundingBox())!;
      const calendarBody = frame.locator("button[data-day]");
      for (const box of await calendarBody.evaluateAll((buttons) =>
        buttons.map((button) => {
          const bounds = button.getBoundingClientRect();
          return { left: bounds.left, right: bounds.right };
        }),
      )) {
        expect(box.left).toBeGreaterThanOrEqual(card.x);
        expect(box.right).toBeLessThanOrEqual(card.x + card.width);
      }
      const first = (await frame
        .getByRole("button", { name: "09:00", exact: true })
        .boundingBox())!;
      const second = (await frame
        .getByRole("button", { name: "09:30", exact: true })
        .boundingBox())!;
      expect(second.x).toBeCloseTo(first.x, 0);
      expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
      if (width === 390) {
        expect(calendar.y).toBeGreaterThanOrEqual(panel.y + panel.height);
        expect(first.y).toBeGreaterThan(calendar.y + calendar.height);
      } else {
        expect(calendar.x).toBeGreaterThanOrEqual(panel.x + panel.width);
        expect(first.x).toBeGreaterThan(calendar.x + calendar.width);
      }
    });
  }
  for (const [timezoneId, expected] of [
    ["Asia/Shanghai", "Asia/Shanghai (GMT+8)"],
    ["America/New_York", "America/New York (EDT)"],
  ] as const) {
    test.describe(`${primitive} ${timezoneId}`, () => {
      test.use({ timezoneId });
      test("Booking Page displays the browser timezone for the chosen appointment", async ({
        page,
      }) => {
        await openBooking(page, primitive, 390);
        const frame = page.getByRole("region", { name: "Booking page" });
        const host = frame.getByRole("region", { name: "Appointment details" });
        await expect(host).toContainText(expected);
        await frame.locator('button[data-day="10/23/2026"]').click();
        const times = frame.getByRole("region", { name: "Appointment times" });
        await expect(times.locator("button:enabled")).toHaveText([
          "10:00",
          "10:30",
          "13:30",
          "14:30",
          "16:00",
        ]);
        await times.getByRole("button", { name: "10:30" }).click();
        const status = frame.locator("footer").getByRole("status");
        await expect(status).toContainText("10:30");
        await expect(status).toContainText(expected);
        await frame.getByRole("button", { name: "Confirm booking" }).click();
        await expect(status).toContainText(expected);
        await expect(status).toContainText("Booked with Mina Patel");
      });
    });
  }
}
