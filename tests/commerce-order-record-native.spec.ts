import { expect, test, type Locator } from "@playwright/test";

async function orderRows(table: Locator) {
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows
        .map((row) =>
          Array.from(row.querySelectorAll("td"), (cell) => cell.textContent).slice(0, 5),
        )
        .sort(([left], [right]) => (left ?? "").localeCompare(right ?? "")),
    );
}

for (const id of ["manifest", "surge"]) {
  for (const [foundation, mount] of [
    ["radix", "/"],
    ["base", "/base/"],
  ] as const) {
    for (const width of [390, 1440]) {
      test(`${id} order record ${foundation} ${width} separates viewing from explicit fulfillment changes`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        await page.goto(mount + `#/template-preview/${id}/orders`);
        if (id === "manifest") {
          await page
            .locator(".bt-auth")
            .getByRole("button", { name: "Log in", exact: true })
            .click();
        }
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
        const search = page.getByRole("textbox", { name: "Search orders", exact: true });
        const table = page.getByRole("table");
        await expect(table.locator("tbody tr")).toHaveCount(4);
        const before = await orderRows(table);
        await search.fill("Unfulfilled");
        const sort = table.getByRole("button", { name: "Customer", exact: true });
        await sort.click();
        await sort.click();
        await expect(table.locator("tbody tr").first()).toContainText("Sofia Bennett");
        const maya = table.getByRole("row").filter({ hasText: "#MF-1038" });
        const open = maya.getByRole("button", { name: /^Open record / });
        await open.focus();
        await page.keyboard.press("Enter");
        const detail = page.getByRole("dialog", { name: "Order #MF-1038", exact: true });
        await expect(detail).toBeVisible();
        await expect(detail.locator("dt")).toHaveText([
          "Customer",
          "Total",
          "Payment",
          "Fulfillment",
        ]);
        await expect(detail.locator("dd")).toHaveText([
          "Maya Thompson",
          "$189.00",
          "Paid",
          "Unfulfilled",
        ]);
        await page.keyboard.press("Escape");
        await expect(detail).toBeHidden();
        await expect(open).toBeFocused();
        await open.click();
        await detail.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(detail).toBeHidden();
        await expect(open).toBeFocused();
        await search.fill("");
        await expect(table.locator("tbody tr")).toHaveCount(4);
        expect(await orderRows(table)).toEqual(before);

        await search.fill("Unfulfilled");
        await open.click();
        await detail.getByRole("button", { name: "Mark fulfilled", exact: true }).click();
        await expect(detail).toBeHidden();
        await expect(search).toBeFocused();
        await expect(table.locator("tbody tr")).toHaveCount(1);
        await expect(table.locator("tbody tr")).toContainText("Sofia Bennett");
        await search.fill("");
        await expect(table.locator("tbody tr")).toHaveCount(4);
        expect(await orderRows(table)).toEqual(
          before.map((row) => (row[0] === "#MF-1038" ? [...row.slice(0, 4), "Fulfilled"] : row)),
        );
        await search.fill("#MF-1038");
        await open.click();
        await expect(detail.locator("dd")).toHaveText([
          "Maya Thompson",
          "$189.00",
          "Paid",
          "Fulfilled",
        ]);
        await detail.getByRole("button", { name: "Mark unfulfilled", exact: true }).click();
        await expect(detail).toBeHidden();
        await expect(open).toBeFocused();
        await search.fill("");
        await expect(table.locator("tbody tr")).toHaveCount(4);
        expect(await orderRows(table)).toEqual(before);
      });
    }
  }
}
