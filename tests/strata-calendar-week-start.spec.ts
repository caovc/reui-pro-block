import { expect, test, type Page } from "@playwright/test";
import { ensureSidebar, healthy, openPublic } from "./strata-account-popup-helpers";

async function checkDatePickers(page: Page, firstDay: string, fields: readonly string[]) {
  await page.getByRole("button", { name: "New event", exact: true }).click();
  const form = page.getByRole("dialog", { name: "New Event", exact: true });
  const calendar = page.locator('.strata-calendar-date-popover [data-slot="calendar"]');
  for (const field of fields) {
    await form.getByRole("button", { name: field, exact: true }).click();
    const weekdays = calendar.getByRole("columnheader", { includeHidden: true });
    await expect(weekdays).toHaveCount(7);
    await expect(weekdays.first()).toBeVisible();
    await expect(weekdays.first()).toHaveAttribute("aria-label", firstDay);
    await expect(weekdays.first()).toHaveText(firstDay.slice(0, 2));
    await page.keyboard.press("Escape");
    await expect(calendar).toBeHidden();
  }
  await form.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(form).toBeHidden();
}

for (const primitive of ["radix", "base"] as const) {
  test(`Strata ${primitive}: event date pickers start on Monday by default`, async ({
    page,
    baseURL,
  }) => {
    const { faults } = await openPublic(page, baseURL, primitive, 390);
    await ensureSidebar(page, 390);
    await page.getByRole("link", { name: "Calendar", exact: true }).click();
    await checkDatePickers(page, "Monday", ["Starts", "Ends", "Due"]);
    await healthy(page, faults);
  });

  test(`Strata ${primitive}: first day of week follows Settings across calendar routes`, async ({
    page,
    baseURL,
  }) => {
    const { faults } = await openPublic(page, baseURL, primitive, 1440);
    const settings = page.getByRole("link", { name: "Settings", exact: true });
    const firstDay = page.getByRole("combobox", { name: "First day of week", exact: true });
    const headers = page.locator('[data-slot="event-calendar-day-header"]');
    const saturdayWeek = ["17 Sat", "18 Sun", "19 Mon", "20 Tue", "21 Wed", "22 Thu", "23 Fri"];

    await settings.click();
    await expect(firstDay).toHaveText("Monday");
    await firstDay.press("Enter");
    await page.getByRole("option", { name: "Saturday", exact: true }).click();
    await expect(firstDay).toHaveText("Saturday");

    await page.getByRole("link", { name: "Calendar", exact: true }).click();
    await expect(headers).toHaveText(saturdayWeek);
    await checkDatePickers(page, "Saturday", ["Starts"]);

    await page.getByRole("link", { name: "On-call · payments", exact: true }).click();
    await expect(headers).toHaveText(saturdayWeek);
    await settings.click();
    await expect(firstDay).toHaveText("Saturday");
    await healthy(page, faults);
  });
}
