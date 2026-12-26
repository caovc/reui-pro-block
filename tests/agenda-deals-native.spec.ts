import { expect, test } from "@playwright/test";
import {
  button,
  chip,
  confirmRemoval,
  field,
  fits,
  openAgenda,
  switchView,
  tool,
} from "./agenda-native-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Deal calendar " +
        primitive +
        " " +
        width +
        "px preserves underwriting evidence and filters independently",
      async ({ page }) => {
        await openAgenda(page, primitive, width, 6);
        await expect(button(page, "Select view")).toContainText(width === 390 ? "Day" : "Week");
        const closing = chip(page, /^Shoreline Logistics/);
        await expect(closing).toContainText("7/8");
        await expect(closing.locator('[data-slot="progress"]')).toHaveAttribute(
          "aria-valuenow",
          "7",
        );
        await closing.hover();
        const preview = page
          .locator('[data-slot="tooltip-content"] [data-slot="deal-details"]')
          .first();
        await expect(preview).toContainText("3.1 Credit Agreement");
        await expect(preview).toContainText("7 Pass");
        await expect(preview).toContainText("1 Pending");
        await fits(page);
        await closing.press("Enter");
        const details = page.getByRole("region", { name: "Deal details" });
        await expect(details).toContainText("Funding conditions");
        await field(page, "Stage").fill("6 - Servicing");
        await button(page, "Save changes").click();
        await closing.click();
        await expect(details).toContainText("6 - Servicing");
        await expect(details).toContainText("7 Pass");
        await button(page, "Cancel").click();

        await tool(page, "Category filter").click();
        await page.getByRole("checkbox", { name: "Deal Closing" }).click();
        await page.keyboard.press("Escape");
        await expect(closing).toHaveCount(0);
        await tool(page, "Ownership filter").click();
        await page.getByRole("checkbox", { name: "Noah Bennett" }).click();
        await page.keyboard.press("Escape");
        await expect(chip(page, /^Funding Conditions Review,/)).toHaveCount(0);
        await expect(chip(page, /^Weekly Credit Standup,/)).toBeVisible();

        await button(page, "New event").click();
        await fits(page);
        await button(page, "Create event").click();
        await expect(page.getByRole("alert")).toContainText("Enter a title");
        await field(page, "Title").fill("Local notice");
        await field(page, "Category").click();
        await page.getByRole("option", { name: "Deal Closing", exact: true }).click();
        await field(page, "Owner").click();
        await page.getByRole("option", { name: "Noah Bennett" }).click();
        await field(page, "Reference").fill("DEMO-203");
        await field(page, "Due").fill("2026-01-20");
        await button(page, "Create event").click();
        const notice = chip(page, /^Local notice,/);
        await expect(notice).toContainText("DEMO-203");
        await expect(closing).toBeVisible();
        await expect(tool(page, "Ownership filter")).toContainText("6");
        await switchView(page, /^Agenda/);
        await notice.click();
        await expect(field(page, "Due")).toHaveValue("2026-01-20");
        await expect(details).toContainText("Noah Bennett");
        await expect(details).not.toContainText("Pass");
        await confirmRemoval(page, "Delete event");
        await expect(notice).toHaveCount(0);
        await switchView(page, /^Month/);
        await fits(page);
      },
    );
  }
}
