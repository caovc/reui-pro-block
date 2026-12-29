import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { checkStockPage, chooseStock } from "./stock-helpers";
checkStockPage();
for (const primitive of ["base", "radix"] as const)
  for (const width of [320, 390, 1440]) {
    test("solution-crm-4 " + primitive + " " + width + "px", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 4);
      const sheet = page.getByRole("dialog", { name: /Brightwave Media.*Pro Annual/ });
      const open = page.getByRole("button", { name: "Open Deal", exact: true });
      const chance = sheet.getByRole("progressbar", { name: "Win probability" });
      await expect(chance).toHaveAttribute("aria-valuenow", "75");
      await chooseStock(sheet, "Change deal stage", "Discovery");
      await expect(chance).toHaveAttribute("aria-valuenow", "35");
      await expect(sheet.getByText(/Unsaved stage change/)).toBeVisible();
      await sheet.getByRole("button", { name: "Save", exact: true }).press("Enter");
      await expect(sheet.getByText(/Unsaved stage change/)).toHaveCount(0);
      await expect(sheet.getByText(/16.8K weighted/)).toBeAttached();
      await sheet.getByRole("button", { name: "Add note", exact: true }).click();
      const note = page.getByRole("dialog", { name: "Add note", exact: true });
      await note.getByRole("textbox", { name: "Note" }).fill("Review local proposal");
      await note.getByRole("button", { name: "Save note" }).click();
      await expect(sheet.getByText("Review local proposal", { exact: true })).toHaveCount(2);
      await sheet.getByRole("button", { name: "Log activity" }).click();
      const log = page.getByRole("dialog", { name: "Log activity", exact: true });
      await log.getByRole("textbox", { name: "Activity summary" }).fill("Reviewed the local demo");
      await log.getByRole("button", { name: "Save activity" }).click();
      await expect(sheet.getByText("Reviewed the local demo", { exact: true })).toBeVisible();
      await sheet.getByRole("button", { name: "Mark Won" }).click();
      await expect(chance).toHaveAttribute("aria-valuenow", "100");
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await open.press("Enter");
      await expect(chance).toHaveAttribute("aria-valuenow", "100");
      await sheet.getByRole("button", { name: "Mark Lost" }).click();
      await expect(chance).toHaveAttribute("aria-valuenow", "0");
      expect(await sheet.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      await sheet.getByRole("button", { name: "Close deal detail" }).click();
      await expect(open).toBeFocused();
    });
  }
