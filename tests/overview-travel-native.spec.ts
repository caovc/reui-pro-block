import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { button, record, rowAction } from "./members-helpers";
import { checkStockPage, chooseStock, closeSheet, exportStock, sheet } from "./stock-helpers";

checkStockPage();
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "solution-travel-1 " +
        primitive +
        " " +
        width +
        "px trip readiness, tasks, fulfillment and new orders",
      async ({ page }) => {
        await openSolution(page, primitive, width, "travel", 1);
        const root = page.getByRole("main", { name: "Travel operations" });
        const grid = root.getByRole("region", { name: "Recent Orders" });
        const rows = grid.locator("tbody tr[data-row-id]");
        await expect(rows).toHaveCount(10);
        await expect(root.getByRole("article", { name: "Revenue" })).toContainText("€110,990");
        await expect(root.getByRole("article", { name: "Fulfillment" })).toContainText("54%");
        await expect(root.getByRole("article", { name: "At Risk" })).toContainText("4");
        await expect(record(grid, "ORD-4128")).toContainText("€9,230");
        await button(grid, "Go to next page").click();
        await expect(rows.first()).toContainText("ORD-4118");
        const search = grid.getByRole("textbox", {
          name: "Search orders by customer, order or event",
        });
        await search.fill("Austin");
        await expect(rows).toHaveCount(6);
        await chooseStock(grid, "Filter orders by status", "At risk only");
        await expect(rows).toHaveCount(3);
        const csv = await exportStock(button(root, "Export"), "travel-orders.csv");
        expect(csv.join("\n")).toContain("ORD-4128");
        expect(csv.join("\n")).not.toContain("ORD-4121");
        await search.fill("");
        await chooseStock(grid, "Filter orders by status", "All statuses");
        await button(root, "Add").press("Enter");
        const task = root.getByRole("textbox", { name: "New task" });
        await task.fill("Review room list");
        await task.press("Enter");
        const checkbox = root.getByRole("checkbox", { name: "Review room list" });
        await expect(checkbox).not.toBeChecked();
        await checkbox.press("Space");
        await expect(checkbox).toBeChecked();
        await expect(root).toContainText("5 open, 2 done");

        if (width === 320) {
          const from = await rowAction(grid, "ORD-4128", "View Order");
          const order = await sheet(page, "Mira Stone");
          const item = order.getByRole("checkbox", { name: /3 day race pass/ });
          await expect(item).toBeDisabled();
          await order.getByRole("tab", { name: "Details" }).click();
          await expect(order).toContainText("€2,769");
          await expect(order).toContainText("Austin, United States");
          await order.getByRole("tab", { name: /Items/ }).click();
          await button(order, "Record Deposit").last().click();
          await expect(order.getByRole("status")).toContainText("No payment was taken.");
          await expect(order).toContainText("€6,461 due");
          await expect(item).toBeEnabled();
          await item.press("Space");
          await expect(
            order.getByRole("progressbar", { name: "1 of 4 items fulfilled" }),
          ).toBeVisible();
          await button(order, "Mark Fulfilled").click();
          await expect(order.getByRole("status")).toContainText(
            "ORD-4128 fulfilled in this preview.",
          );
          await expect(order).toContainText("4 of 4 items issued");
          await closeSheet(order, from);
          await expect(record(grid, "ORD-4128")).toContainText("Fulfilled");
          await expect(root.getByRole("article", { name: "At Risk" })).toContainText("3");
          await expect(
            root.getByRole("button", { name: /Grand Prix Weekend.*85% ready/ }),
          ).toBeVisible();
        } else if (width === 390) {
          await button(root, "New Order").press("Enter");
          const create = await sheet(page, "New Order");
          await expect(create.getByRole("tab", { name: "Review" })).toBeDisabled();
          await button(create, "Next").click();
          await expect(create.getByRole("alert")).toContainText("Select an event");
          await create.getByRole("radio", { name: /Grand Prix Weekend/ }).click();
          await button(create, "Next").click();
          await expect(create.getByRole("radio", { name: /Premium/ })).toBeChecked();
          await expect(create).toContainText("€3,310 total");
          await button(create, "Increase travelers").click();
          await expect(create.getByLabel("Rooms", { exact: true })).toHaveValue("2");
          await create.getByRole("radio", { name: /Essential/ }).click();
          await expect(create).toContainText("€4,080 total");
          await button(create, "Next").click();
          await create.getByLabel("Full name").fill("River Shore");
          await create.getByLabel("Email").fill("bad");
          await button(create, "Next").click();
          await expect(create.getByRole("alert")).toContainText("valid email");
          await create.getByLabel("Email").fill("river@bricklane.example");
          await button(create, "Next").click();
          await expect(create.getByRole("tabpanel", { name: "Review" })).toContainText("€1,224");
          await button(create, "Back").click();
          await expect(create.getByLabel("Full name")).toHaveValue("River Shore");
          await button(create, "Next").click();
          await button(create, "Create order").click();
          await expect(create).toBeHidden();
          await expect(record(grid, "ORD-4129")).toContainText("River Shore");
          await expect(root.getByRole("article", { name: "Revenue" })).toContainText("€115,070");
        } else {
          await root.getByRole("button", { name: /Grand Prix Weekend.*65% ready/ }).click();
          const event = await sheet(page, "Grand Prix Weekend, United States");
          await expect(event).toContainText("13 of 20 items issued");
          await expect(event).toContainText("€51,640");
          await button(event, "Show Orders").click();
          await expect(rows).toHaveCount(6);
          await button(root, "Clear event").click();
          await rowAction(grid, "ORD-4126", "Cancel Order");
          const confirmation = page.getByRole("alertdialog", { name: "Cancel order?" });
          await button(confirmation, "Cancel").click();
          await expect(record(grid, "ORD-4126")).toContainText("Confirmed");
          await rowAction(grid, "ORD-4126", "Cancel Order");
          await button(confirmation, "Cancel order").click();
          await expect(record(grid, "ORD-4126")).toContainText("Cancelled");
          await expect(root.getByRole("article", { name: "Revenue" })).toContainText("€99,490");
          await button(root, "Actions for ORD-4121").press("Enter");
          await expect(page.getByRole("menuitem", { name: "Cancel Order" })).toBeDisabled();
          await page.keyboard.press("Escape");
          await chooseStock(grid, "Filter orders by status", "Cancelled");
          await expect(rows).toHaveCount(3);
        }
      },
    );
  }
}
