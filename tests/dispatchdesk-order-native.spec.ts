import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { inventoryControls } from "./dispatchdesk-test-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(
      "Order recomputation, tracking milestones, PDF, copy, and recovery " +
        primitive +
        " " +
        width +
        "px",
      async ({ page, context }) => {
        await openSolution(page, primitive, width, "inventory", 11);
        const { button, modal, field, spin, fits, labelFile } = inventoryControls(page);
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        const summary = page.getByRole("region", { name: "Summary", exact: true });
        await expect(modal("Order Details")).toBeVisible();
        await expect(summary).toContainText("$350.00");
        await fits();
        await button("Morgan Lane").press("Enter");
        await expect(modal("Morgan Lane")).toContainText("Forest Grove");
        await page.keyboard.press("Escape");
        await expect(modal("Order Details")).toBeVisible();
        await expect(button("Morgan Lane")).toBeFocused();
        await button("Edit items").click();
        await spin("Birch Track Runner quantity").fill("0");
        await button("Save order").click();
        await expect(page.getByRole("alert")).toContainText("quantities");
        await spin("Birch Track Runner quantity").fill("2");
        await field("Order note").fill("Leave at reception");
        await button("Save order").click();
        await expect(summary).toContainText("$537.00");
        await expect(page.getByText("Leave at reception")).toBeVisible();
        await spin("Weight of Birch Track Runner in kilograms").fill("0");
        await expect(button("View Shipping Label")).toBeDisabled();
        await spin("Weight of Birch Track Runner in kilograms").fill("1.1");
        await button("Order Tracking").press("Enter");
        await button("Mark delivered").click();
        await expect(button("Order Tracking")).toBeFocused();
        await expect(page.getByRole("heading", { name: /Order: SO-OR-4362/ })).toContainText(
          "Delivered",
        );
        await button("View Shipping Label").click();
        await expect(modal("Shipping Label")).toContainText("Weight: 3.1 kg");
        await button("Copy tracking").click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toBe("BL-OR-4362-17");
        await labelFile("Order total: $537.00");
        await page.keyboard.press("Escape");
        await expect(button("View Shipping Label")).toBeFocused();
        await button("Terms & Conditions").click();
        await expect(modal("Shipping terms")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(button("Terms & Conditions")).toBeFocused();
        await button("Terms & Conditions").click();
        await button("Got it").click();
        await button("Delete").click();
        await button("Delete order").click();
        await button("Restore order").click();
        await expect(summary).toContainText("$537.00");
        await fits();
      },
    );
  }
}
