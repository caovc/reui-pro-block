import { expect, test } from "@playwright/test";
import {
  board,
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
      "Clinic chairs " +
        primitive +
        " " +
        width +
        "px filters by practitioner and records appointment changes",
      async ({ page }) => {
        await openAgenda(page, primitive, width, 5);
        const headers = board(page).locator('[data-slot="event-calendar-resource-header"]');
        const chairs = tool(page, "Choose chairs");
        const count = page.locator('[aria-live="polite"]').filter({ hasText: "booked in view" });
        await expect(headers).toHaveCount(5);
        await expect(headers.first()).toContainText("5 patients");
        await expect(count).toContainText("16");
        await chairs.click();
        await button(page, "Select All").click();
        await expect(headers).toHaveCount(9);
        await button(page, "Reset").click();
        await expect(headers).toHaveCount(5);
        await page.keyboard.press("Escape");
        await tool(page, "Filter by status").click();
        await page.getByRole("checkbox", { name: "Completed" }).click();
        await expect(count).toContainText("11");
        await expect(chip(page, /^Lunch,/)).toHaveCount(5);
        await page.getByRole("checkbox", { name: "Completed" }).click();
        await page.keyboard.press("Escape");
        await tool(page, "New Booking").click();
        await fits(page);
        await button(page, "Save").click();
        await expect(page.getByRole("alert")).toHaveText("Choose a patient.");
        const patient = field(page, "Patient");
        await patient.fill("Owen");
        await page.getByRole("option", { name: "Owen Smith" }).click();
        await field(page, "Practitioner").click();
        await page.getByRole("option", { name: "Dr. James Novak" }).click();
        await button(page, "Save").click();
        await expect(page.getByRole("alert")).toContainText("Theatre list");
        await field(page, "Practitioner").click();
        await page.getByRole("option", { name: "Dr. Ada Lee" }).click();
        await button(page, "Save").click();
        const appointment = chip(page, /^Owen Smith,/);
        await expect(appointment).toBeVisible();
        await expect(count).toContainText("17");
        await appointment.click();
        await field(page, "Status").click();
        await page.getByRole("option", { name: "Arrived", exact: true }).click();
        await button(page, "Save").click();
        const log = page.getByRole("tab", { name: "Log History" });
        await log.click();
        await expect(page.getByText("7 actions", { exact: true })).toBeVisible();
        const last = page.getByRole("listitem").first();
        await expect(last).toContainText("Owen Smith");
        await expect(last).toContainText("Marked Arrived");
        await page.getByRole("tab", { name: "Calendar", exact: true }).click();
        await appointment.click();
        await confirmRemoval(page, "Delete appointment");
        await expect(appointment).toHaveCount(0);
        await expect(count).toContainText("16");
        await board(page).getByText("Week", { exact: true }).click();
        await expect(board(page).locator('[data-slot="event-calendar-time-grid"]')).toBeVisible();
        await fits(page);
        await log.click();
        await expect(last).toContainText("Deleted");
      },
    );
  }
}
