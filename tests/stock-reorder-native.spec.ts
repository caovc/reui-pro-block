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
      "solution-inventory-3 " +
        primitive +
        " " +
        width +
        "px reorder warnings, detail sheet and editing a threshold",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 3);
        const root = await stockRoot(page, "Stock Reorder", 6);

        await expect(root.getByText("$66,064", { exact: true })).toBeVisible();
        await expect(root.getByText("12 SKUs below reorder point")).toBeVisible();
        const first = stockRow(root, "SKU-00533");
        const hint = first.getByRole("button", {
          name: "Deficit hint, 120 units below reorder point",
        });
        await hint.focus();
        await expect(page.getByRole("tooltip")).toContainText("120 required");
        await page.keyboard.press("Escape");
        const trigger = await showStockAction(first, "View detail");
        const modal = await sheet(page, "Reorder Detail");
        await expect(modal.getByText("240", { exact: true })).toBeVisible();
        await expect(modal.getByText("28 days", { exact: true })).toBeVisible();
        await modal.getByRole("button", { name: "Create PO" }).click();
        const order = await sheet(page, "Create PO");
        await expect(
          order.getByLabel("Units for SKU-00533 at East DC", { exact: true }),
        ).toHaveValue("240");
        await closeSheet(order, trigger);
        await chooseStock(root, "All urgency", "Low stock");
        await chooseStock(root, "Supplier", "Aster Components");
        const search = root.getByRole("textbox", { name: "Search reorder queue" });
        await search.fill("Harbor studio");
        const active = stockRow(root, "SKU-00482");
        await expect(active.getByRole("cell").nth(4)).toHaveText("78");
        await showStockAction(active, "Edit reorder point");
        const edit = await sheet(page, "Edit reorder point");
        await stockNumber(edit, "Reorder point", 0);
        await edit.getByRole("button", { name: "Save reorder point" }).click();
        await expect(edit.getByRole("alert")).toContainText("from 1 to 100,000");
        await stockNumber(edit, "Reorder point", 25);
        await edit.getByRole("button", { name: "Save reorder point" }).click();
        await expect(edit).toBeHidden();
        await expect(search).toBeFocused();
        await expect(root.getByRole("button", { name: "Create PO", exact: true })).toBeDisabled();
        await expect(search).toHaveValue("Harbor studio");
        await expect(active).toHaveCount(0);
        await expect(root.getByText("0 SKUs below reorder point")).toBeVisible();
        await root.getByRole("button", { name: "Undo", exact: true }).click();
        await expect(active.getByRole("cell").nth(4)).toHaveText("78");
      },
    );
    test(
      "solution-inventory-3 " +
        primitive +
        " " +
        width +
        "px export selected and sorted rows, review grouped drafts",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 3);
        const root = await stockRoot(page, "Stock Reorder", 6);

        const first = stockRow(root, "SKU-00533");
        const cable = stockRow(root, "ACC-CBL-USBC");
        await first.getByRole("checkbox").click();
        await cable.getByRole("checkbox").click();
        const bulk = root.getByRole("group", { name: "Selected stock" });
        await expect(bulk).toContainText("2 SKUs selected");
        await expect(bulk).toContainText("540 suggested units");
        const selected = await exportStock(
          bulk.getByRole("button", { name: "Export" }),
          "stock-reorder.csv",
        );
        expect(selected).toHaveLength(3);
        expect(selected[1]).toContain('"SKU-00533"');
        expect(selected[2]).toContain('"ACC-CBL-USBC"');
        await bulk.getByRole("button", { name: "Create PO" }).click();
        const draft = await sheet(page, "Create PO");
        await expect(draft.getByText("$33,660.00", { exact: true })).toBeVisible();
        await draft.getByRole("button", { name: "Save draft" }).click();
        await expect(draft).toBeHidden();
        await expect(bulk).toHaveCount(0);
        await expect(
          root.getByText("2 purchase drafts saved locally. Nothing was sent."),
        ).toBeVisible();
        await expect(first).toContainText("On order");
        await expect(first.getByRole("cell").nth(5)).toHaveText("0");
        const review = root.getByRole("button", { name: "Drafts (2)" });
        await review.click();
        const orders = await sheet(page, "Purchase drafts");
        await expect(orders.getByText("PO-8401")).toBeVisible();
        await expect(orders.getByText("PO-8402")).toBeVisible();
        await expect(orders.getByText("240 units")).toBeVisible();
        await expect(orders.getByText("300 units")).toBeVisible();
        await closeSheet(orders, review);
        await chooseStock(root, "All urgency", "On order");
        await root.getByRole("button", { name: "Available", exact: true }).click();
        await root.getByRole("button", { name: "Available", exact: true }).click();
        const exported = await exportStock(
          root.getByRole("button", { name: "Export", exact: true }),
          "stock-reorder.csv",
        );
        expect(exported).toHaveLength(4);
        expect(exported[1]).toContain('"ACC-CBL-USBC"');
        expect(exported[3]).toContain('"On order","240"');
      },
    );
  }
}
