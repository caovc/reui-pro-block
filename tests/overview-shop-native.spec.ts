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
      "solution-inventory-5 " +
        primitive +
        " " +
        width +
        "px shop reports, category drilldown, products and alerts",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 5);
        const root = page.getByRole("main", { name: "Shop activity" });
        const grid = root.getByRole("region", { name: "Inventory Stocks" });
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
        await expect(root.getByRole("article")).toHaveCount(4);
        await expect(
          root
            .getByRole("group", { name: "Weekly units sold per category" })
            .locator('pattern[data-reui-chart="c-chart-3"]'),
        ).toHaveCount(1);
        const first = stockRow(grid, "AP-1042");
        await expect(first.getByRole("img", { name: "4.5 out of 5" })).toBeVisible();
        await expect(first).toContainText("cost $24");
        await chooseStock(root, "Report period", "Last 90 days");
        await expect(root.getByRole("article", { name: "Total SKUs" })).toContainText("1,184");
        await button(root, "View Apparel category").press("Enter");
        await expect(rows).toHaveCount(2);
        const csv = await exportStock(button(grid, "Export"), "inventory-products.csv");
        expect(csv.join("\n")).toContain("AP-1156");
        expect(csv.join("\n")).not.toContain("FT-2081");
        await button(grid, "Clear category").click();
        await expect(rows).toHaveCount(5);
        const trigger = await showStockAction(first, "View product");
        const view = await sheet(page, "Product detail");
        await expect(view).toContainText("$48");
        await expect(view).toContainText("$24");
        await closeSheet(view, trigger);
        const metric = async (name: string, item: string) => {
          await button(root, name + " actions").press("Enter");
          await page.getByRole("menuitem", { name: item, exact: true }).click();
        };
        if (width === 320) {
          await metric("Low Stock", "Add alert");
          const form = await dialog(page, "Add alert");
          await button(form, "Save alert").click();
          await expect(root.getByRole("article", { name: "Low Stock" })).toContainText(
            "Threshold reached",
          );
          await metric("Stock Value", "Remove");
          await button(await dialog(page, "Remove Stock Value?"), "Remove").click();
          await expect(root.getByRole("article")).toHaveCount(3);
          await button(root, "Restore Stock Value").click();
          await expect(root.getByRole("article")).toHaveCount(4);
        } else if (width === 390) {
          await button(root, "New product").click();
          const form = await dialog(page, "New product");
          await form.getByLabel("Product name").fill("Linen cap");
          await form.getByLabel("SKU", { exact: true }).fill("ap-1042");
          await form.getByLabel("Supplier").fill("Fjord");
          await button(form, "Add product").click();
          await expect(form.getByRole("alert")).toContainText("already");
          await form.getByLabel("SKU", { exact: true }).fill("lc-20");
          await button(form, "Add product").click();
          await expect(rows.first()).toContainText("LC-20");
          await expect(root).toContainText("1,249 SKUs");
          await showStockAction(stockRow(grid, "LC-20"), "Archive");
          await button(await sheet(page, "Archive product"), "Archive").click();
          await expect(root).toContainText("1,248 SKUs");
          await button(root, "Undo inventory change").click();
          await expect(rows.first()).toContainText("LC-20");
        } else {
          await metric("Low Stock", "Pin to dashboard");
          await expect(root.getByRole("article").first()).toHaveAccessibleName("Low Stock");
          await grid.getByRole("tab", { name: /^Low stock/ }).click();
          await expect(rows).toHaveCount(4);
          await showStockAction(stockRow(grid, "FT-2081"), "Adjust stock");
          const adjust = await sheet(page, "Adjust stock");
          await stockNumber(adjust, "Units per SKU", 20);
          await button(adjust, "Apply adjustment").click();
          await expect(rows).toHaveCount(3);
          await expect(stockRow(grid, "FT-2081")).toHaveCount(0);
          await button(root, "Undo inventory change").click();
          await expect(rows).toHaveCount(5);
          await expect(stockRow(grid, "FT-2081")).toContainText("Low stock");
        }
      },
    );
  }
}
