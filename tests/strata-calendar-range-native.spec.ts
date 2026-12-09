import { expect, test, type Page } from "@playwright/test";
import { ensureSidebar, healthy, openPublic } from "./strata-account-popup-helpers";

async function dragEmptyRange(page: Page) {
  const firstDay = page.locator('[data-slot="event-calendar-day-column"]').first();
  await expect(firstDay).toBeVisible();
  const points = await firstDay.evaluate((column) => {
    const { x, y, width, height } = column.getBoundingClientRect();
    const first = Number(column.getAttribute("data-ec-bounds-start"));
    const last = Number(column.getAttribute("data-ec-bounds-end"));
    return [11 * 60 + 15, 12 * 60 + 15].map((minute) => {
      const point = {
        x: x + width / 2,
        y: y + (height * (minute - first)) / (last - first),
      };
      return { ...point, empty: document.elementFromPoint(point.x, point.y) === column };
    });
  });
  expect(points.map(({ empty }) => empty)).toEqual([true, true]);
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  await page.mouse.move(points[1].x, points[1].y, { steps: 8 });
  await expect(page.locator('[data-slot="event-calendar-slot-draft"]')).toHaveText(
    "11:15 AM - 12:15 PM",
  );
  await page.mouse.up();
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Strata ${primitive} at ${width}px creates an event from the selected calendar range`, async ({
      page,
      baseURL,
    }) => {
      const { faults } = await openPublic(page, baseURL, primitive, width);
      await ensureSidebar(page, width);
      await page.getByRole("link", { name: "Calendar", exact: true }).click();
      if (width === 390)
        await expect(page.locator('.strata-sidebar[data-mobile="true"]')).toHaveCount(0);
      const newEvent = page.getByRole("button", { name: "New event", exact: true });
      const form = page.getByRole("dialog", { name: "New Event", exact: true });
      const event = page.getByRole("button", {
        name: "Range handoff, 11:15 AM - 12:15 PM",
        exact: true,
      });

      await dragEmptyRange(page);
      await expect(form.getByRole("combobox", { name: "From", exact: true })).toHaveText(
        "11:15 AM",
      );
      await expect(form.getByRole("combobox", { name: "To", exact: true })).toHaveText("12:15 PM");
      for (const name of ["Starts", "Ends"]) {
        await expect(form.getByRole("button", { name, exact: true })).toHaveText(
          "October 19th, 2026",
        );
      }
      await form.getByRole("textbox", { name: "Title", exact: true }).fill("Range handoff");
      await form.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(page.locator('[data-slot="sheet-content"]')).toHaveCount(0);
      await expect(newEvent).toBeFocused();
      await expect(event).toHaveCount(0);

      await dragEmptyRange(page);
      await form.getByRole("textbox", { name: "Title", exact: true }).fill("Range handoff");
      await form.getByRole("button", { name: "Create event", exact: true }).click();
      await expect(form).toBeHidden();
      await expect(event).toBeVisible();
      await healthy(page, faults);
    });
  }
}
