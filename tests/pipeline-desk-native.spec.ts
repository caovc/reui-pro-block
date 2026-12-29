import { expect, test, type Locator } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { checkStockPage, chooseStock, stockNumber } from "./stock-helpers";
checkStockPage();
const action = (el: Locator, name: string) => el.getByRole("button", { name, exact: true });
for (const primitive of ["base", "radix"] as const)
  for (const width of [320, 390, 1440]) {
    test("solution-crm-9 " + primitive + " " + width + "px", async ({ page }) => {
      await openSolution(page, primitive, width, "crm", 9);
      const root = page.getByRole("main", { name: "Deal desk" });
      const queue = root.getByRole("complementary", { name: "Deal queue" });
      const activity = root.getByRole("complementary", { name: "Deal activity" });
      const detail = root.getByRole("region", { name: "Deal detail" });
      const rows = queue.getByRole("listitem");
      const mobile = width < 1280;
      await expect(rows).toHaveCount(9);
      await page.keyboard.press("Control+k");
      const search = queue.getByRole("searchbox", { name: "Search deal records" });
      await expect(search).toBeFocused();
      await search.fill("Raman");
      await expect(rows).toHaveCount(1);
      await search.press("Escape");
      await expect(rows).toHaveCount(9);
      await chooseStock(queue, "Filter by stage", "Negotiation");
      await expect(rows).toHaveCount(2);
      await rows.first().getByRole("button").press("Enter");
      await expect(detail.getByRole("heading", { name: "Brightwave Media" })).toBeVisible();
      await expect(detail.getByText(/35,775 weighted/)).toBeVisible();
      await action(detail, "Add Note").click();
      const note = activity.getByRole("textbox", { name: "Note message" });
      await expect(note).toBeFocused();
      await note.fill("Local contact review");
      await note.press("Control+Enter");
      await chooseStock(activity, "Filter activity", "Notes");
      await expect(activity.getByText("Local contact review")).toBeVisible();
      await activity.getByRole("tab", { name: "Owner Pipeline" }).click();
      await expect(activity.getByText("$129,399", { exact: true })).toBeVisible();
      await expect(
        activity.getByRole("progressbar", { name: "Orbit Software win probability" }),
      ).toHaveAttribute("aria-valuenow", "35");
      if (mobile) {
        await action(activity, "Back to deals").click();
        await rows.first().getByRole("button").click();
      }
      await action(detail, "Edit Pro Plan").click();
      const dialog = page.getByRole("dialog", { name: "Edit line item" });
      await stockNumber(dialog, "Quantity", 46);
      await expect(dialog.getByText("Line total $40,480")).toBeVisible();
      await action(dialog, "Save changes").click();
      await expect(detail.getByText(/36,435 weighted/)).toBeVisible();
      await action(detail, "Move to Discovery").press("Enter");
      await expect(detail.getByText(/35% win probability/)).toBeVisible();
      await action(detail, "Close the deal").click();
      await page.getByRole("menuitem", { name: "Mark Won" }).click();
      await expect(detail.getByText(/100% win probability/)).toBeVisible();
      await action(detail, "More deal actions").click();
      await page.getByRole("menuitem", { name: "Duplicate Deal" }).click();
      await expect(detail.getByText(/\(copy\)/)).toBeVisible();
      await action(detail, "More deal actions").click();
      await page.getByRole("menuitem", { name: "Delete Deal" }).click();
      await action(page.getByRole("alertdialog"), "Delete Deal").click();
      await expect(rows).toHaveCount(9);
      await action(queue, "New deal").click();
      const add = page.getByRole("dialog", { name: "New Deal" });
      await action(add, "Create Deal").click();
      await expect(add.getByText("Enter a deal name.")).toBeVisible();
      await add.getByLabel("Deal Name", { exact: true }).fill("Local expansion");
      await add.getByLabel("Amount", { exact: true }).fill("17,900.50");
      await action(add, "Create Deal").click();
      await expect(detail.getByText("Local expansion", { exact: true }).first()).toBeVisible();
      await expect(detail.getByText("$17,900.50", { exact: true }).first()).toBeVisible();
      expect(await detail.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    });
  }
