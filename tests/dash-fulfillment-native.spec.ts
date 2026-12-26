import { expect, test } from "@playwright/test";
import { button, dialog, fitsPage, openDashboard } from "./dash-shared-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Fulfillment report " +
        primitive +
        " " +
        width +
        "px separates reporting, shift and chart periods",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 1);
        const kpis = page.getByRole("region", { name: "Fulfillment metrics" });
        await expect(kpis).toContainText("18,797");
        await expect(kpis).toContainText("94.6%");
        const picker = button(page, "May 12, 2026 - Jun 10, 2026");
        await picker.click();
        const range = dialog(page, "Report date range");
        await range.getByRole("button", { name: "Yesterday", exact: true }).click();
        await button(page, "Cancel").click();
        await expect(picker).toBeFocused();
        await expect(kpis).toContainText("18,797");
        await picker.click();
        await range.getByRole("button", { name: "Last 7 days", exact: true }).click();
        await button(page, "Apply").click();
        await expect(kpis).toContainText("4,437");
        const saved = page.waitForEvent("download");
        await button(page, "Export").click();
        expect((await saved).suggestedFilename()).toBe("fulfillment-report.csv");
        await page.getByRole("combobox", { name: "Shift period" }).click();
        await page.getByRole("option", { name: "Week", exact: true }).click();
        await expect(page.getByRole("progressbar", { name: "Pipeline progress" })).toHaveAttribute(
          "aria-valuenow",
          "71",
        );
        await button(page, "Schedule").click();
        await button(page, "Save schedule").click();
        await expect(button(page, "Schedule 08:00")).toBeVisible();
        await button(page, "Full Report").click();
        await expect(dialog(page, "Shift performance report")).toContainText("3,468");
        await page.keyboard.press("Escape");
        await expect(button(page, "Full Report")).toBeFocused();
        const capacity = page.getByRole("tablist", { name: "Capacity Allocation period" });
        const decision = page.getByRole("tablist", { name: "Decision Flow period" });
        await capacity.getByRole("tab", { name: "Month" }).click();
        await expect(
          page.getByRole("progressbar", { name: "Labor capacity assigned" }),
        ).toHaveAttribute("aria-valuenow", "74");
        await expect(decision.getByRole("tab", { name: "Week" })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        await decision.getByRole("tab", { name: "Year" }).click();
        await expect(page.getByRole("img", { name: /Year decision flow/ })).toBeVisible();
        await expect(kpis).toContainText("4,437");
        await fitsPage(page);
      },
    );

    test(
      "Fulfillment queue " +
        primitive +
        " " +
        width +
        "px searches, filters, exports and adds records",
      async ({ page }) => {
        await openDashboard(page, primitive, width, 1);
        const first = button(page, "View order NSC-84763");
        await first.press("Enter");
        await expect(dialog(page, "Order NSC-84763")).toContainText("Northline Studio");
        await page.keyboard.press("Escape");
        await expect(first).toBeFocused();
        await button(page, "Go to page 2").click();
        await expect(button(page, "View order NSC-84755")).toBeVisible();
        const search = page.getByLabel("Search orders");
        await search.fill("northline");
        await expect(first).toBeVisible();
        await expect(page.getByText("1 of 10 fulfillment records", { exact: true })).toBeVisible();
        await search.clear();
        await button(page, "Status").click();
        await page.getByRole("button", { name: /^Delayed/ }).click();
        await page.keyboard.press("Escape");
        await expect(page.getByText("2 of 10 fulfillment records", { exact: true })).toBeVisible();
        await button(page, "Reset filters").click();
        await page.getByRole("row").filter({ has: first }).getByRole("checkbox").click();
        const actions = button(page, "Exception queue actions");
        await actions.click();
        const csv = page.waitForEvent("download");
        await page.getByRole("menuitem", { name: "Export CSV" }).click();
        expect((await csv).suggestedFilename()).toBe("fulfillment-orders.csv");
        await expect(page.getByText("1 order exported.")).toBeVisible();
        await actions.click();
        await page.getByRole("menuitem", { name: "Notify selected (1)", exact: true }).click();
        await button(page, "Save notice").click();
        await expect(page.getByText("Notice drafted", { exact: true })).toBeVisible();
        await button(page, "Actions for NSC-84763").click();
        await expect(page.getByRole("menuitem", { name: "View order" })).toBeVisible();
        await expect(page.getByRole("menuitem", { name: "Notify owner" })).toBeVisible();
        await expect(page.getByRole("menuitem", { name: "Copy reference" })).toBeVisible();
        await page.getByRole("menuitem", { name: "Escalate", exact: true }).click();
        await button(page, "Confirm escalation").click();
        await expect(page.getByRole("row").filter({ has: first })).toContainText("Blocked");
        await button(page, "Add exception").click();
        const add = dialog(page, "Add exception");
        await expect(button(page, "Create exception")).toBeDisabled();
        await add.getByLabel("Customer").fill("Oriole Books");
        await add.getByLabel("Lane").fill("Denver to Boulder");
        await add.locator("[data-slot=number-field-input]").fill("860");
        await add.locator("[data-slot=number-field-input]").press("Tab");
        await button(page, "Create exception").click();
        await expect(button(page, "View customer Oriole Books")).toBeVisible();
        await expect(page.getByText("11 of 11 fulfillment records", { exact: true })).toBeVisible();
        await fitsPage(page);
      },
    );
  }

  test("Fulfillment keeps order search and focus " + primitive + " 320px", async ({ page }) => {
    await openDashboard(page, primitive, 320, 1);
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    const search = page.getByLabel("Search orders");
    await search.fill("northline");
    await expect(page.getByText("1 of 10 fulfillment records", { exact: true })).toBeVisible();
    const order = button(page, "View order NSC-84763");
    await order.press("Enter");
    await expect(dialog(page, "Order NSC-84763")).toContainText("Northline Studio");
    await fitsPage(page);
    await page.keyboard.press("Escape");
    await expect(order).toBeFocused();
    await expect(search).toHaveValue("northline");
    await fitsPage(page);
  });
}
