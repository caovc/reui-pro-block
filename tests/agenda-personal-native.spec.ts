import { expect, test } from "@playwright/test";
import {
  board,
  button,
  chip,
  confirmRemoval,
  field,
  fits,
  openAgenda,
  switchView,
  title,
  tool,
} from "./agenda-native-helpers";
test.use({ actionTimeout: 5000 });

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Personal calendar " +
        primitive +
        " " +
        width +
        "px edits real dates, validates and removes a local event",
      async ({ page }) => {
        await openAgenda(page, primitive, width, 1);
        await expect(title(page)).toHaveText("July 2026");
        await expect(board(page).locator('[data-slot="event-calendar-month-view"]')).toBeVisible();
        const add = tool(page, "Add event");
        await add.click();
        const event = field(page, "Event title");
        const save = button(page, "Create event");
        await expect(page.getByRole("dialog", { name: "New event" })).toBeVisible();
        await fits(page);
        await expect(field(page, "Start date")).toHaveValue("2026-07-08");
        await save.click();
        await expect(event).toBeFocused();
        await event.fill("Summer demo");
        await field(page, "Start date").fill("2026-07-22");
        await expect(field(page, "End date")).toHaveValue("2026-07-22");
        await field(page, "End date").fill("2026-07-20");
        await save.click();
        await expect(page.getByRole("alert")).toContainText("end after the start");
        await field(page, "End date").fill("2026-07-22");
        await save.click();
        await expect(chip(page, /^Summer demo,/)).toBeVisible();
        await button(page, "Next").click();
        await expect(title(page)).toHaveText("August 2026");
        await expect(chip(page, /^Summer demo,/)).toHaveCount(0);
        await button(page, "Previous").click();
        await chip(page, /^Summer demo,/).click();
        await event.fill("Summer workshop");
        await page.getByRole("switch", { name: "All day" }).click();
        await button(page, "Save changes").click();
        const workshop = chip(page, /^Summer workshop, All day/);
        await expect(workshop).toBeVisible();
        await workshop.click();
        await confirmRemoval(page, "Delete event");
        await expect(workshop).toHaveCount(0);
        await switchView(page, /^Week/);
        await expect(board(page).locator('[data-slot="event-calendar-time-grid"]')).toBeVisible();
        await fits(page);
      },
    );

    test(
      "Mini month " +
        primitive +
        " " +
        width +
        "px filters upcoming occurrences and manages calendar lists",
      async ({ page }) => {
        await openAgenda(page, primitive, width, 2);
        const rail = page.getByRole("complementary", { name: "Calendar sidebar" });
        const mobile = width === 390;
        const menu = tool(page, "Calendars");
        if (mobile) {
          await expect(rail).toBeHidden();
          await menu.click();
        } else {
          await expect(rail.getByText("Up Next", { exact: true })).toBeVisible();
          await expect(rail.getByText("Lunch with Jules", { exact: true })).toBeVisible();
          await expect(menu).toBeHidden();
        }
        const personal = page.getByRole("checkbox", { name: "Personal", exact: true });
        const lunch = chip(page, /^Lunch with Jules,/);
        await expect(lunch).toBeVisible();
        await personal.click();
        await expect(lunch).toHaveCount(0);
        if (!mobile)
          await expect(rail.getByText("Lunch with Jules", { exact: true })).toHaveCount(0);
        await personal.click();
        await expect(lunch).toBeVisible();
        await button(page, "New calendar").click();
        const name = field(page, "Calendar name");
        await name.fill("work");
        await button(page, "Create calendar").click();
        await expect(name).toHaveAttribute("aria-invalid", "true");
        await name.fill("Launch team");
        await button(page, "Create calendar").click();
        if (mobile) await menu.click();
        await expect(page.getByRole("checkbox", { name: "Launch team" })).toBeChecked();
        await button(page, "Edit Launch team").focus();
        await button(page, "Edit Launch team").press("Enter");
        await confirmRemoval(page, "Delete calendar");
        if (mobile) await menu.click();
        await expect(page.getByRole("checkbox", { name: "Launch team" })).toHaveCount(0);
        if (mobile) await page.keyboard.press("Escape");
        else {
          await rail.getByRole("button", { name: /July 16th, 2026/ }).click();
          await expect(title(page)).toContainText("July 13");
        }
        await tool(page, "New event").click();
        await expect(field(page, "Start date")).toHaveValue("2026-07-08");
        await page.keyboard.press("Escape");
        await expect(tool(page, "New event")).toBeFocused();
        await fits(page);
      },
    );

    test(
      "Front desk " + primitive + " " + width + "px keeps room metadata and live service counts",
      async ({ page }) => {
        await openAgenda(page, primitive, width, 3);
        const rail = page.getByRole("complementary", { name: "Front desk" });
        await expect(button(page, "Select view")).toHaveCount(0);
        if (width === 1440) await expect(rail).toContainText("2 in · 2 out · 3 jobs");
        await button(page, "Streams").click();
        const arrivals = page.getByRole("checkbox", { name: "Arrivals" });
        await arrivals.click();
        if (width === 1440) await expect(rail).toContainText("0 in · 2 out · 3 jobs");
        await arrivals.click();
        await page.keyboard.press("Escape");
        await tool(page, "New booking").click();
        await field(page, "Booking title").fill("Guest arrival");
        await field(page, "Room").fill("Suite 101");
        await fits(page);
        await button(page, "Create booking").click();
        const arrival = chip(page, /^Guest arrival,/);
        await expect(arrival).toBeVisible();
        if (width === 1440) await expect(rail).toContainText("3 in · 2 out · 3 jobs");
        await arrival.click();
        await expect(field(page, "Room")).toHaveValue("Suite 101");
        await confirmRemoval(page, "Delete booking");
        await expect(arrival).toHaveCount(0);
        if (width === 1440) await expect(rail).toContainText("2 in · 2 out · 3 jobs");
      },
    );
  }
}
