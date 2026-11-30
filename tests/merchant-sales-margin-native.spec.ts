import { expect, test, type Locator, type Page } from "@playwright/test";

async function amount(cell: Locator) {
  const match = (await cell.innerText()).match(/\(?-?\d[\d,]*(?:\.\d+)?\)?/);
  if (!match) throw new Error("Expected a displayed ledger amount");
  const value = Number(match[0].replaceAll(",", "").replace(/[()]/g, ""));
  return match[0].startsWith("(") ? -value : value;
}

async function navigate(page: Page, width: number, label: "Home" | "Sales & Margin") {
  if (width === 390)
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "Planning", exact: true });
  if (label !== "Home") {
    const plan = nav.getByRole("button", { name: "Plan", exact: true });
    if ((await plan.getAttribute("aria-expanded")) === "false") await plan.click();
  }
  await nav.getByRole("link", { name: label, exact: true }).click();
}

for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  test(`Merchant Sales & Margin ${foundation} keeps active retail chains isolated`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(root + "#/template-preview/merchant/plan/sales-margin");
    const october = page.locator(
      '.rpo-frame tbody tr[data-row-id="rpo-line-01"] td[data-col-id="month-9"]',
    );
    await expect(october).toBeVisible();
    const initial = await amount(october);
    for (const [currentChain, nextChain, increment] of [
      ["Bricklane", "Linden Market", 55],
      ["Linden Market", "Bricklane", 35],
    ] as const) {
      await october.dblclick();
      const editor = page.getByRole("textbox", { name: "October", exact: true });
      await editor.fill(String(initial + increment));
      await editor.press("Enter");
      await expect.poll(() => amount(october)).toBe(initial + increment);
      await page.getByRole("button", { name: `${currentChain}, switch retail chain` }).click();
      await page.getByRole("menuitem", { name: nextChain, exact: true }).click();
      await expect(page.getByRole("group", { name: "Stock health", exact: true })).toBeVisible();
      await navigate(page, 1440, "Sales & Margin");
      await expect.poll(() => amount(october)).toBe(initial);
    }
  });

  for (const width of [1440, 390]) {
    test(`Merchant Sales & Margin ${foundation} ${width} edits open forecasts, creates a line and resets on departure`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/merchant/plan/sales-margin");
      const frame = page.locator(".rpo-frame");
      await expect(frame.getByText("Sales & Margin Outlook", { exact: true })).toBeVisible();
      await expect(frame.getByRole("combobox", { name: "Chart metric", exact: true })).toHaveText(
        "Net Sales",
      );
      const table = frame.locator("table");
      await expect(table).toHaveCount(1);
      await expect(table.locator("thead tr:visible")).toHaveCount(3);
      const add = page.locator(".merchant-toolbar").getByRole("button", {
        name: "Add Line",
        exact: true,
      });
      await expect(add).toBeVisible();
      const line = table.locator('tbody tr[data-row-id="rpo-line-01"]');
      const september = line.locator('td[data-col-id="month-8"]');
      await september.dblclick();
      await expect(page.getByRole("textbox", { name: "September", exact: true })).toHaveCount(0);
      const october = line.locator('td[data-col-id="month-9"]');
      const initial = await amount(october);
      const revenue = table.locator('tbody tr[data-row-id="section-revenue"]');
      const before = await amount(revenue.locator('td[data-col-id="month-9"]'));
      const foot = table.locator("tfoot tr");
      const beforeProfit = await amount(foot.locator("td").nth(10));
      await october.dblclick();
      const editor = page.getByRole("textbox", { name: "October", exact: true });
      await editor.fill(String(initial + 75));
      await editor.press("Enter");
      await expect.poll(() => amount(october)).toBe(initial + 75);
      await expect
        .poll(() => amount(revenue.locator('td[data-col-id="month-9"]')))
        .toBe(before + 75);
      await expect.poll(() => amount(foot.locator("td").nth(10))).toBe(beforeProfit + 75);

      await add.click();
      const dialog = page.getByRole("dialog", { name: "Add Line", exact: true });
      await expect(dialog.getByRole("combobox", { name: "Section", exact: true })).toHaveText(
        "Net Sales",
      );
      await expect(dialog.getByRole("combobox", { name: "Owner", exact: true })).not.toHaveText("");
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(add).toBeFocused();
      await add.click();
      await dialog.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(add).toBeFocused();
      await add.click();
      const name = `Seasonal shops ${foundation} ${width}`;
      await dialog.getByRole("textbox", { name: "Name", exact: true }).fill(name);
      for (const [month, value] of [
        ["October", "25"],
        ["November", "30"],
        ["December", "40"],
      ]) {
        await dialog.getByRole("textbox", { name: month, exact: true }).fill(value);
      }
      await info.attach("new-line", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await dialog.getByRole("button", { name: "Add Line", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(add).toBeFocused();
      const created = table.locator("tbody tr").filter({
        has: page.getByRole("button", { name: `View ${name}`, exact: true }),
      });
      await expect(created).toHaveCount(1);
      await expect.poll(() => amount(created.locator('td[data-col-id="month-8"]'))).toBe(0);
      await expect.poll(() => amount(created.locator('td[data-col-id="month-9"]'))).toBe(25);
      await expect.poll(() => amount(created.locator('td[data-col-id="outlook"]'))).toBe(95);
      await expect
        .poll(() => amount(revenue.locator('td[data-col-id="month-9"]')))
        .toBe(before + 100);
      await navigate(page, width, "Home");
      await expect(page.getByRole("group", { name: "Stock health", exact: true })).toBeVisible();
      await navigate(page, width, "Sales & Margin");
      await expect(frame.getByText("Sales & Margin Outlook", { exact: true })).toBeVisible();
      await expect(created).toHaveCount(0);
      await expect.poll(() => amount(october)).toBe(initial);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(errors).toEqual([]);
      await page.screenshot({ path: info.outputPath("sales-margin.png") });
    });
  }
}
