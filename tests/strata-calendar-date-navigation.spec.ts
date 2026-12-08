import { expect, test } from "@playwright/test";
import { ensureSidebar, healthy, openPublic } from "./strata-account-popup-helpers";

for (const primitive of ["radix", "base"] as const) {
  test(`Strata ${primitive}: a future calendar date opens in its own month and year`, async ({
    page,
    baseURL,
  }) => {
    const { faults } = await openPublic(page, baseURL, primitive, 1440);
    await page.getByRole("link", { name: "Calendar", exact: true }).click();
    await page.getByRole("button", { name: "Select view", exact: true }).click();
    await page.getByRole("menuitem", { name: /^Month\b/ }).click();
    const title = page.locator('[data-slot="event-calendar-title"]');
    const next = page.getByRole("button", { name: "Next", exact: true });
    for (const month of ["November 2026", "December 2026", "January 2027"]) {
      await next.click();
      await expect(title).toHaveText(month);
    }

    await page.getByRole("button", { name: "New event", exact: true }).click();
    const form = page.getByRole("dialog", { name: "New Event", exact: true });
    const starts = form.getByRole("button", { name: "Starts", exact: true });
    await expect(starts).toHaveText("January 19th, 2027");
    await starts.click();
    const picker = page.locator('.strata-calendar-date-popover [data-slot="calendar"]');
    const month = picker.getByRole("grid", { name: "January 2027", exact: true });
    await expect(month).toBeVisible();
    await expect(month.getByRole("columnheader", { includeHidden: true }).first()).toHaveText("Mo");
    await month.getByRole("button", { name: "Wednesday, January 20th, 2027", exact: true }).click();
    await expect(picker).toBeHidden();
    await expect(starts).toHaveText("January 20th, 2027");
    const ends = form.getByRole("button", { name: "Ends", exact: true });
    await ends.click();
    await month.getByRole("button", { name: "Wednesday, January 20th, 2027", exact: true }).click();
    await expect(ends).toHaveText("January 20th, 2027");
    await form.getByRole("textbox", { name: "Title", exact: true }).fill("New year handoff");
    await form.getByRole("button", { name: "Create event", exact: true }).click();
    await expect(form).toBeHidden();
    await expect(page.getByText("New year handoff", { exact: true })).toBeVisible();
    await healthy(page, faults);
  });

  test(`Strata ${primitive}: the native year selector permits next year with a Sunday week`, async ({
    page,
    baseURL,
  }) => {
    const { faults } = await openPublic(page, baseURL, primitive, 390);
    await ensureSidebar(page, 390);
    await page.getByRole("link", { name: "Settings", exact: true }).click();
    const firstDay = page.getByRole("combobox", { name: "First day of week", exact: true });
    await firstDay.press("Enter");
    await page.getByRole("option", { name: "Sunday", exact: true }).click();
    await expect(firstDay).toHaveText("Sunday");

    await ensureSidebar(page, 390);
    await page.getByRole("link", { name: "Calendar", exact: true }).click();
    await page.getByRole("button", { name: "New event", exact: true }).click();
    const form = page.getByRole("dialog", { name: "New Event", exact: true });
    const starts = form.getByRole("button", { name: "Starts", exact: true });
    await starts.click();
    const picker = page.locator('.strata-calendar-date-popover [data-slot="calendar"]');
    const year = picker.getByRole("combobox", { name: "Year", exact: true });
    await expect(year).toHaveText("2026");
    await year.press("Enter");
    await expect(page.getByRole("option", { name: "2026", exact: true })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("option", { name: "2027", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(year).toHaveText("2027");
    await expect(year).toBeFocused();

    const month = picker.getByRole("grid", { name: "October 2027", exact: true });
    await expect(month.getByRole("columnheader", { includeHidden: true }).first()).toHaveText("Su");
    await month
      .getByRole("button", { name: "Tuesday, October 19th, 2027", exact: true })
      .press("Home");
    await expect(
      month.getByRole("button", { name: "Sunday, October 17th, 2027", exact: true }),
    ).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(picker).toBeHidden();
    await expect(starts).toHaveText("October 17th, 2027");
    await healthy(page, faults);
  });
}
