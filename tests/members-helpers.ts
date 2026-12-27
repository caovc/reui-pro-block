import { expect, type Locator, type Page } from "@playwright/test";

export const button = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });
export const record = (root: Locator, name: string) =>
  root.locator("tbody tr[data-row-id]").filter({ hasText: name });

export async function rowAction(root: Locator, name: string, action: string) {
  const trigger = button(root, "Actions for " + name);
  await trigger.focus();
  await trigger.press("Enter");
  await root.page().getByRole("menuitem", { name: action, exact: true }).click();
  return trigger;
}
export async function pick(root: Locator, name: string) {
  const checkbox = record(root, name).getByRole("checkbox", { name: "Select row", exact: true });
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(root.page().getByRole("dialog")).toHaveCount(0);
}

export async function directory(page: Page, title: string, total: number, width: number) {
  const root = page.getByRole("main", { name: title, exact: true });
  await expect(root.getByRole("heading", { name: title, level: 1, exact: true })).toBeAttached();
  const table = root.getByRole("table");
  await expect(table).toHaveAttribute("data-slot", "data-grid-table");
  await expect(table.getByRole("columnheader")).toHaveCount(8);
  const rows = table.locator("tbody tr[data-row-id]");
  await expect(rows).toHaveCount(10);
  const frame = root.locator('[data-slot="frame"]');
  const bounds = await frame.boundingBox();
  if (!bounds) throw Error("Directory frame has no visible geometry");
  expect(bounds.x).toBeGreaterThanOrEqual(12);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
  if (width < 640) expect(await table.evaluate((node) => node.clientWidth)).toBeGreaterThan(width);
  await expect(root.getByRole("toolbar", { name: "Filters" })).toBeVisible();
  await button(root, "Go to next page").click();
  await expect(rows).toHaveCount(total - 10);
  await button(root, "Go to previous page").click();
  await expect(rows).toHaveCount(10);
  return root;
}

export async function textFilter(root: Locator, contacts: boolean, text: string) {
  const page = root.page();
  await button(root, contacts ? "Search contacts..." : "Search...").click();
  await page.getByRole("textbox", { name: contacts ? "Name" : "Member", exact: true }).fill(text);
  await button(page, "Apply").click();
  await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
  await expect(root.locator("tbody")).toContainText(text);
  await button(root, "Clear").click();
  await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(10);
}
export async function dialog(page: Page, title: string) {
  const modal = page.getByRole("dialog", { name: title, exact: true });
  await expect(modal).toBeVisible();
  expect(await modal.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  return modal;
}
