import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { inventoryControls } from "./dispatchdesk-test-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Product planner gallery, stock integrity, customer preview and restore " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 7);
        const { button, modal, field, spin, fits } = inventoryControls(page);
        await expect(modal("Product Details & Analytics")).toBeVisible();
        await fits();
        await button("Show image 3 of 5").press("Enter");
        await expect(button("Show image 3 of 5")).toHaveAttribute("aria-pressed", "true");
        await button("Edit EU 40 White").click();
        await spin("EU size").fill("39");
        await button("Save variant").click();
        await expect(page.getByRole("alert")).toHaveText("This size and color already exist.");
        await spin("EU size").fill("40");
        await spin("On hand").fill("0");
        await button("Save variant").click();
        await expect(button("Edit EU 40 White")).toBeFocused();
        await expect(page.getByRole("region", { name: "Inventory", exact: true })).toContainText(
          "102",
        );
        await button("Customer View").click();
        await expect(modal("Customer View").getByRole("combobox")).toContainText("EU 39 White");
        await page.keyboard.press("Escape");
        await expect(button("Customer View")).toBeFocused();
        await button("Manage Variants").click();
        await spin("On hand").fill("12");
        await button("Save variant").click();
        await expect(button("Edit EU 45 White")).toBeVisible();
        await button("Edit Product").press("Enter");
        await field("Product name").fill("Juniper Track Runner");
        await button("Save product").click();
        await expect(page.getByRole("heading", { name: /Juniper Track Runner/ })).toBeVisible();
        await button("Remove").click();
        await button("Remove product").click();
        await expect(
          page.getByText("Juniper Track Runner was removed from this catalog."),
        ).toBeVisible();
        await button("Restore product").click();
        await button("Close sheet").click();
        await expect(button("Open Stock Planner")).toBeFocused();
        await button("Open Stock Planner").press("Enter");
        await expect(button("Edit EU 45 White")).toBeVisible();
        await fits();
      },
    );
  }
}
