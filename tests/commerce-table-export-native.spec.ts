import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function exportTable(page: Page) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const download = await pending;
  const csv = await readFile(await download.path(), "utf8");
  return { filename: download.suggestedFilename(), rows: csv.split(/\r?\n/) };
}

const orderHeader = '"Order","Customer","Total","Payment","Fulfillment"';

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [390, 1440]) {
    const viewport = { width, height: width === 390 ? 844 : 1000 };
    for (const store of ["manifest", "surge"]) {
      test(`${store} ${foundation} ${width} exports orders in the current search and sort order`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await page.goto(`${mount}#/template-preview/${store}/orders`);
        if (store === "manifest") {
          await page
            .locator(".bt-auth")
            .getByRole("button", { name: "Log in", exact: true })
            .click();
        }
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
        const grid = page.getByRole("table");
        const search = page.getByRole("textbox", { name: "Search orders" });
        await search.fill("paid");
        await grid.getByRole("button", { name: "Customer", exact: true }).click();
        const rows = grid.locator("tbody tr");
        await expect(rows).toHaveCount(3);
        await expect(rows.first()).toContainText("Alexander Reed");
        await expect(rows.last()).toContainText("Maya Thompson");
        expect(await exportTable(page)).toEqual({
          filename: "orders.csv",
          rows: [
            orderHeader,
            '"#MF-1037","Alexander Reed","$278.00","Paid","Fulfilled"',
            '"#MF-1035","Lucas Chen","$447.00","Paid","Fulfilled"',
            '"#MF-1038","Maya Thompson","$189.00","Paid","Unfulfilled"',
          ],
        });
        await search.fill("no matching order");
        await expect(grid.getByRole("cell", { name: /^#MF-/ })).toHaveCount(0);
        expect(await exportTable(page)).toEqual({ filename: "orders.csv", rows: [orderHeader] });
      });
    }

    test(`Surge ${foundation} ${width} exports the sorted customer directory`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(`${mount}#/template-preview/surge/customers`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      const grid = page.getByRole("table");
      await grid.getByRole("button", { name: "Customer", exact: true }).click();
      await expect(grid.locator("tbody tr").first()).toContainText("Alexander Reed");
      expect(await exportTable(page)).toEqual({
        filename: "customers.csv",
        rows: [
          '"Customer","Email","Orders","Total spent"',
          '"Alexander Reed","alex@example.com","5","$889"',
          '"Lucas Chen","lucas@example.com","12","$2,140"',
          '"Maya Thompson","maya@example.com","8","$1,240"',
          '"Sofia Bennett","sofia@example.com","3","$428"',
        ],
      });
    });
  }
}
