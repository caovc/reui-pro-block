import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { inventoryControls } from "./dispatchdesk-test-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Label dimensions, carrier capacity, notification preview and sample PDF " +
        primitive +
        " " +
        width +
        "px",
      async ({ page }) => {
        await openSolution(page, primitive, width, "inventory", 10);
        const { button, modal, field, spin, choose, fits, labelFile } = inventoryControls(page);
        const summary = page.getByRole("region", { name: "Summary", exact: true });
        await expect(modal("Create Shipping Label")).toBeVisible();
        await fits("dialog");
        await expect(summary).toContainText("$22.99");
        await button("View Birch Track Runner").press("Enter");
        await expect(modal("Birch Track Runner")).toContainText("$176.00");
        await page.keyboard.press("Escape");
        await expect(button("View Birch Track Runner")).toBeFocused();
        await spin("Total Weight").fill("2");
        await button("Buy Shipping Label").click();
        await expect(page.getByRole("alert")).toContainText("include all items");
        await spin("Total Weight").fill("2.1");
        await choose("Dimension Unit", "in");
        await expect(spin("Length")).toHaveValue("18.9");
        await choose("Package Type", "Large Box");
        await field("Package Name").fill("Local dispatch carton");
        await page.getByRole("tab", { name: "Carrier Package" }).click();
        await button("Browse Carrier Boxes").press("Enter");
        await page.getByRole("button", { name: /Birch Flat Small/ }).click();
        await expect(page.getByRole("alert")).toContainText("carrier box limit");
        await button("Browse Carrier Boxes").click();
        await page.getByRole("button", { name: /Birch Flat Large/ }).click();
        await expect(summary).toContainText("$29.99");
        await page.getByRole("tab", { name: "Custom Package" }).click();
        await expect(field("Package Name")).toHaveValue("Local dispatch carton");
        await page.getByRole("checkbox", { name: "Send Shipping Info to Customer" }).check();
        await button("Shipping Info").click();
        await expect(modal("Shipping Info")).toContainText("BL-OR-4362-17");
        await page.keyboard.press("Escape");
        await expect(button("Shipping Info")).toBeFocused();
        await button("Buy Shipping Label").press("Enter");
        await expect(modal("Shipping label ready")).toContainText("No email was sent.");
        await labelFile("Label fee: $22.99");
        await button("Done").click();
        await button("Open Shipping Label").press("Enter");
        await expect(field("Package Name")).toHaveValue("Local dispatch carton");
        await fits("dialog");
        await button("Cancel").click();
        await expect(button("Open Shipping Label")).toBeFocused();
      },
    );
  }
}
