import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

export function checkStockPage() {
  const problems = new WeakMap<Page, string[]>();
  test.beforeEach(({ page }) => {
    const errors: string[] = [];
    problems.set(page, errors);
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      if (!["GET", "HEAD", "OPTIONS"].includes(request.method()))
        errors.push(request.method() + " " + request.url());
    });
  });
  test.afterEach(async ({ page }) => {
    expect(problems.get(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}

export async function stockRoot(page: Page, title: string, count: number) {
  const root = page.getByRole("region", { name: title, exact: true });
  await expect(root.getByRole("heading", { name: title, exact: true, level: 1 })).toBeAttached();
  await expect(root.getByRole("table")).toBeVisible();
  await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(count);
  if (title === "Stock Reorder") {
    const header = root
      .locator('[data-slot="frame-panel-header"]')
      .filter({ hasText: "Reorder Queue" });
    const description = await header.getByText("Reorder Queue", { exact: true }).boundingBox();
    const button = await header.getByRole("button", { name: "Export", exact: true }).boundingBox();
    expect(description).toBeTruthy();
    expect(button).toBeTruthy();
    expect(button!.x).toBeGreaterThan(description!.x + description!.width);
    expect(button!.y).toBeLessThan(description!.y + description!.height);
  }
  if (title === "Stock Ledger" || title === "Stock Reorder") {
    const photos = root.locator('tbody tr[data-row-id] [data-slot="icon-tile"] img');
    await expect(photos).toHaveCount(count);
    const cells = await photos.evaluateAll(async (images) =>
      Promise.all(
        images.map(async (element) => {
          const image = element as HTMLImageElement;
          await image.decode();
          const tile = image.parentElement!.getBoundingClientRect();
          const box = image.getBoundingClientRect();
          return {
            width: box.width / tile.width,
            height: box.height / tile.height,
            x: (tile.x - box.x) / tile.width,
            y: (tile.y - box.y) / tile.height,
          };
        }),
      ),
    );
    expect(new Set(cells.map(({ x, y }) => x + "," + y)).size).toBe(count);
    for (const cell of cells) {
      expect(cell.width).toBeCloseTo(4, 1);
      expect(cell.height).toBeCloseTo(3, 1);
      expect([0, 1, 2, 3]).toContain(cell.x);
      expect([0, 1, 2]).toContain(cell.y);
    }
    expect(cells[0].x).toBe(title === "Stock Ledger" ? 0 : 2);
    expect(cells[0].y).toBe(0);
  }
  return root;
}

export function stockRow(root: Locator, sku: string, location?: string) {
  const row = root.getByRole("row").filter({ hasText: sku });
  return location ? row.filter({ hasText: location }) : row;
}

export async function chooseStock(root: Locator, label: string, option: string) {
  const trigger = root.getByRole("combobox", { name: label, exact: true });
  await trigger.click();
  await root.page().getByRole("option", { name: option, exact: true }).click();
  await expect(trigger).toContainText(option);
  await expect(trigger).toBeFocused();
}

export async function showStockAction(row: Locator, label: string) {
  const trigger = row.getByRole("button", { name: /^Open actions for / });
  await trigger.focus();
  await trigger.press("Enter");
  await row.page().getByRole("menuitem", { name: label, exact: true }).click();
  return trigger;
}

export async function sheet(page: Page, title: string) {
  const modal = page.getByRole("dialog", { name: title, exact: true });
  await expect(modal).toBeVisible();
  await expect(modal).toHaveAttribute("data-slot", "sheet-content");
  await modal.evaluate(async (node) => {
    await Promise.allSettled(node.getAnimations().map((animation) => animation.finished));
  });
  expect(await modal.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  return modal;
}

export async function closeSheet(modal: Locator, trigger: Locator) {
  await modal.page().keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(trigger).toBeFocused();
}

export async function stockNumber(modal: Locator, label: string, units: number) {
  const field = modal.getByLabel(label, { exact: true });
  await field.fill(String(units));
  await field.press("Tab");
  await expect(field).toHaveValue(String(units));
}

export async function exportStock(trigger: Locator, filename: string) {
  const pending = trigger.page().waitForEvent("download");
  await trigger.click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe(filename);
  return (await readFile(await file.path(), "utf8")).split("\r\n");
}
