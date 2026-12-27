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
} from "./stock-helpers";

checkStockPage();

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "solution-inventory-2 " +
        primitive +
        " " +
        width +
        "px ledger filters, pagination, detail timeline and adjustment",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 2);
        const root = await stockRoot(page, "Stock Ledger", 8);

        const metrics = root.getByRole("region", { name: "Inventory Metrics" });
        await expect(metrics.getByRole("img", { name: / trend$/ })).toHaveCount(4);
        await expect(root.getByText("$236,282", { exact: true })).toBeVisible();
        await expect(
          root.getByRole("img", { name: "Stock health: 6 in stock, 3 low stock, 3 out of stock" }),
        ).toBeVisible();
        await root.getByRole("button", { name: "Go to next page" }).click();
        await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(4);
        await expect(stockRow(root, "ACC-CBL-RCA")).toBeVisible();
        await chooseStock(root, "Location", "Main Warehouse");
        await chooseStock(root, "Category", "Headphones");
        await chooseStock(root, "Supplier", "Aster Components");
        await chooseStock(root, "Status", "In stock");
        await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
        const search = root.getByRole("textbox", { name: "Search SKUs" });
        await search.fill("missing-lot");
        await expect(root.getByText("No records match your filters.")).toBeVisible();
        await search.fill("A-12-04");
        const row = stockRow(root, "SKU-00482");
        const trigger = await showStockAction(row, "View ledger");
        const detail = await sheet(page, "Harbor Studio Pro");
        await expect(detail.getByText("386", { exact: true })).toBeVisible();
        await expect(detail.getByText("On hand 482")).toBeVisible();
        await expect(detail.getByText("A-12-04-02-B", { exact: true })).toBeVisible();
        await expect(detail.locator('[data-slot="timeline-item"]')).toHaveCount(2);
        await closeSheet(detail, trigger);
        await showStockAction(row, "Adjust");
        const adjust = await sheet(page, "Adjust stock");
        await stockNumber(adjust, "Units per SKU", 10);
        await adjust.getByRole("button", { name: "Apply adjustment" }).click();
        await expect(adjust).toBeHidden();
        await expect(trigger).toBeFocused();
        await expect(row.getByRole("cell").nth(3)).toHaveText("492");
        await expect(row.getByRole("cell").nth(5)).toHaveText("396");
        await showStockAction(row, "View ledger");
        await expect(detail.locator('[data-slot="timeline-item"]')).toHaveCount(3);
        await expect(detail.getByText(/\+10 units · 492 on hand/)).toBeVisible();
        await closeSheet(detail, trigger);
      },
    );
    test(
      "solution-inventory-2 " +
        primitive +
        " " +
        width +
        "px atomic bulk adjustment, transfer and undo",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 2);
        const root = await stockRoot(page, "Stock Ledger", 8);

        const first = stockRow(root, "SKU-00482");
        const second = stockRow(root, "SKU-00518");
        await first.getByRole("checkbox").press("Space");
        await second.getByRole("checkbox").click();
        const bulk = root.getByRole("group", { name: "Selected stock" });
        await expect(bulk).toContainText("2 SKUs selected");
        const adjust = bulk.getByRole("button", { name: "Adjust" });
        await adjust.click();
        const modal = await sheet(page, "Adjust stock");
        await chooseStock(modal, "Adjustment", "Remove stock");
        await stockNumber(modal, "Units per SKU", 27);
        await modal.getByRole("button", { name: "Apply adjustment" }).click();
        await expect(modal.getByRole("alert")).toContainText(
          "SKU-00518 has only 26 available units",
        );
        await closeSheet(modal, adjust);
        await expect(first.getByRole("cell").nth(3)).toHaveText("482");
        await bulk.getByRole("button", { name: "Transfer" }).click();
        const transfer = await sheet(page, "Transfer stock");
        await transfer.getByRole("button", { name: "Transfer units" }).click();
        await expect(transfer.getByRole("alert")).toHaveText("Choose a destination warehouse.");
        await chooseStock(transfer, "Destination", "East DC");
        await stockNumber(transfer, "Units per SKU", 10);
        await transfer.getByRole("button", { name: "Transfer units" }).click();
        await expect(transfer).toBeHidden();
        await expect(bulk).toHaveCount(0);
        await expect(root.getByText("2 stock rows transferred.")).toBeVisible();
        await expect(root.getByText("$236,282", { exact: true })).toBeVisible();
        await root.getByRole("textbox", { name: "Search SKUs" }).fill("SKU-00482");
        await expect(
          stockRow(root, "SKU-00482", "Main Warehouse").getByRole("cell").nth(3),
        ).toHaveText("472");
        const arrival = stockRow(root, "SKU-00482", "East DC");
        await expect(arrival).toContainText("Receiving");
        await expect(arrival.getByRole("cell").nth(5)).toHaveText("10");
        await root.getByRole("button", { name: "Undo", exact: true }).click();
        await expect(arrival).toHaveCount(0);
        await expect(first.getByRole("cell").nth(3)).toHaveText("482");
      },
    );
  }
}
