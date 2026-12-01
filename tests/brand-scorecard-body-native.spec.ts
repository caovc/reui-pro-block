import { test, expect as baseExpect, type Locator } from "@playwright/test";
import {
  createMerchBook,
  reviewMonths,
} from "../src/blocks/data/grid-advanced-merch-review-model.ts";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", actionTimeout: 5000, trace: "on" });
const ids = [
  "salesRank",
  "netCents",
  "growthBps",
  "orders",
  "averageOrderCents",
  "marginRank",
  "marginBps",
  "markdownBps",
  "returnBps",
  "profitPerStyleCents",
  "customersRank",
  "newCustomers",
  "repeatOrdersBps",
  "reviewRating",
  "stockRank",
  "sellThroughBps",
  "agedStockBps",
  "stockCostCents",
];
const book = createMerchBook();
const months = reviewMonths.slice(-12);
const originalOrder = [...book.brands]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((brand) => brand.id);
const markdownOrder = [...book.brands]
  .sort((a, b) => {
    const value = (id: string) => {
      const rows = book.lines
        .filter((line) => line.brandId === id)
        .flatMap((line) => line.months.filter((row) => months.includes(row.month)));
      return (
        rows.reduce((sum, row) => sum + row.discountCents, 0) /
        rows.reduce((sum, row) => sum + row.grossCents - row.returnedCents, 0)
      );
    };
    return value(a.id) - value(b.id);
  })
  .map((brand) => brand.id);
const headers = (root: Locator) =>
  root
    .locator("th[data-col-id]")
    .evaluateAll((cells) =>
      cells
        .map((cell) => cell.getAttribute("data-col-id"))
        .filter((id) => id !== "metric" && id !== "portfolio" && id !== "spread"),
    );

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Brand body ${primitive} ${width} preserves eighteen recorded lines, native folds and keyboard column ranking`, async ({
      page,
      baseURL,
    }, info) => {
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const origin = new URL("./", baseURL!);
      if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
      const entry = new URL(primitive === "base" ? "base/" : "./", origin);
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
      });
      await page.goto(`${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      const root = page.locator('[data-merch-review="brand-scorecard"]');
      const rows = root.locator("tbody tr[data-row-id]");
      await expect(rows).toHaveCount(18);
      expect(
        await rows.evaluateAll((rows) => rows.map((row) => row.getAttribute("data-row-id"))),
      ).toEqual(ids);
      await page.evaluate(() => document.fonts.ready);
      const first = rows.first();
      expect((await first.boundingBox())!.y).toBeCloseTo(width === 390 ? 395 : 327, 0);
      for (const height of await rows.evaluateAll((rows) =>
        rows.map((row) => row.getBoundingClientRect().height),
      ))
        expect(height).toBe(28);
      const rankBounds = await root
        .getByRole("button", { name: "Rank brands by Markdown", exact: true })
        .boundingBox();
      const leadingBounds = await root.locator('th[data-col-id="metric"]').boundingBox();
      expect(rankBounds!.x + rankBounds!.width).toBeLessThanOrEqual(
        leadingBounds!.x + leadingBounds!.width,
      );
      await page.screenshot({ path: info.outputPath("brand-body-initial.png") });
      const sales = root
        .locator('tr[data-row-id="salesRank"]')
        .getByRole("button", { name: "Collapse row", exact: true });
      await sales.focus();
      await page.keyboard.press("Enter");
      await expect(rows).toHaveCount(14);
      const reopen = root
        .locator('tr[data-row-id="salesRank"]')
        .getByRole("button", { name: "Expand row", exact: true });
      await expect(reopen).toBeFocused();
      await page.keyboard.press("Space");
      await expect(rows).toHaveCount(18);
      await root.getByRole("button", { name: "Fold every section", exact: true }).click();
      await expect(rows).toHaveCount(4);
      await page.screenshot({ path: info.outputPath("brand-body-folded.png") });
      const show = root.getByRole("button", { name: "Show every line", exact: true });
      await show.focus();
      await page.keyboard.press("Enter");
      await expect(rows).toHaveCount(18);
      const rank = root.getByRole("button", { name: "Rank brands by Markdown", exact: true });
      await rank.focus();
      await page.keyboard.press("Enter");
      await expect(rank).toHaveAttribute("aria-pressed", "true");
      expect(await headers(root)).toEqual(markdownOrder);
      await page.keyboard.press("Space");
      await expect(rank).toHaveAttribute("aria-pressed", "false");
      expect(await headers(root)).toEqual(originalOrder);
      await root.getByRole("button", { name: "Chart Orders", exact: true }).click();
      await expect(root.getByRole("combobox", { name: "Chart metric", exact: true })).toContainText(
        "Orders",
      );
      await expect(root.getByRole("img", { name: /^Orders scale:/ })).toBeVisible();
      await expect(root.locator('[data-brand-summary="portfolio"]')).toHaveAttribute(
        "data-metric",
        "orders",
      );
      const rating = root.getByRole("button", { name: "Chart Review Rating", exact: true });
      await rating.scrollIntoViewIfNeeded();
      await rating.focus();
      await page.keyboard.press("Enter");
      const axis = root.getByRole("img", { name: /^Review Rating scale:/ });
      await expect(axis).toHaveAttribute(
        "aria-label",
        "Review Rating scale: 0.0, 1.0, 2.0, 3.0, 4.0, 5.0",
      );
      await expect(rows).toHaveCount(18);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(faults).toEqual([]);
      await page.screenshot({ path: info.outputPath("brand-body-rating.png") });
    });
  }
}

for (const primitive of ["radix", "base"] as const) {
  test(`Brand body ${primitive} global fold follows manual section state and ignores flat financial measures`, async ({
    page,
    baseURL,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    const entry = new URL(primitive === "base" ? "./base/" : "./", baseURL!);
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
    });
    await page.goto(`${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${preset}`);
    const root = page.locator('[data-merch-review="brand-scorecard"]');
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(18);
    for (const name of ["Sales", "Margin", "Customers", "Stock"]) {
      const trigger = root.getByRole("button", { name: `${name}, fold its lines`, exact: true });
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
    }
    const show = root.getByRole("button", { name: "Show every line", exact: true });
    await expect(show).toBeVisible();
    await show.click();
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(18);
    await root.getByRole("button", { name: "Columns", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "bracken", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(root.locator('th[data-col-id="bracken"]')).toHaveCount(0);
    expect(await root.locator("tfoot td").count()).toBe(await root.locator("thead th").count());
    await root.getByRole("button", { name: "Columns", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "bracken", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(root.locator('th[data-col-id="bracken"]')).toHaveCount(1);
    expect(await root.locator("tfoot td").count()).toBe(await root.locator("thead th").count());
    await root.getByRole("button", { name: "Columns", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "Visible brand spread", exact: true }).click();
    await page.keyboard.press("Escape");
    await expect(root.locator('th[data-col-id="spread"]')).toHaveCount(0);
    expect(await root.locator("tfoot td").count()).toBe(await root.locator("thead th").count());
    await root.getByRole("button", { name: "Columns", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "Visible brand spread", exact: true }).click();
    await page.keyboard.press("Escape");
    const mossvale = root.getByRole("button", { name: "Review Mossvale Workshop", exact: true });
    const plainBrand = page
      .locator(".brand-scorecard-brand-tooltip")
      .filter({ hasText: "Mossvale Workshop" });
    await mossvale.hover();
    await expect(plainBrand).toBeVisible();
    await plainBrand.hover();
    await expect(plainBrand).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(plainBrand).toBeHidden();
    await page.mouse.move(1432, 992, { steps: 16 });
    await root.getByRole("button", { name: "Review Fieldnote Supply", exact: true }).focus();
    for (let step = 0; step < 12; step++) {
      if (await mossvale.evaluate((node) => node === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    await expect(mossvale).toBeFocused();
    await expect(plainBrand).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(plainBrand).toBeHidden();
    const setSection = async (value: string) => {
      await root.getByRole("button", { name: "Review options", exact: true }).click();
      await page.getByRole("combobox", { name: "Scorecard section", exact: true }).click();
      await page.getByRole("option", { name: value, exact: true }).click();
      await page.keyboard.press("Escape");
      await expect(page.locator('[data-slot="popover-content"]')).toHaveCount(0);
    };
    await setSection("Sales");
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(5);
    await root.getByRole("button", { name: "Fold every section", exact: true }).click();
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
    await root.getByRole("button", { name: "Show every line", exact: true }).click();
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(5);
    await setSection("Additional");
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(4);
    await expect(
      root.getByRole("button", { name: /^(Fold every section|Show every line)$/ }),
    ).toHaveCount(0);
    await expect(root.locator('tr[data-row-id="profitCents"]')).toContainText("Gross profit");
  });
}
