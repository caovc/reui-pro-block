import { expect, test, type Page, type Locator } from "@playwright/test";
import { readFile } from "node:fs/promises";

const query = "?qa=manifest-inventory&raw=a%20b&raw=a+b";
const faults = new WeakMap<Page, { errors: string[]; writes: string[] }>();
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5000);
  const log = { errors: [] as string[], writes: [] as string[] };
  faults.set(page, log);
  page.on("pageerror", (error) => log.errors.push(error.message));
  page.on("request", (request) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(request.method())) log.writes.push(request.method());
  });
});
test.afterEach(async ({ page }, info) => {
  await info.attach("browser-health", {
    body: JSON.stringify(faults.get(page)),
    contentType: "application/json",
  });
  expect(faults.get(page)).toEqual({ errors: [], writes: [] });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
async function enter(page: Page, prefix: string, width: number) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(prefix + "#/template-preview/manifest/inventory" + query);
  await page.locator(".bt-auth").getByRole("button", { name: "Log in", exact: true }).click();
  await expect(
    page.getByRole("region", { name: "Stock ledger", exact: true }).getByRole("table"),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
async function navigate(page: Page, width: number, label: string) {
  if (width === 390) await page.getByRole("button", { name: "Open menu", exact: true }).click();
  const nav = page.locator(".surge-native-navigation:visible");
  const link = nav.getByRole("link", { name: label, exact: true });
  const inventoryPages = ["Stock ledger", "Reorder queue", "Purchase orders"];
  if (inventoryPages.includes(label) || label === "General") {
    const group = nav.getByRole("button", {
      name: label === "General" ? "Settings" : "Inventory",
      exact: true,
    });
    await expect(group).toBeVisible();
    if ((await group.getAttribute("aria-expanded")) === "false") await group.click();
  }
  await link.click();
  if (width === 390) await page.keyboard.press("Escape");
  const suffix = (
    {
      "Stock ledger": "/inventory",
      "Reorder queue": "/inventory/reorder",
      "Purchase orders": "/inventory/purchase-orders",
      Products: "/products",
      Dashboard: "",
      General: "/settings",
    } as Record<string, string>
  )[label];

  expect(new URL(page.url()).hash).toBe("#/template-preview/manifest" + suffix + query);
}
function rowForSku(page: Page, sku: string) {
  return page
    .getByRole("row")
    .filter({ has: page.getByRole("button", { name: `Open actions for ${sku}`, exact: true }) });
}
async function rowAction(page: Page, row: Locator, label: string) {
  await row.getByRole("button", { name: /^Open actions for / }).click();
  await page.getByRole("menuitem", { name: label, exact: true }).click();
}
const onHand = async (row: Locator) =>
  Number((await row.getByRole("cell").nth(3).innerText()).replaceAll(",", ""));

for (const [foundation, prefix] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [1440, 390]) {
    test(`Manifest inventory ${foundation} ${width} adjusts and transfers real available stock with movement history`, async ({
      page,
    }, info) => {
      await enter(page, prefix, width);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      const ledger = page.getByRole("region", { name: "Stock ledger", exact: true });
      await expect(
        ledger.getByRole("region", { name: "Inventory Metrics", exact: true }),
      ).toBeVisible();
      await info.attach("stock-ledger", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await ledger.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("AC-1240");
      const row = rowForSku(page, "AC-1240");
      const before = await onHand(row);
      await rowAction(page, row, "Adjust stock");
      let sheet = page.getByRole("dialog", { name: "Adjust stock", exact: true });
      await sheet.getByRole("textbox", { name: "Quantity", exact: true }).fill("5");
      await sheet
        .getByRole("textbox", { name: "Note (optional)", exact: true })
        .fill("Native local count adjustment");
      await info.attach("adjust-stock", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await sheet.getByRole("button", { name: "Save adjustment", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      await expect(
        row.getByRole("button", { name: "Open actions for AC-1240", exact: true }),
      ).toBeFocused();
      expect(await onHand(row)).toBe(before + 5);
      await rowAction(page, row, "Transfer");
      sheet = page.getByRole("dialog", { name: "Transfer stock", exact: true });
      await sheet.getByRole("combobox", { name: "To", exact: true }).click();
      await page.getByRole("option", { name: "City shop", exact: true }).click();
      await sheet.getByRole("textbox", { name: "Units", exact: true }).fill("2");
      await sheet.getByRole("button", { name: "Transfer stock", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      expect(await onHand(row)).toBe(before + 5);
      await rowAction(page, row, "View ledger");
      sheet = page.getByRole("dialog", { name: "Merino Ribbed Beanie", exact: true });
      await expect(sheet).toContainText("Native local count adjustment");
      await expect(sheet).toContainText("Transferred 2 units to City shop");
      await expect
        .poll(async () => {
          const geometry = (await sheet.boundingBox())!;
          return geometry.x >= 0 && geometry.x + geometry.width <= width;
        })
        .toBe(true);
      await info.attach("movement-ledger", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await page.keyboard.press("Escape");
      await expect(sheet).toHaveCount(0);
      await expect(
        row.getByRole("button", { name: "Open actions for AC-1240", exact: true }),
      ).toBeFocused();
    });

    test(`Manifest inventory ${foundation} ${width} creates a draft, receives it once and keeps the shared SKU ledger across routes`, async ({
      page,
    }, info) => {
      await enter(page, prefix, width);
      const ledger = page.getByRole("region", { name: "Stock ledger", exact: true });
      await ledger.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("AC-1240");
      let row = rowForSku(page, "AC-1240");
      const before = await onHand(row);
      await rowAction(page, row, "Create PO");
      const sheet = page.getByRole("dialog", { name: "Create purchase order", exact: true });
      await sheet.getByRole("textbox", { name: /^Order quantity for / }).fill("7");
      await sheet.getByRole("combobox", { name: "Receive into", exact: true }).click();
      await page.getByRole("option", { name: "East depot", exact: true }).click();
      await sheet.getByLabel("Expected delivery", { exact: true }).fill("2026-12-05");
      await sheet
        .getByRole("textbox", { name: "Note", exact: true })
        .fill("Native local procurement");
      await info.attach("create-po", { body: await page.screenshot(), contentType: "image/png" });
      await sheet.getByRole("button", { name: "Create draft PO", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      expect(await onHand(row)).toBe(before);
      await navigate(page, width, "Purchase orders");
      const orders = page.getByRole("region", { name: "Purchase orders", exact: true });
      await orders
        .getByRole("textbox", { name: "Search purchase orders", exact: true })
        .fill("PO-ML-4101");
      const po = orders.getByRole("row").filter({ hasText: "PO-ML-4101" });
      await expect(po).toContainText("Draft");
      await expect(po).toContainText("7 units");
      await expect(po).toContainText("$84.00");
      await expect(po).toContainText("East depot");
      await info.attach("purchase-orders", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await rowAction(page, po, "Receive");
      const confirmation = page.getByRole("alertdialog", {
        name: "Receive PO-ML-4101?",
        exact: true,
      });
      await expect(confirmation).toContainText("7 units to East depot");
      await confirmation.getByRole("button", { name: "Receive stock", exact: true }).click();
      await expect(confirmation).toHaveCount(0);
      await expect(po).toContainText("Received");
      await expect(po.getByRole("button", { name: /^Open actions for / })).toHaveCount(0);
      await navigate(page, width, "Stock ledger");
      await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("AC-1240");
      row = rowForSku(page, "AC-1240");
      expect(await onHand(row)).toBe(before + 7);
      await rowAction(page, row, "View ledger");
      await expect(page.getByRole("dialog")).toContainText("Received 7 units on PO-ML-4101");
      await page.keyboard.press("Escape");
      await navigate(page, width, "Purchase orders");
      await page
        .getByRole("textbox", { name: "Search purchase orders", exact: true })
        .fill("PO-ML-4101");
      await expect(page.getByRole("row").filter({ hasText: "PO-ML-4101" })).toContainText(
        "Received",
      );
    });

    test(`Manifest inventory ${foundation} ${width} filters, sorts, paginates, exports and cancels with native focus`, async ({
      page,
    }, info) => {
      await enter(page, prefix, width);
      const ledger = page.getByRole("region", { name: "Stock ledger", exact: true });
      await ledger.getByRole("combobox", { name: "Category", exact: true }).click();
      await page.getByRole("option", { name: "Bags", exact: true }).click();
      await expect(ledger.locator("tbody tr")).toHaveCount(5);
      await ledger.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: "Boreal Supply", exact: true }).click();
      await expect(ledger.getByRole("button", { name: /^Open actions for / })).toHaveCount(0);
      await ledger.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: "Supplier", exact: true }).click();
      await ledger.getByRole("combobox", { name: "Category", exact: true }).click();
      await page.getByRole("option", { name: "Category", exact: true }).click();
      await ledger.getByRole("button", { name: "On hand", exact: true }).click();
      await expect(
        ledger.getByRole("columnheader", { name: "On hand", exact: true }),
      ).toHaveAttribute("aria-sort", "ascending");
      const values = await ledger
        .locator("tbody tr")
        .evaluateAll((rows) => rows.map((row) => Number(row.children[3].textContent)));
      expect(values).toEqual([...values].sort((a, b) => a - b));
      await ledger.getByRole("button", { name: "Go to next page", exact: true }).click();
      await expect(ledger.locator('[data-slot="data-grid-pagination"]')).toContainText("of 70");
      await ledger.getByRole("combobox", { name: "Rows per page", exact: true }).click();
      await page.getByRole("option", { name: "10", exact: true }).click();
      await expect(ledger.getByRole("combobox", { name: "Rows per page", exact: true })).toHaveText(
        "10",
      );
      await expect(ledger.locator('[data-slot="data-grid-pagination"]')).not.toContainText(
        /NaN|Infinity/,
      );
      await navigate(page, width, "Reorder queue");
      const queue = page.getByRole("region", { name: "Reorder queue", exact: true });
      await expect(
        queue.getByRole("columnheader", { name: "Suggested PO", exact: true }),
      ).toBeVisible();
      await info.attach("reorder-queue", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      const downloading = page.waitForEvent("download");
      await queue.getByRole("button", { name: "Export", exact: true }).click();
      const file = await downloading;
      const csv = await readFile((await file.path())!, "utf8");
      expect(csv).toContain('"Available","Reorder point","Deficit","Suggested PO"');
      expect(csv).toContain("FW-1122");
      expect(csv.endsWith("\r\n")).toBe(true);
      if (width === 390) {
        const viewport = queue.locator(
          '[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]',
        );
        await viewport.hover();
        await page.mouse.wheel(650, 0);
        await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
      }
      await navigate(page, width, "Purchase orders");
      const orders = page.getByRole("region", { name: "Purchase orders", exact: true });
      const search = orders.getByRole("textbox", { name: "Search purchase orders", exact: true });
      await search.fill("PO-ML-4001");
      await orders.getByRole("combobox", { name: "Purchase order status", exact: true }).click();
      await page.getByRole("option", { name: "Draft", exact: true }).click();
      await rowAction(page, orders.getByRole("row").filter({ hasText: "PO-ML-4001" }), "Cancel");
      await expect(orders.getByRole("row").filter({ hasText: "PO-ML-4001" })).toHaveCount(0);
      await expect(search).toBeFocused();
      await orders.getByRole("combobox", { name: "Purchase order status", exact: true }).click();
      await page.getByRole("option", { name: "All statuses", exact: true }).click();
      await expect(orders.getByRole("row").filter({ hasText: "PO-ML-4001" })).toContainText(
        "Cancelled",
      );
    });
    test(`Manifest inventory ${foundation} ${width} edits reorder policy and splits a multi-supplier draft without changing stock`, async ({
      page,
    }, info) => {
      await enter(page, prefix, width);
      const search = page.getByRole("textbox", { name: "Search SKUs", exact: true });
      await search.fill("AC-1240");
      const beanie = rowForSku(page, "AC-1240");
      const before = await onHand(beanie);
      await rowAction(page, beanie, "Edit item");
      let sheet = page.getByRole("dialog", { name: "Edit item", exact: true });
      await sheet.getByRole("combobox", { name: "Supplier", exact: true }).click();
      await page.getByRole("option", { name: "Fieldstone Partners", exact: true }).click();
      await sheet.getByRole("textbox", { name: "Reorder point", exact: true }).fill("77");
      await sheet.getByRole("textbox", { name: "Safety stock", exact: true }).fill("14");
      await sheet.getByRole("textbox", { name: "Unit cost", exact: true }).fill("12.34");
      await info.attach("edit-item", { body: await page.screenshot(), contentType: "image/png" });
      await sheet.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      expect(await onHand(beanie)).toBe(before);
      await expect(beanie.getByRole("cell").nth(6)).toHaveText("77");
      await beanie.getByRole("checkbox").check();
      await search.fill("CW-001");
      await rowForSku(page, "CW-001").getByRole("checkbox").check();
      await expect(page.getByText("2 SKUs selected", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Create PO", exact: true }).click();
      sheet = page.getByRole("dialog", { name: "Create purchase order", exact: true });
      await expect(sheet).toContainText("2 SKUs · 2 suppliers");
      await sheet
        .getByRole("textbox", {
          name: "Order quantity for Merino Ribbed Beanie · AC-1240",
          exact: true,
        })
        .fill("3");
      await sheet
        .getByRole("textbox", {
          name: "Order quantity for Canvas Weekender · CW-001",
          exact: true,
        })
        .fill("4");
      await info.attach("split-supplier-po", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await sheet.getByRole("button", { name: "Create draft PO", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      await navigate(page, width, "Purchase orders");
      await page
        .getByRole("textbox", { name: "Search purchase orders", exact: true })
        .fill("PO-ML-410");
      const orders = page.getByRole("region", { name: "Purchase orders", exact: true });
      await expect(orders.locator("tbody tr")).toHaveCount(2);
      const first = orders.getByRole("row").filter({ hasText: "PO-ML-4101" });
      const second = orders.getByRole("row").filter({ hasText: "PO-ML-4102" });
      await expect(first).toContainText("Fieldstone Partners");
      await expect(first).toContainText("$37.02");
      await expect(first).toContainText("3 units");
      await expect(second).toContainText("Field Supply");
      await expect(second).toContainText("$272.00");
      await expect(second).toContainText("4 units");
      await navigate(page, width, "Stock ledger");
      await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("AC-1240");
      expect(await onHand(rowForSku(page, "AC-1240"))).toBe(before);
      await navigate(page, width, "Reorder queue");
      await page
        .getByRole("textbox", { name: "Search reorder queue", exact: true })
        .fill("AC-1240");
      await expect(rowForSku(page, "AC-1240")).toContainText("Fieldstone Partners");
      await expect(rowForSku(page, "AC-1240").getByRole("cell").nth(3)).toHaveText("77");
    });
    test(`Manifest inventory ${foundation} ${width} creates a real catalog variant that appears in the stock ledger`, async ({
      page,
    }) => {
      await enter(page, prefix, width);
      await navigate(page, width, "Products");
      await page.getByRole("button", { name: "New product", exact: true }).click();
      await page.getByRole("textbox", { name: "Title", exact: true }).fill("Native local pouch");
      await page.getByRole("button", { name: "Add variant", exact: true }).click();
      await page.getByRole("textbox", { name: "Variant 1 sku", exact: true }).fill("ML-NATIVE-1");
      await page.getByRole("spinbutton", { name: "Variant 1 price", exact: true }).fill("20");
      await page.getByRole("spinbutton", { name: "Variant 1 inventory", exact: true }).fill("6");
      await page.getByRole("button", { name: "Create product", exact: true }).click();
      const catalog = page
        .getByRole("row")
        .filter({ has: page.getByRole("button", { name: /^Native local pouch/ }) });
      await expect(catalog).toContainText("6 in stock");
      await navigate(page, width, "Stock ledger");
      await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("ML-NATIVE-1");
      expect(await onHand(rowForSku(page, "ML-NATIVE-1"))).toBe(6);
      await navigate(page, width, "Dashboard");
      const featured = page
        .getByRole("row")
        .filter({ has: page.getByRole("button", { name: /^Native local pouch/ }) });
      await expect(featured.getByRole("cell").nth(3)).toHaveText("6");
    });

    test(`Manifest inventory ${foundation} ${width} edits an existing catalog variant and restocks ten through Dashboard`, async ({
      page,
    }) => {
      await enter(page, prefix, width);
      await navigate(page, width, "Products");
      await page.getByRole("button", { name: /^Canvas Weekender/ }).click();
      await expect(
        page.getByRole("spinbutton", { name: "Variant 1 inventory", exact: true }),
      ).toHaveValue("120");
      await page.getByRole("spinbutton", { name: "Variant 1 inventory", exact: true }).fill("135");
      await page.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(
        page
          .getByRole("row")
          .filter({ has: page.getByRole("button", { name: /^Canvas Weekender/ }) }),
      ).toContainText("135 in stock");
      await navigate(page, width, "Dashboard");
      const featured = page
        .getByRole("row")
        .filter({ has: page.getByRole("button", { name: /^Canvas Weekender/ }) });
      await expect(featured.getByRole("cell").nth(3)).toHaveText("135");
      await featured.getByRole("button", { name: /^Canvas Weekender/ }).click();
      const detail = page.getByRole("dialog", { name: "Canvas Weekender", exact: true });
      await detail.getByRole("button", { name: "Restock 10 units", exact: true }).click();
      await expect(detail).toContainText("145 in stock");
      await page.keyboard.press("Escape");
      await navigate(page, width, "Stock ledger");
      await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("CW-001");
      expect(await onHand(rowForSku(page, "CW-001"))).toBe(145);
      await navigate(page, width, "Products");
      await expect(
        page
          .getByRole("row")
          .filter({ has: page.getByRole("button", { name: /^Canvas Weekender/ }) }),
      ).toContainText("145 in stock");
    });

    test(`Manifest inventory ${foundation} ${width} receives catalog stock into every reader and keeps demo actions unavailable`, async ({
      page,
    }) => {
      await enter(page, prefix, width);
      await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("CW-001");
      let row = rowForSku(page, "CW-001");
      expect(await onHand(row)).toBe(120);
      await rowAction(page, row, "Create PO");
      const sheet = page.getByRole("dialog", { name: "Create purchase order", exact: true });
      await sheet.getByRole("textbox", { name: /^Order quantity for / }).fill("4");
      await sheet.getByRole("button", { name: "Create draft PO", exact: true }).click();
      await expect(sheet).toHaveCount(0);
      await navigate(page, width, "Purchase orders");
      await page
        .getByRole("textbox", { name: "Search purchase orders", exact: true })
        .fill("PO-ML-4101");
      row = page.getByRole("row").filter({ hasText: "PO-ML-4101" });
      await expect(row).toContainText("$272.00");
      await rowAction(page, row, "Receive");
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Receive stock", exact: true })
        .click();
      await expect(page.getByRole("alertdialog")).toHaveCount(0);
      await navigate(page, width, "Products");
      await expect(
        page
          .getByRole("row")
          .filter({ has: page.getByRole("button", { name: /^Canvas Weekender/ }) }),
      ).toContainText("124 in stock");
      await page.getByRole("button", { name: /^Canvas Weekender/ }).click();
      await expect(
        page.getByRole("spinbutton", { name: "Variant 1 inventory", exact: true }),
      ).toHaveValue("124");
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      await navigate(page, width, "Dashboard");
      const featured = page
        .getByRole("row")
        .filter({ has: page.getByRole("button", { name: /^Canvas Weekender/ }) });
      await expect(featured.getByRole("cell").nth(3)).toHaveText("124");
      await navigate(page, width, "General");
      await expect(page.getByRole("heading", { name: "General", exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Load demo data", exact: true })).toHaveCount(
        0,
      );
      await expect(page.getByText("Demo data", { exact: true })).toHaveCount(0);
    });
  }
}
