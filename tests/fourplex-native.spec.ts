import { expect, test, type Page } from "@playwright/test";

const isolated = process.env.FOURPLEX_ISOLATED === "1";
const faults = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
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
async function open(page: Page, primitive: "base" | "radix", style: string, width: number) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const prefix = primitive === "base" ? "/base/" : "/";
  await page.goto(
    isolated
      ? `${prefix}?style=${style}`
      : `${prefix}#/preview/data-grid/advanced/data-grid-advanced-7?${new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode: "light" }) })}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const grid = page.getByRole("region", { name: "Fourplex Pro Forma", exact: true });
  await expect(
    grid.getByRole("heading", { name: "Fourplex Pro Forma", exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  return grid;
}
const row = (page: Page, id: string) => page.locator(`tbody tr[data-row-id="${id}"]`);
const yearValue = (page: Page, id: string) =>
  row(page, id).locator('td[aria-colindex="5"] [data-value]');
async function menu(page: Page, name: string, action: string) {
  await page.getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}

for (const primitive of ["base", "radix"] as const) {
  for (const style of ["sera", "nova"]) {
    for (const width of [390, 1440]) {
      test(`Fourplex ${primitive} ${style} ${width}: basis, debt and return rows share one live model`, async ({
        page,
      }, info) => {
        const grid = await open(page, primitive, style, width);
        await expect(grid.locator("tbody tr")).toHaveCount(26);
        await expect(grid.locator("header")).toContainText(
          "NOI 30,885 · Cash Flow 6,709 · Total ROI 20.1%",
        );
        await expect(yearValue(page, "debt")).toHaveAttribute("data-value", /-24176\.6018/);
        await expect(yearValue(page, "equity")).toHaveText("3,563");
        await expect(yearValue(page, "appreciation")).toHaveText("12,750");
        await expect(yearValue(page, "cash-roi")).toHaveText("5.8%");
        const viewport = grid.locator('[data-slot="scroll-area-viewport"]');
        expect(
          await viewport.evaluate((element) => element.scrollHeight > element.clientHeight),
        ).toBe(true);
        await page.screenshot({ path: info.outputPath("fourplex-default.png") });
        for (const [line, label, value] of [
          ["Rental Income", "Monthly Amount", "3950"],
          ["Vacancy", "Percentage", "7"],
        ]) {
          await menu(page, line, "Edit Line");
          const editor = page.getByRole("dialog", { name: "Edit Line", exact: true });
          const visibleLabel = editor.locator('label[for="fourplex-line-value"]');
          const valueInput = editor.getByRole("textbox", { name: label, exact: true });
          await expect(visibleLabel).toBeVisible();
          await expect(visibleLabel).toHaveText(label);
          await visibleLabel.click();
          await expect(valueInput).toBeFocused();
          await expect
            .poll(async () => Number((await valueInput.inputValue()).replaceAll(",", "")))
            .toBe(Number(value));
          await editor.getByRole("button", { name: "Cancel", exact: true }).click();
          await expect(editor).toHaveCount(0);
        }
        await page.getByRole("combobox", { name: "Rental Income basis", exact: true }).click();
        await page.getByRole("option", { name: "Annual", exact: true }).click();
        await expect(page.getByLabel("Edit Rental Income", { exact: true })).toHaveText(
          "47,400/yr",
        );
        await expect(grid.locator("header")).toContainText(
          "NOI 30,885 · Cash Flow 6,709 · Total ROI 20.1%",
        );
        await page.getByRole("combobox", { name: "Debt Service basis", exact: true }).click();
        await page.getByRole("option", { name: "15 yr Loan", exact: true }).click();
        const debt = Number(await yearValue(page, "debt").getAttribute("data-value"));
        expect(debt).toBeLessThan(-33000);
        expect(debt).toBeGreaterThan(-34000);
        await expect(grid.locator("header")).not.toContainText("Cash Flow 6,709");
        await page.getByRole("button", { name: "Collapse Cash Flow", exact: true }).click();
        await expect(row(page, "debt")).toHaveCount(0);
        await page.getByRole("button", { name: "Expand Cash Flow", exact: true }).click();
        await expect(yearValue(page, "debt")).toHaveAttribute("data-value", String(debt));
        await row(page, "appreciation").scrollIntoViewIfNeeded();
        await page.screenshot({ path: info.outputPath("fourplex-returns.png") });
        await page.getByRole("button", { name: "Year 10", exact: true }).click();
        await page.getByRole("combobox", { name: "Forecast period", exact: true }).click();
        await page.getByRole("option", { name: "5 Years", exact: true }).click();
        await expect(grid.locator("header")).toContainText("Year 5");
        await expect(page.getByRole("button", { name: "Year 6", exact: true })).toHaveCount(0);
        await page.getByRole("button", { name: "Reset", exact: true }).click();
        await expect(page.getByLabel("Edit Rental Income", { exact: true })).toHaveText("3,950");
        await expect(grid).not.toContainText(/NaN|Infinity/);
      });

      test(`Fourplex ${primitive} ${style} ${width}: add, edit, copy, reset, remove and undo change real totals`, async ({
        page,
        context,
      }, info) => {
        const grid = await open(page, primitive, style, width);
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await page.getByRole("button", { name: "Add line to Expenses", exact: true }).click();
        const name = page.getByRole("textbox", { name: "Line Item", exact: true });
        await expect(name).toBeFocused();
        await name.fill("Garden care");
        await name.press("Enter");
        await expect(grid.locator("tbody tr")).toHaveCount(27);
        await menu(page, "Garden care", "Edit Line");
        const dialog = page.getByRole("dialog", { name: "Edit Line", exact: true });
        await expect(dialog.getByRole("textbox", { name: "Name", exact: true })).toBeFocused();
        await expect(dialog.getByRole("button", { name: "Save Line", exact: true })).toBeInViewport(
          { ratio: 1 },
        );
        await expect(
          dialog.getByRole("heading", { name: "Edit Line", exact: true }),
        ).toBeInViewport({ ratio: 1 });
        const amountLabel = dialog.locator('label[for="fourplex-line-value"]');
        const amountInput = dialog.getByRole("textbox", { name: "Annual Amount", exact: true });
        await expect(amountLabel).toBeVisible();
        await expect(amountLabel).toHaveText("Annual Amount");
        await amountLabel.click();
        await expect(amountInput).toBeFocused();
        await amountInput.fill("600");
        await page.screenshot({ path: info.outputPath("fourplex-line-editor.png") });
        await dialog.getByRole("button", { name: "Save Line", exact: true }).click();
        await expect(dialog).toHaveCount(0);
        await expect(
          page.getByRole("button", { name: "Actions for Garden care", exact: true }),
        ).toBeFocused();
        await expect(grid.locator("header")).toContainText("NOI 30,285");
        await page.getByRole("combobox", { name: "Garden care basis", exact: true }).click();
        await page.getByRole("option", { name: "Monthly", exact: true }).click();
        await expect(page.getByLabel("Edit Garden care", { exact: true })).toHaveText("50");
        await menu(page, "Garden care", "Copy Values");
        const copied = await page.evaluate(() => navigator.clipboard.readText());
        const values = copied.split("\t").map(Number);
        expect(values).toHaveLength(10);
        expect(values[0]).toBe(600);
        expect(values[1]).toBe(615);
        await menu(page, "Garden care", "Duplicate");
        await expect(name).toBeFocused();
        await name.press("Enter");
        await expect(grid.locator("header")).toContainText("NOI 29,685");
        await menu(page, "Garden care copy", "Remove Line");
        await expect(
          page.getByRole("button", { name: "Add line to Expenses", exact: true }),
        ).toBeFocused();
        await expect(grid.locator("header")).toContainText("NOI 30,285");
        await page.getByRole("button", { name: "Undo", exact: true }).click();
        await expect(page.getByLabel("Edit Garden care copy", { exact: true })).toHaveCount(1);
        await expect(grid.locator("header")).toContainText("NOI 29,685");
        await menu(page, "Garden care", "Reset Value");
        await expect(grid.locator("header")).toContainText("NOI 30,285");
        await page.getByRole("button", { name: "Reset", exact: true }).click();
        await expect(grid.locator("header")).toContainText("NOI 30,885");
        await expect(grid.locator("tbody tr")).toHaveCount(26);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });
    }
  }
}
