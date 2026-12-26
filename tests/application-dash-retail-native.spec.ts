import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { button, dialog, openDashboard, fitsPage } from "./dash-shared-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Retail revenue " +
        primitive +
        " " +
        width +
        "px switches pace, sorts the queue and exports filtered orders",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 7);
        const queue = page.getByRole("region", { name: "Order Queue" });
        const pace = page.getByRole("region", { name: "Revenue Pace" });
        const direct = button(page, "Focus direct channel");
        await expect(pace).toContainText("Daily revenue");
        const quarter = pace.getByRole(primitive === "radix" ? "radio" : "button", {
          name: "Quarter",
          exact: true,
        });
        await quarter.click();
        await expect(quarter).toHaveAttribute(
          primitive === "radix" ? "aria-checked" : "aria-pressed",
          "true",
        );
        await expect(pace).toContainText("Weekly revenue");
        await direct.click();
        await expect(direct).toHaveAttribute("aria-pressed", "true");
        await expect(queue).toContainText("6 orders from");
        await button(page, "Go to next page").click();
        await expect(button(page, "View order BLO-8620")).toBeVisible();
        await button(page, "Go to previous page").click();
        const records = queue.getByRole("button", { name: /^View order / });
        await expect(records.first()).toHaveAccessibleName("View order BLO-8635");
        await button(page, "Amount").click();
        await expect(records.first()).toHaveAccessibleName("View order BLO-8725");
        await button(page, "Amount").click();
        await expect(records.first()).toHaveAccessibleName("View order BLO-8620");
        await button(page, "Exceptions").click();
        await expect(queue).toContainText("3 orders from");
        await expect(queue).toContainText("Refunded");
        const search = page.getByRole("textbox", { name: "Search orders" });
        await search.fill("FLD-17");
        await expect(records).toHaveCount(1);
        await records.first().press("Enter");
        await expect(dialog(page, "Order BLO-8689")).toContainText("Nika Shah");
        await page.keyboard.press("Escape");
        await expect(records.first()).toBeFocused();
        const pending = page.waitForEvent("download");
        await button(page, "Export orders").click();
        const file = await pending;
        expect(file.suggestedFilename()).toBe("retail-orders.csv");
        const csv = await readFile((await file.path())!, "utf8");
        expect(csv.split("\r\n")).toHaveLength(2);
        expect(csv).toContain("BLO-8689");
        await search.fill("");
        await button(page, "Aug 1, 2025 - Aug 4, 2025").click();
        await button(page, "Today").click();
        await button(page, "Apply").click();
        await expect(queue).toContainText("1 order from");
        await expect(queue).toContainText("BLO-8712");
        await expect(pace).toContainText("Weekly revenue");
        await expect(direct).toHaveAttribute("aria-pressed", "true");
        await fitsPage(page);
      },
    );
  }

  test(
    "Retail revenue " + primitive + " 320px recovers from empty search and opens an order",
    async ({ page }) => {
      await openDashboard(page, primitive, 320, 7);
      await expect(page.locator("html")).toHaveClass(/dark/);
      const field = page.getByRole("textbox", { name: "Search orders" });
      await field.fill("not a product");
      await expect(page.getByText("No matching orders.")).toBeVisible();
      await expect(button(page, "Export orders")).toBeDisabled();
      await field.fill("fold");
      await button(page, "View order BLO-8712").click();
      await expect(dialog(page, "Order BLO-8712")).toContainText("$252");
      await button(page, "Done").click();
      await expect(button(page, "View order BLO-8712")).toBeFocused();
      await fitsPage(page);
    },
  );
}
