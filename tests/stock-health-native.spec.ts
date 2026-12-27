import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import {
  checkStockPage,
  stockRoot,
  stockRow,
  sheet,
  closeSheet,
  showStockAction,
  chooseStock,
  stockNumber,
  exportStock,
} from "./stock-helpers";

checkStockPage();

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "solution-inventory-6 " +
        primitive +
        " " +
        width +
        "px date range, supplier, stock flow, adjustment and undo",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 6);
        const root = await stockRoot(page, "Stock Health", 5);

        await expect(root.getByText("$164,100.00", { exact: true })).toBeVisible();
        await expect(
          root.getByRole("img", { name: "Stock health: 14 in stock, 8 low stock, 3 out of stock" }),
        ).toBeVisible();
        const first = stockRow(root, "PC-5678");
        await expect(first.getByRole("cell").nth(3)).toHaveText("+11");
        await first.getByRole("button", { name: "Inbound, 15", exact: true }).focus();
        await expect(page.getByRole("tooltip")).toContainText("Inbound units");
        await page.keyboard.press("Escape");
        const date = root.getByRole("button", { name: /^Updated dates/ });
        await date.click();
        const calendar = page.locator('[data-slot="calendar"]');
        await expect(calendar).toBeVisible();
        expect(await calendar.evaluate((node) => node.getBoundingClientRect().width)).toBeLessThan(
          width,
        );
        for (const day of [29, 31]) {
          await calendar
            .locator('td[data-day="2025-07-' + day + '"]:not([data-outside]) button')
            .click();
        }
        await page.getByRole("button", { name: "Apply dates" }).click();
        await expect(date).toHaveText("Jul 29, 2025 - Jul 31, 2025");
        await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(3);
        await chooseStock(root, "Category", "Premium");
        await chooseStock(root, "Supplier", "Hightide");
        await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
        await expect(root.getByText("$7,000.00", { exact: true })).toBeVisible();
        const trigger = await showStockAction(first, "View product");
        const details = await sheet(page, "Product detail");
        await expect(details.getByText("31 Jul, 2025")).toBeVisible();
        await details.getByRole("button", { name: "Adjust stock" }).click();
        const adjust = await sheet(page, "Adjust stock");
        await stockNumber(adjust, "Units per SKU", 3);
        await adjust.getByRole("button", { name: "Apply adjustment" }).click();
        await expect(adjust).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(first.getByRole("cell").nth(3)).toHaveText("+14");
        await expect(root.getByText("$7,375.00", { exact: true })).toBeVisible();
        await root.getByRole("button", { name: "Undo", exact: true }).click();
        await expect(first.getByRole("cell").nth(3)).toHaveText("+11");
        await date.click();
        await page.getByRole("button", { name: "Clear dates" }).click();
        await expect(date).toHaveText("Updated dates");
      },
    );
    test(
      "solution-inventory-6 " +
        primitive +
        " " +
        width +
        "px stock planner, draft guard, selected export and reversible archive",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 6);
        const root = await stockRoot(page, "Stock Health", 5);

        const row = stockRow(root, "AE-4567");
        await root.getByRole("textbox", { name: "Search products" }).fill("AE-4567");
        await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
        await expect(row).toContainText("Adventure Explorer");
        const planner = root.getByRole("button", { name: "Stock Planner" });
        await planner.click();
        const planning = await sheet(page, "Stock Planner");
        await expect(
          planning.getByLabel("Units for AE-4567 at Main Warehouse", { exact: true }),
        ).toHaveValue("35");
        await planning.getByRole("button", { name: "Save draft" }).click();
        await expect(planning).toBeHidden();
        await expect(planner).toBeFocused();
        await expect(
          root.getByText("1 purchase draft saved locally. Nothing was sent."),
        ).toBeVisible();
        const trigger = await showStockAction(row, "Archive");
        const archive = await sheet(page, "Archive product");
        await archive.getByRole("button", { name: "Archive", exact: true }).click();
        await expect(archive.getByRole("alert")).toContainText(
          "This product is in a purchase draft",
        );
        await closeSheet(archive, trigger);
        const undo = root.getByRole("button", { name: "Undo", exact: true });
        await undo.click();
        await row.getByRole("checkbox").click();
        const selected = root.getByRole("group", { name: "Selected stock" });
        const lines = await exportStock(
          selected.getByRole("button", { name: "Export" }),
          "stock-health.csv",
        );
        expect(lines).toHaveLength(2);
        expect(lines[1]).toContain('"AE-4567","Adventure Explorer","29","7","12","-5","135.00"');
        await selected.getByRole("button", { name: "Clear" }).click();
        await showStockAction(row, "Archive");
        await archive.getByRole("button", { name: "Archive", exact: true }).click();
        await expect(archive).toBeHidden();
        await expect(root.getByText("AE-4567 archived locally.")).toBeVisible();
        await expect(root.getByText("$0.00", { exact: true })).toBeVisible();
        await expect(root.getByText("No records match your filters.")).toBeVisible();
        await undo.click();
        await expect(row).toBeVisible();
        await expect(root.getByText("$3,915.00", { exact: true })).toBeVisible();
      },
    );
  }
}
