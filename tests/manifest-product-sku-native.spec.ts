import { expect, test, type Locator, type Page } from "@playwright/test";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ actionTimeout: 5000, trace: "on" });
const faults = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  page.setDefaultTimeout(5000);
  const errors: string[] = [];
  faults.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});
test.afterEach(async ({ page }, info) => {
  await info.attach("runtime-faults", {
    body: JSON.stringify(faults.get(page)),
    contentType: "application/json",
  });
  expect(faults.get(page)).toEqual([]);
});

async function enter(page: Page, prefix: string) {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(prefix + "#/template-preview/manifest");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByRole("link", { name: "New product", exact: true })).toBeVisible();
}

async function navigate(page: Page, label: string) {
  const navigation = page.locator(".surge-native-navigation:visible");
  if (["Stock ledger", "Purchase orders"].includes(label)) {
    const group = navigation.getByRole("button", { name: "Inventory", exact: true });
    if ((await group.getAttribute("aria-expanded")) === "false") await group.click();
  }
  await navigation.getByRole("link", { name: label, exact: true }).click();
}

function productRow(page: Page, name: string) {
  return page
    .getByRole("row")
    .filter({ has: page.getByRole("button", { name: new RegExp("^" + name) }) });
}

function stockRow(page: Page, sku: string) {
  return page
    .getByRole("row")
    .filter({ has: page.getByRole("button", { name: `Open actions for ${sku}`, exact: true }) });
}

async function onHand(row: Locator) {
  return Number((await row.getByRole("cell").nth(3).innerText()).replaceAll(",", ""));
}

async function rowAction(page: Page, row: Locator, name: string) {
  await row.getByRole("button", { name: /^Open actions for / }).click();
  await page.getByRole("menuitem", { name, exact: true }).click();
}

async function createJacket(page: Page, units: number) {
  await page.getByRole("link", { name: "New product", exact: true }).click();
  await page.getByRole("textbox", { name: "Title", exact: true }).fill("Reference review jacket");
  await page.getByRole("button", { name: "Add variant", exact: true }).click();
  await page.getByRole("textbox", { name: "Variant 1 color" }).fill("Navy");
  await page.getByRole("spinbutton", { name: "Variant 1 price" }).fill("149");
  await page.getByRole("spinbutton", { name: "Variant 1 inventory" }).fill(String(units));
  await page.getByRole("button", { name: "Create product", exact: true }).click();
  const row = productRow(page, "Reference review jacket");
  await expect(row).toContainText(`${units} in stock`);
  await expect(row).toContainText("$149");
  await row.getByRole("button", { name: /^Reference review jacket/ }).click();
  const sku = await page.getByRole("textbox", { name: "Variant 1 sku", exact: true }).inputValue();
  expect(sku.trim()).not.toBe("");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  return sku;
}

async function draftForSku(page: Page, sku: string) {
  await navigate(page, "Stock ledger");
  await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill(sku);
  await rowAction(page, stockRow(page, sku), "Create PO");
  const po = page.getByRole("dialog", { name: "Create purchase order", exact: true });
  await po.getByRole("textbox", { name: /^Order quantity for / }).fill("3");
  await po.getByRole("button", { name: "Create draft PO", exact: true }).click();
  await expect(po).toHaveCount(0);
}

async function receiveDraft(page: Page) {
  await navigate(page, "Purchase orders");
  await page
    .getByRole("textbox", { name: "Search purchase orders", exact: true })
    .fill("PO-ML-4101");
  const order = page.getByRole("row").filter({ hasText: "PO-ML-4101" });
  await expect(order).toContainText("3 units");
  await rowAction(page, order, "Receive");
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Receive stock", exact: true })
    .click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(order).toContainText("Received");
}

async function createIdentityOrder(page: Page) {
  await page.getByRole("link", { name: "New product", exact: true }).click();
  await page.getByRole("textbox", { name: "Title", exact: true }).fill("Local identity jacket");
  for (const [index, sku, units] of [
    [1, "IDENTITY-A", 4],
    [2, "IDENTITY-B", 7],
  ] as const) {
    await page.getByRole("button", { name: "Add variant", exact: true }).click();
    await page.getByRole("textbox", { name: `Variant ${index} sku`, exact: true }).fill(sku);
    await page.getByRole("spinbutton", { name: `Variant ${index} price`, exact: true }).fill("25");
    await page
      .getByRole("spinbutton", { name: `Variant ${index} inventory`, exact: true })
      .fill(String(units));
  }
  await page.getByRole("button", { name: "Create product", exact: true }).click();
  await expect(productRow(page, "Local identity jacket")).toContainText("11 in stock");
  await draftForSku(page, "IDENTITY-A");
}

async function replaceA(page: Page) {
  await navigate(page, "Products");
  await productRow(page, "Local identity jacket")
    .getByRole("button", { name: /^Local identity jacket/ })
    .click();
  await page.getByRole("button", { name: "Remove variant 1", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Variant 1 sku", exact: true })).toHaveValue(
    "IDENTITY-B",
  );
  await page.getByRole("button", { name: "Add variant", exact: true }).click();
  await page.getByRole("textbox", { name: "Variant 2 color", exact: true }).fill("Green");
  await page.getByRole("spinbutton", { name: "Variant 2 price", exact: true }).fill("25");
  await page.getByRole("spinbutton", { name: "Variant 2 inventory", exact: true }).fill("2");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
}

for (const [foundation, prefix] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  test(`Manifest optional SKU ${foundation} preserves an open PO through SKU clearing and receipt`, async ({
    page,
  }, info) => {
    await enter(page, prefix);
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
    const sku = await createJacket(page, 7);
    await draftForSku(page, sku);
    expect(await onHand(stockRow(page, sku))).toBe(7);
    await navigate(page, "Products");
    await productRow(page, "Reference review jacket")
      .getByRole("button", { name: /^Reference review jacket/ })
      .click();
    await page.getByRole("textbox", { name: "Variant 1 sku", exact: true }).fill(" ");
    await page.getByRole("spinbutton", { name: "Variant 1 inventory", exact: true }).fill("9");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(productRow(page, "Reference review jacket")).toContainText("9 in stock");
    await receiveDraft(page);
    await navigate(page, "Products");
    await expect(productRow(page, "Reference review jacket")).toContainText("12 in stock");
    await productRow(page, "Reference review jacket")
      .getByRole("button", { name: /^Reference review jacket/ })
      .click();
    await expect(page.getByRole("textbox", { name: "Variant 1 sku", exact: true })).toHaveValue(
      sku,
    );
    await expect(
      page.getByRole("spinbutton", { name: "Variant 1 inventory", exact: true }),
    ).toHaveValue("12");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await navigate(page, "Dashboard");
    await expect(productRow(page, "Reference review jacket").getByRole("cell").nth(3)).toHaveText(
      "12",
    );
    await navigate(page, "Stock ledger");
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill(sku);
    await expect(stockRow(page, sku)).toHaveCount(1);
    expect(await onHand(stockRow(page, sku))).toBe(12);
    await page.screenshot({ path: info.outputPath("optional-sku-receipt-ledger.png") });
  });

  test(`Manifest optional SKU ${foundation} rejects explicit collisions and restocks every reader`, async ({
    page,
  }, info) => {
    await enter(page, prefix);
    const sku = await createJacket(page, 12);
    await productRow(page, "Reference review jacket")
      .getByRole("button", { name: /^Reference review jacket/ })
      .click();
    const skuField = page.getByRole("textbox", { name: "Variant 1 sku", exact: true });
    await skuField.fill(" CW-001 ");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(page.getByText("SKU CW-001 is already in use.", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Edit product", exact: true })).toBeVisible();
    await skuField.fill("");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(productRow(page, "Reference review jacket")).toContainText("12 in stock");
    await navigate(page, "Dashboard");
    const featured = productRow(page, "Reference review jacket");
    await expect(featured.getByRole("cell").nth(3)).toHaveText("12");
    await featured.getByRole("button", { name: /^Reference review jacket/ }).click();
    const detail = page.getByRole("dialog", { name: "Reference review jacket", exact: true });
    await detail.getByRole("button", { name: "Restock 10 units", exact: true }).click();
    await expect(detail).toContainText("22 in stock");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(featured.getByRole("cell").nth(3)).toHaveText("22");
    await navigate(page, "Stock ledger");
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill(sku);
    expect(await onHand(stockRow(page, sku))).toBe(22);
    await page.screenshot({ path: info.outputPath("optional-sku-restock-ledger.png") });
    await navigate(page, "Products");
    await expect(productRow(page, "Reference review jacket")).toContainText("22 in stock");
  });

  test(`Manifest ordinary product ${foundation} saves without variants and restocks one canonical item`, async ({
    page,
  }, info) => {
    await enter(page, prefix);
    await page.getByRole("link", { name: "New product", exact: true }).click();
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("Plain local review item");
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await expect(productRow(page, "Plain local review item")).toContainText("0 in stock");
    await expect(productRow(page, "Plain local review item")).toContainText("0 variants");
    await productRow(page, "Plain local review item")
      .getByRole("button", { name: /^Plain local review item/ })
      .click();
    await expect(page.getByRole("textbox", { name: "Variant 1 sku", exact: true })).toHaveCount(0);
    await page
      .getByRole("textbox", { name: "Title", exact: true })
      .fill("Renamed plain local item");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await expect(productRow(page, "Renamed plain local item")).toContainText("0 in stock");
    await navigate(page, "Dashboard");
    await productRow(page, "Renamed plain local item")
      .getByRole("button", { name: /^Renamed plain local item/ })
      .click();
    const detail = page.getByRole("dialog", { name: "Renamed plain local item", exact: true });
    await detail.getByRole("button", { name: "Restock 10 units", exact: true }).click();
    await expect(detail).toContainText("10 in stock");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await navigate(page, "Stock ledger");
    await page
      .getByRole("textbox", { name: "Search SKUs", exact: true })
      .fill("Renamed plain local item");
    const row = page.getByRole("row").filter({ hasText: "Renamed plain local item" });
    await expect(row).toHaveCount(1);
    expect(await onHand(row)).toBe(10);
    await page.screenshot({ path: info.outputPath("ordinary-product-ledger.png") });
    await navigate(page, "Products");
    await expect(productRow(page, "Renamed plain local item")).toContainText("10 in stock");
    await expect(productRow(page, "Renamed plain local item")).toContainText("0 variants");
  });

  test(`Manifest variant replacement ${foundation} rejects deleting an SKU with an open PO`, async ({
    page,
  }) => {
    await enter(page, prefix);
    await createIdentityOrder(page);
    await replaceA(page);
    await expect(
      page.getByText("Cancel open purchase orders before removing their SKU variants.", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Edit product", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(productRow(page, "Local identity jacket")).toContainText("11 in stock");
    await navigate(page, "Stock ledger");
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("IDENTITY-A");
    expect(await onHand(stockRow(page, "IDENTITY-A"))).toBe(4);
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("IDENTITY-B");
    expect(await onHand(stockRow(page, "IDENTITY-B"))).toBe(7);
  });

  test(`Manifest variant replacement ${foundation} retains B and separates a new SKU from received A`, async ({
    page,
  }, info) => {
    await enter(page, prefix);
    await createIdentityOrder(page);
    await receiveDraft(page);
    await navigate(page, "Stock ledger");
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("IDENTITY-A");
    expect(await onHand(stockRow(page, "IDENTITY-A"))).toBe(7);
    await navigate(page, "Products");
    await expect(productRow(page, "Local identity jacket")).toContainText("14 in stock");
    await replaceA(page);
    await expect(productRow(page, "Local identity jacket")).toContainText("9 in stock");
    await productRow(page, "Local identity jacket")
      .getByRole("button", { name: /^Local identity jacket/ })
      .click();
    await expect(page.getByRole("textbox", { name: "Variant 1 sku", exact: true })).toHaveValue(
      "IDENTITY-B",
    );
    const newSku = await page
      .getByRole("textbox", { name: "Variant 2 sku", exact: true })
      .inputValue();
    expect(newSku.trim()).not.toBe("");
    expect(["IDENTITY-A", "IDENTITY-B"]).not.toContain(newSku);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await navigate(page, "Stock ledger");
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill(newSku);
    await expect(stockRow(page, newSku)).toHaveCount(1);
    expect(await onHand(stockRow(page, newSku))).toBe(2);
    await page.screenshot({ path: info.outputPath("replacement-identity-ledger.png") });
    await page.getByRole("textbox", { name: "Search SKUs", exact: true }).fill("IDENTITY-B");
    await expect(stockRow(page, "IDENTITY-B")).toHaveCount(1);
    expect(await onHand(stockRow(page, "IDENTITY-B"))).toBe(7);
  });
}
