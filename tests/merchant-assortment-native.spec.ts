import { expect as baseExpect, test, type Locator, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { createMerchantInventoryBook } from "../src/templates/business/merchant-inventory-model.ts";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });
const original = createMerchantInventoryBook();

async function open(
  page: Page,
  baseURL: string | undefined,
  primitive: "radix" | "base",
  width: number,
  path: "lines" | "mix",
  extra = "",
) {
  if (!baseURL) throw new Error("A frozen Merchant preview is required");
  const origin = new URL("./", baseURL);
  if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
  const entry = new URL(primitive === "base" ? "base/" : "./", origin);
  const query = new URLSearchParams({
    preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
    ...(path === "lines" ? { category: "coffee", period: "4" } : {}),
  });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(`${entry}#/template-preview/merchant/assortment/${path}?${query}${extra}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", "nova");
  const root = page.locator(`[data-merchant-assortment="${path}"]`);
  await expect(
    root.getByRole("heading", { name: path === "lines" ? "Line KPIs" : "Stock Mix", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return root;
}

async function download(page: Page, button: Locator) {
  const waiting = page.waitForEvent("download");
  await button.click();
  const path = await (await waiting).path();
  if (!path) throw new Error("Native download is required");
  return readFile(path, "utf8");
}

function csv(text: string) {
  const rows: string[][] = [];
  let row: string[] = [],
    value = "",
    quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        value += '"';
        index++;
      } else quoted = !quoted;
    } else if (!quoted && char === ",") {
      row.push(value);
      value = "";
    } else if (!quoted && char === "\n") {
      row.push(value.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      value = "";
    } else value += char;
  }
  expect(quoted).toBe(false);
  if (row.length || value) {
    row.push(value);
    rows.push(row);
  }
  return rows;
}

function inspectSales(text: string, period: "4w" | "prior4w") {
  const [header, ...rows] = csv(text);
  expect(rows.length).toBe(original.skus.filter((sku) => sku.category === "Coffee").length);
  for (const row of rows) {
    const record = Object.fromEntries(header.map((name, index) => [name, row[index]]));
    const sku = original.skus.find((sku) => sku.sku === record.SKU)!;
    expect(sku.category).toBe("Coffee");
    const units = period === "4w" ? sku.salesUnits28 : sku.salesUnitsPrior28;
    expect(record.Period).toBe(period);
    expect(record.Units).toBe(String(units));
    expect(record["Sales value USD"]).toBe(((units * sku.unitPriceCents) / 100).toFixed(2));
    expect(record["Profit USD"]).toBe(
      ((units * (sku.unitPriceCents - sku.unitCostCents)) / 100).toFixed(2),
    );
  }
}

async function navigateOrders(page: Page, width: number) {
  if (width === 390)
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
  const buying = page.getByRole("button", { name: "Buying", exact: true });
  if ((await buying.getAttribute("aria-expanded")) !== "true") await buying.click();
  await page.getByRole("link", { name: "Orders", exact: true }).click();
  const orders = page.getByRole("region", { name: "Purchase orders", exact: true });
  await expect(orders).toBeVisible();
  return orders;
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Merchant assortment ${primitive} ${width}px Lines honors real deep links, counts, guardrails and shared SKU creation`, async ({
      page,
      baseURL,
    }, info) => {
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type()))
          faults.push(message.type() + ": " + message.text());
      });
      const root = await open(page, baseURL, primitive, width, "lines");
      const coffee = original.skus.filter((sku) => sku.category === "Coffee");
      expect(
        await root
          .locator("tbody tr[data-row-id]")
          .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-row-id"))),
      ).toEqual(coffee.map((sku) => sku.id));
      for (const sku of coffee)
        await expect(
          root.locator(`tr[data-row-id="${sku.id}"] [data-value]`).first(),
        ).toHaveAttribute("data-value", String(sku.salesUnits28 * sku.unitPriceCents));
      await page.screenshot({ path: info.outputPath("merchant-lines-current.png") });
      const currentCsv = await download(
        page,
        root.getByRole("button", { name: "Export lines CSV", exact: true }),
      );
      inspectSales(currentCsv, "4w");
      await root.getByRole("button", { name: "Prior 4W", exact: true }).click();
      await expect(page).toHaveURL(/period=prior4w/);
      for (const sku of coffee)
        await expect(
          root.locator(`tr[data-row-id="${sku.id}"] [data-value]`).first(),
        ).toHaveAttribute("data-value", String(sku.salesUnitsPrior28 * sku.unitPriceCents));
      const priorCsv = await download(
        page,
        root.getByRole("button", { name: "Export lines CSV", exact: true }),
      );
      inspectSales(priorCsv, "prior4w");
      await page.goBack();
      await expect(root.getByRole("button", { name: "4W", exact: true })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(
        await download(page, root.getByRole("button", { name: "Export lines CSV", exact: true })),
      ).toBe(currentCsv);

      const first = coffee[0];
      const status = root.locator(`tr[data-row-id="${first.id}"] .merchant-kpi-status`);
      const originalStatus = (await status.getAttribute("aria-label"))!;
      const guardrail = root.getByRole("button", { name: "Guardrails", exact: true });
      await guardrail.click();
      await page.getByLabel("Weekly sales target", { exact: true }).fill("100000");
      await page.keyboard.press("Tab");
      await expect(status).not.toHaveAttribute("aria-label", originalStatus);
      await page.getByRole("button", { name: "Reset guardrails", exact: true }).click();
      await expect(status).toHaveAttribute("aria-label", originalStatus);
      await page.keyboard.press("Escape");
      await expect(guardrail).toBeFocused();
      await root.getByRole("button", { name: "Submit review", exact: true }).click();
      const review = page.getByRole("dialog", { name: "Submit assortment review", exact: true });
      await expect(review).toBeVisible();
      await review.getByRole("button", { name: "Submit Review", exact: true }).click();
      await expect(review).toBeHidden();
      const saved = root.getByRole("region", { name: "Saved assortment review", exact: true });
      await expect(saved).toBeVisible();
      await root.getByRole("button", { name: "Prior 4W", exact: true }).click();
      expect(
        await download(
          page,
          saved.getByRole("button", { name: "Download review snapshot", exact: true }),
        ),
      ).toBe(currentCsv);
      await root.getByRole("button", { name: "4W", exact: true }).click();

      const add = root.getByRole("button", { name: "Add Line", exact: true });
      await add.click();
      const editor = page.getByRole("dialog", { name: "New Line", exact: true });
      await expect(editor).toBeVisible();
      await editor.getByLabel("Name", { exact: true }).fill("Cancelled assortment line");
      await editor.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(editor).toBeHidden();
      await expect(add).toBeFocused();
      await add.click();
      const name = `Native assortment ${primitive} ${width}`;
      await editor.getByLabel("Name", { exact: true }).fill(name);
      await editor.getByLabel("List Price", { exact: true }).fill("25.00");
      await editor.getByLabel("List Price", { exact: true }).press("Tab");
      await editor.getByLabel("Unit Cost", { exact: true }).fill("12.50");
      await editor.getByLabel("Unit Cost", { exact: true }).press("Tab");
      await editor.getByRole("button", { name: "Create Line", exact: true }).click();
      await expect(editor).toBeHidden();
      await root.getByPlaceholder("Search lines").fill(name);
      await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
      await expect(
        root.getByRole("button", { name: new RegExp(`^KPI status for ${name}: No Sales`) }),
      ).toBeVisible();
      await expect(root.locator("tbody [data-value]").first()).toHaveAttribute("data-value", "0");
      await page.screenshot({ path: info.outputPath("merchant-lines-new-shared-sku.png") });
      await root.getByRole("button", { name: `Open ${name}`, exact: true }).click();
      const sheet = page.getByRole("dialog", { name, exact: true });
      await expect(sheet).toBeVisible();
      await sheet.getByRole("link", { name: "Open inventory", exact: true }).click();
      const inventory = page.locator("[data-merchant-inventory]");
      await expect(inventory).toBeVisible();
      const stockCsv = csv(
        await download(page, inventory.getByRole("button", { name: "Export", exact: true })),
      );
      expect(stockCsv.length - 1).toBe(original.skus.length + 1);
      expect(stockCsv.filter((row) => row[1] === name)).toHaveLength(1);
      expect(stockCsv.some((row) => row[1] === "Cancelled assortment line")).toBe(false);
      const createdValues = stockCsv.find((row) => row[1] === name)!;
      const createdRecord = Object.fromEntries(
        stockCsv[0].map((column, index) => [column, createdValues[index]]),
      );
      expect(createdRecord["Unit cost (USD)"]).toBe("12.50");
      expect(createdRecord["Unit price (USD)"]).toBe("25.00");
      await info.attach("merchant-lines-independent-proof", {
        body: JSON.stringify({
          currentCsv,
          priorCsv,
          created: stockCsv.find((row) => row[1] === name),
          faults,
        }),
        contentType: "application/json",
      });
      expect(faults).toEqual([]);
    });

    test(`Merchant assortment ${primitive} ${width}px Mix preserves draft rules and submits real supplier purchase orders`, async ({
      page,
      baseURL,
    }, info) => {
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type()))
          faults.push(message.type() + ": " + message.text());
      });
      const root = await open(page, baseURL, primitive, width, "mix");
      await expect(root.locator('tbody tr[data-row-id="share"]')).toBeVisible();
      await page.screenshot({ path: info.outputPath("merchant-mix-initial.png") });
      const target = root.getByLabel("Coffee target share", { exact: true });
      await target.fill("0");
      await target.press("Tab");
      await expect(root.getByRole("alert")).toContainText("100%");
      await expect(
        root.getByRole("button", { name: /^Stage \d+ replenishment lines$/ }),
      ).toBeDisabled();
      await root.getByRole("combobox", { name: "Plan", exact: true }).click();
      await page.getByRole("option", { name: "Balanced", exact: true }).click();
      await expect(root.getByRole("alert")).toHaveCount(0);
      const stage = root.getByRole("button", { name: /^Stage \d+ replenishment lines$/ });
      await expect(stage).toBeEnabled();
      await stage.click();
      const staged = root.getByRole("region", { name: "Staged purchase lines", exact: true });
      await expect(staged).toBeVisible();
      const items = await staged.locator("li").evaluateAll((nodes) =>
        nodes.map((node) => ({
          name: node.querySelector("span")?.textContent,
          units: Number(node.querySelector("span:last-child")?.textContent?.replace(/\D/g, "")),
        })),
      );
      expect(items.length).toBeGreaterThan(0);
      const lines = items.map((item) => ({
        sku: original.skus.find((sku) => sku.name === item.name)!,
        units: item.units,
      }));
      expect(
        lines.every((line) => !!line.sku && Number.isSafeInteger(line.units) && line.units > 0),
      ).toBe(true);
      expect(new Set(lines.map((line) => line.sku.id)).size).toBe(lines.length);
      const amount = lines.reduce((sum, line) => sum + line.units * line.sku.unitCostCents, 0);
      const suppliers = new Set(
        lines.map(
          (line) =>
            original.suppliers.find((supplier) => supplier.id === line.sku.supplierId)!.name,
        ),
      );
      await page.screenshot({ path: info.outputPath("merchant-mix-staged.png") });
      await root.getByRole("button", { name: "Submit Orders", exact: true }).click();
      await expect(
        root.getByRole("region", { name: "Staged purchase lines", exact: true }),
      ).toHaveCount(0);
      await expect(root.locator("p[role=status].merchant-assortment-note")).toContainText(
        "submitted to purchase orders",
      );
      const orders = await navigateOrders(page, width);
      const compactSearch = !(await orders
        .getByRole("searchbox", { name: "Search orders", exact: true })
        .isVisible());
      if (compactSearch)
        await orders.getByRole("button", { name: "Search orders", exact: true }).click();
      await page
        .getByRole("searchbox", { name: "Search orders", exact: true })
        .fill("Assortment mix replenishment");
      if (compactSearch) await page.keyboard.press("Escape");
      const orderCsv = csv(
        await download(page, orders.getByRole("button", { name: "Export orders", exact: true })),
      );
      const header = orderCsv.shift()!;
      const exportedOrders = orderCsv.map((row) =>
        Object.fromEntries(header.map((name, index) => [name, row[index]])),
      );
      expect(exportedOrders.length).toBe(suppliers.size);
      expect(new Set(exportedOrders.map((order) => order.Supplier))).toEqual(suppliers);
      expect(
        exportedOrders.every(
          (order) =>
            order.Description === "Assortment mix replenishment" &&
            order.Status === "Sent" &&
            order["Received cents"] === "0",
        ),
      ).toBe(true);
      expect(exportedOrders.reduce((sum, order) => sum + Number(order["Total cents"]), 0)).toBe(
        amount,
      );
      expect(
        exportedOrders.reduce((sum, order) => sum + Number(order["Outstanding cents"]), 0),
      ).toBe(amount);
      await page
        .locator(".merchant-breadcrumb")
        .getByRole("link", { name: "Home", exact: true })
        .click();
      const inventory = page.locator("[data-merchant-inventory]");
      await expect(inventory).toBeVisible();
      const stockCsv = csv(
        await download(page, inventory.getByRole("button", { name: "Export", exact: true })),
      );
      const stockHeader = stockCsv.shift()!;
      for (const row of stockCsv) {
        const record = Object.fromEntries(stockHeader.map((name, index) => [name, row[index]]));
        expect(Number(record["On hand"])).toBe(
          original.skus.find((sku) => sku.sku === record.SKU)!.onHand,
        );
      }
      await info.attach("merchant-mix-real-po-proof", {
        body: JSON.stringify({
          items,
          amount,
          suppliers: [...suppliers],
          exportedOrders,
          stockCsv,
          faults,
        }),
        contentType: "application/json",
      });
      expect(faults).toEqual([]);
    });
  }
}
