import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { button, dialog } from "./members-helpers";
import {
  checkStockPage,
  chooseStock,
  closeSheet,
  exportStock,
  sheet,
  showStockAction,
  stockNumber,
  stockRow,
} from "./stock-helpers";

checkStockPage();
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "solution-inventory-1 " +
        primitive +
        " " +
        width +
        "px warehouse counts, stock status, ledger and purchasing",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 1);
        const root = page.getByRole("main", { name: "Inventory dashboard" });
        const grid = root.getByRole("region", { name: "Stock By SKU" });
        const rows = grid.locator("tbody tr[data-row-id]");
        await expect(rows).toHaveCount(5);
        const photos = rows.locator('[data-slot="icon-tile"] img');
        await expect(photos).toHaveCount(5);
        const images = await photos.evaluateAll(async (images) =>
          Promise.all(
            images.map(async (element) => {
              const image = element as HTMLImageElement;
              await image.decode();
              const box = image.getBoundingClientRect();
              const tile = image.parentElement!.getBoundingClientRect();
              return {
                width: image.naturalWidth,
                height: image.naturalHeight,
                cell:
                  Math.round((tile.x - box.x) / tile.width) +
                  4 * Math.round((tile.y - box.y) / tile.height),
              };
            }),
          ),
        );
        expect(images.every((item) => item.width === 1448 && item.height === 1086)).toBe(true);
        expect(new Set(images.map((item) => item.cell)).size).toBe(5);
        expect(images[0].cell).toBe(0);
        await expect(root.getByRole("article", { name: "Stock Value" })).toContainText("$847K");
        await expect(root.getByRole("img", { name: "SKU availability" })).toBeVisible();
        await expect(
          root
            .getByRole("group", { name: "Daily inventory pace" })
            .locator('pattern[data-reui-chart="c-chart-3"]'),
        ).toHaveCount(2);
        await expect(stockRow(grid, "SKU-00482")).toContainText("52d");
        await chooseStock(root, "Report period", "Last 7 days");
        await expect(root.getByRole("article", { name: "Stock Value" })).toContainText("$836K");
        await grid.getByRole("tab", { name: /^Backordered/ }).click();
        await expect(rows).toHaveCount(1);
        await expect(rows).toContainText("SKU-00622");
        await grid.getByRole("tab", { name: /^All SKUs/ }).click();
        const first = stockRow(grid, "SKU-00482");
        const trigger = await showStockAction(first, "View SKU");
        const view = await sheet(page, "Harbor Studio Pro");
        await expect(view).toContainText("Opening count");
        await closeSheet(view, trigger);
        if (width === 320) {
          await showStockAction(first, "Adjust stock");
          const adjust = await sheet(page, "Adjust stock");
          await stockNumber(adjust, "Units per SKU", 10);
          await button(adjust, "Apply adjustment").click();
          await expect(first).toContainText("422");
          await button(root, "Undo inventory change").click();
          await expect(first).toContainText("412");
          const csv = await exportStock(button(grid, "Export"), "inventory-skus.csv");
          expect(csv.join("\n")).toContain("SKU-00622");
        } else if (width === 390) {
          await button(root, "New PO").press("Enter");
          const order = await sheet(page, "Create PO");
          await expect(order.getByRole("combobox", { name: "Order item" })).toBeVisible();
          await stockNumber(order, "Units for SKU-00482 at Main Warehouse", 12);
          await button(order, "Save draft").click();
          const drafts = button(root, "Purchase drafts");
          await drafts.click();
          const list = await sheet(page, "Purchase drafts");
          await expect(list).toContainText("SKU-00482");
          await closeSheet(list, drafts);
          await button(root, "Undo inventory change").click();
          await expect(drafts).toHaveCount(0);
        } else {
          await button(root, "More inventory actions").click();
          await page.getByRole("menuitem", { name: "Start cycle count" }).click();
          const form = await dialog(page, "Cycle count");
          await expect(button(form, "Apply counts")).toBeDisabled();
          await stockNumber(form, "Count SKU-00482", 0);
          await button(form, "Apply counts").click();
          await expect(first).toContainText("Out of stock");
          await expect(grid.getByRole("tab", { name: /^Out of stock/ })).toContainText("2");
          await button(root, "Generate report").click();
          const report = await dialog(page, "Inventory report");
          const csv = await exportStock(button(report, "Export summary"), "warehouse-summary.csv");
          expect(csv.join("\n")).toContain("Last 7 days");
          expect(csv.join("\n")).toContain("769132");
        }
      },
    );
  }
}
