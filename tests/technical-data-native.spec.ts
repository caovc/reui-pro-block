import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const titles = {
  "sheet-22": "Data Connection",
  "sheet-23": "New Connection",
  "sheet-24": "Dataset Preview",
};

function button(sheet: Locator, name: string) {
  return sheet.getByRole("button", { name, exact: true });
}

async function openDataSheet(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: keyof typeof titles,
) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width <= 390 ? 844 : 1000 });
  const mount = primitive === "base" ? "./base/" : "./";
  await page.goto(`${mount}#/preview/application/sheet/${id}?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const sheet = page.getByRole("dialog", { name: titles[id], exact: true });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("heading", { name: titles[id], exact: true })).toBeVisible();
  await checkWidth(sheet);
  return sheet;
}

async function checkWidth(sheet: Locator) {
  expect(await sheet.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Data Connection ${primitive} ${width}px updates the selected source and linked tables`, async ({
      page,
    }) => {
      const sheet = await openDataSheet(page, primitive, width, "sheet-22");
      await expect(sheet.getByRole("heading", { name: "checkout-db" })).toBeVisible();
      await expect(
        sheet.getByText("4 of 6 datasets linked", { exact: true }).first(),
      ).toBeVisible();
      await expect(sheet.locator('[data-slot="chart"]')).toBeVisible();
      const sync = button(sheet, "Sync Now");
      await button(sheet, "Pause").click();
      await expect(sync).toBeDisabled();
      await button(sheet, "Resume").click();
      await sheet.getByRole("tab", { name: "Datasets", exact: true }).click();
      const search = sheet.getByRole("textbox", { name: "Search datasets" });
      await search.fill("line_item");
      const linked = sheet.getByRole("switch", { name: "Link public.line_items" });
      await expect(linked).toBeChecked();
      await linked.click();
      await expect(linked).not.toBeChecked();
      await expect(sheet).toContainText("3 of 6 datasets linked");
      await sheet.getByRole("tab", { name: "Overview" }).click();
      await sync.click();
      await expect(sheet.getByText("36,000 rows", { exact: true }).first()).toBeVisible();
      await button(sheet, "Next connection").click();
      await expect(sheet.getByRole("heading", { name: "checkout-db-staging" })).toBeVisible();
      await button(sheet, "Previous connection").click();
      await expect(sheet).toContainText("3 of 6 datasets linked");
      await sheet.getByRole("tab", { name: "Settings" }).click();
      const host = sheet.getByRole("textbox", { name: "Host", exact: true });
      await host.fill("https://wrong.example/");
      await button(sheet, "Save Changes").click();
      await expect(host).toHaveAttribute("aria-invalid", "true");
      await button(sheet, "Discard").click();
      await expect(host).toHaveValue("checkout.demo.internal");
      await host.fill("analytics.bricklane.example");
      await button(sheet, "Save Changes").click();
      await sheet.getByRole("tab", { name: "Overview" }).click();
      await expect(sheet.getByText("analytics.bricklane.example")).toBeVisible();
      await checkWidth(sheet);
    });

    test(`New Connection ${primitive} ${width}px guards tests and selections before creation`, async ({
      page,
    }) => {
      const sheet = await openDataSheet(page, primitive, width, "sheet-23");
      const next = button(sheet, "Continue");
      await expect(next).toBeDisabled();
      const search = sheet.getByRole("textbox", { name: "Search integrations" });
      await search.fill("unavailable connector");
      await expect(sheet.getByText("No matching integrations")).toBeVisible();
      await search.fill("neon");
      await button(sheet, "Neon").click();
      await next.click();
      const name = sheet.getByRole("textbox", { name: "Name", exact: true });
      const host = sheet.getByRole("textbox", { name: "Host", exact: true });
      const check = button(sheet, "Test Connection");
      await expect(next).toBeDisabled();
      await name.fill("Reporting replica");
      await host.fill("malformed");
      await sheet.getByLabel("Password", { exact: true }).fill("demo-only");
      await expect(check).toBeDisabled();
      await host.fill("reporting.bricklane.example");
      await check.click();
      await expect(next).toBeEnabled();
      await name.fill("Reporting replica 2");
      await expect(next).toBeDisabled();
      await expect(sheet.getByRole("tab", { name: "Datasets" })).toBeDisabled();
      await check.click();
      await next.click();
      const create = button(sheet, "Create Connection");
      await button(sheet, "Clear all").click();
      await expect(create).toBeDisabled();
      await sheet.getByRole("checkbox", { name: "public.orders" }).click();
      await create.click();
      await expect(sheet.getByText("Reporting replica 2", { exact: true })).toBeVisible();
      await expect(sheet.getByText("public.orders", { exact: true })).toBeVisible();
      await expect(sheet.locator('input[type="password"]')).toHaveCount(0);
      await checkWidth(sheet);
      await button(sheet, "Done").click();
      await expect(sheet).toBeHidden();
    });

    test(`Dataset Preview ${primitive} ${width}px masks records, resamples and accepts a new column`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const sheet = await openDataSheet(page, primitive, width, "sheet-24");
      const table = sheet.getByRole("table");
      await expect(table.locator("tbody tr")).toHaveCount(8);
      const mask = sheet.getByRole("switch", { name: "Mask PII" });
      await expect(mask).toBeChecked();
      await expect(table).toContainText("m••••@bricklane.example");
      await expect(table).not.toContainText("member100@");
      await mask.click();
      await expect(table).toContainText("member100@bricklane.example");
      await expect(sheet.getByRole("alert")).toContainText("audit");
      await mask.click();
      await button(sheet, "Draw a new sample").click();
      await expect(table).toContainText("row_108");
      await expect(table).not.toContainText("member108@");
      await button(sheet, "Copy preview query").click();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toContain('FROM "charges" LIMIT 8 OFFSET 8');
      const picker = sheet.getByRole("combobox", { name: "Dataset to preview" });
      await picker.click();
      await page.getByRole("option", { name: "refunds", exact: true }).click();
      await sheet.getByLabel("Schema", { exact: true }).click();
      await expect(table).not.toContainText("review_code");
      await button(sheet, "Accept").click();
      await expect(table).toContainText("review_code");
      await button(sheet, "Undo").click();
      await expect(table).not.toContainText("review_code");
      await picker.click();
      await page.getByRole("option", { name: "customers", exact: true }).click();
      await button(sheet, "Link dataset").click();
      await expect(mask).toBeChecked();
      await expect(sheet).toContainText("5 of 6 datasets linked");
      await mask.click();
      await expect(table).toContainText("member100@bricklane.example");
      await button(sheet, "Undo").click();
      await expect(sheet.getByText("Dataset unlinked")).toBeVisible();
      await expect(table).toHaveCount(0);
      await button(sheet, "Link dataset").click();
      await expect(mask).toBeChecked();
      await expect(table).toContainText("m••••@bricklane.example");
      await expect(table).not.toContainText("member100@");
      await checkWidth(sheet);
    });
  }

  test(`Data Connection ${primitive} 320px rotates a failed demo credential and retests`, async ({
    page,
  }) => {
    const sheet = await openDataSheet(page, primitive, 320, "sheet-22");
    await button(sheet, "Previous connection").click();
    await expect(sheet.getByRole("heading", { name: "search-db" })).toBeVisible();
    const settings = sheet.getByRole("tab", { name: "Settings" });
    await settings.click();
    await button(sheet, "Test Connection").click();
    await expect(sheet.getByText("Authentication failed")).toBeVisible();
    await sheet.getByRole("tab", { name: "Overview" }).click();
    await button(sheet, "Rotate").click();
    const confirmation = page.getByRole("dialog", { name: "Rotate credential", exact: true });
    await button(confirmation, "Rotate credential").click();
    await expect(confirmation).toBeHidden();
    await settings.click();
    await button(sheet, "Test Connection").click();
    await expect(sheet.getByText("Connection verified")).toBeVisible();
    await checkWidth(sheet);
  });

  test(`New Connection ${primitive} 320px switches from demo OAuth to password setup`, async ({
    page,
  }) => {
    const sheet = await openDataSheet(page, primitive, 320, "sheet-23");
    await button(sheet, "GitHub").click();
    const next = button(sheet, "Continue");
    await next.click();
    await sheet.getByRole("textbox", { name: "Name", exact: true }).fill("Release activity");
    await expect(button(sheet, "Test Connection")).toBeDisabled();
    await button(sheet, "Authorize GitHub").click();
    await button(sheet, "Test Connection").click();
    await next.click();
    await expect(sheet.getByRole("checkbox", { name: "pull_requests" })).toBeVisible();
    await button(sheet, "Back").click();
    await button(sheet, "Back").click();
    await button(sheet, "Neon").click();
    await next.click();
    await expect(sheet.getByLabel("Password", { exact: true })).toHaveValue("");
    await expect(next).toBeDisabled();
    await checkWidth(sheet);
  });
}
