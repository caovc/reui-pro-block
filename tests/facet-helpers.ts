import { expect, type Locator, type Page } from "@playwright/test";

export const button = (scope: Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });
export const chip = (scope: Locator, name: string) => button(scope, "Remove filter " + name);
export const check = (scope: Locator, name: string) =>
  scope.getByRole("checkbox", { name: new RegExp("^" + name + " ") });
export const stock = (scope: Locator) => scope.getByRole("switch", { name: "In stock only" });
export const sale = (scope: Locator) => scope.getByRole("switch", { name: "On sale" });
export const panel = (page: Page) => page.getByRole("complementary", { name: "Product filters" });
export const article = (scope: Locator, name: string) =>
  scope.getByRole("article", { name, exact: true });

export async function checkWidth(scope: Locator) {
  await expect.poll(() => scope.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  expect(await scope.page().evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
    0,
  );
}

export async function checkInitial(
  scope: Locator,
  layout: "frame" | "card" | "sheet",
  groups: 5 | 9,
) {
  await expect(scope.getByRole("heading", { name: "Filters", exact: true })).toBeVisible();
  if (layout !== "sheet") {
    await expect(scope.locator('[data-slot="' + layout + '"]')).toHaveCount(1);
    await expect(scope.getByRole("heading", { level: 3 })).toHaveCount(groups);
  }
  const active = scope.getByRole("group", { name: "Active filters" });
  await expect(active.getByRole("button")).toHaveCount(groups === 5 ? 4 : 8);
  await expect(chip(scope, "Black")).toBeVisible();
  await expect(check(scope, "Outerwear")).toBeChecked();
  await expect(check(scope, "Outerwear")).toHaveAccessibleName("Outerwear 2");
  await expect(check(scope, "Knitwear")).toHaveAccessibleName("Knitwear 1");
  await expect(scope.getByRole("status")).toHaveText("2 matching products");
  await checkWidth(scope);
}

export async function checkRange(scope: Locator, joiner = " - ") {
  const minimum = scope.getByRole("slider", { name: "Minimum price", exact: true });
  const maximum = scope.getByRole("slider", { name: "Maximum price", exact: true });
  await expect(minimum).toHaveAttribute("aria-valuenow", "40");
  await expect(maximum).toHaveAttribute("aria-valuenow", "180");
  await minimum.press("ArrowRight");
  await maximum.press("ArrowLeft");
  await expect(minimum).toHaveAttribute("aria-valuenow", "45");
  await expect(maximum).toHaveAttribute("aria-valuenow", "175");
  await expect(chip(scope, "$45" + joiner + "$175")).toBeVisible();
}

export async function resetFilters(scope: Locator, control = "Reset") {
  await button(scope, control).press("Enter");
  await expect(scope.getByRole("group", { name: "Active filters" })).toHaveCount(0);
  await expect(button(scope, "Clear all")).toHaveCount(0);
  await expect(scope.getByRole("slider", { name: "Minimum price" })).toHaveAttribute(
    "aria-valuenow",
    "0",
  );
  await expect(scope.getByRole("slider", { name: "Maximum price" })).toHaveAttribute(
    "aria-valuenow",
    "240",
  );
  await expect(scope.getByRole("status")).toHaveText("40 matching products");
}

export async function selectOlive(scope: Locator, full = false) {
  const olive = button(scope, "Olive");
  const medium = button(scope, "M");
  await olive.press("Space");
  await medium.click();
  await expect(olive).toHaveAttribute("aria-pressed", "true");
  await expect(medium).toHaveAttribute("aria-pressed", "true");
  await expect(chip(scope, "Olive")).toBeVisible();
  await expect(chip(scope, "Size M")).toBeVisible();
  await expect(scope.getByRole("status")).toHaveText("4 matching products");
  if (full) {
    await expect(stock(scope)).not.toBeChecked();
    await scope.getByRole("radio", { name: "3 & up", exact: true }).click();
    await sale(scope).press("Space");
    await expect(chip(scope, "3★ & up")).toBeVisible();
    await expect(chip(scope, "On sale")).toBeVisible();
    await expect(scope.getByRole("status")).toHaveText("2 matching products");
  }
}

export async function apply(scope: Locator, count: number, sheet = false) {
  const page = scope.page();
  await button(scope, "Apply filters").press("Enter");
  await expect(scope).toBeHidden();
  const results = page.getByRole("region", { name: "Filtered collection" });
  if (!sheet) await expect(results.getByRole("heading", { name: "The collection" })).toBeFocused();
  await expect(results.getByRole("status")).toHaveText(
    count + (count === 1 ? " product" : " products") + " found",
  );
  await expect(results.getByRole("article")).toHaveCount(count);
  await checkWidth(results);
  return results;
}

export async function edit(results: Locator) {
  await button(results, "Edit filters").press("Enter");
  await expect(results).toBeHidden();
  await expect(button(panel(results.page()), "Apply filters")).toBeFocused();
}

export async function sortProducts(results: Locator, sort: string, first: string) {
  const select = results.getByRole("combobox", { name: "Sort products" });
  await select.click();
  await results.page().getByRole("option", { name: sort, exact: true }).click();
  await expect(results.getByRole("article").first()).toHaveAccessibleName(first);
}

export async function expandGroups(scope: Locator, style: "default" | "secondary") {
  const category = button(scope, "Category 1");
  const price = button(scope, "Price 1");
  await expect(category).toHaveAttribute("aria-expanded", "true");
  await expect(price).toHaveAttribute("aria-expanded", "true");
  await expect(category.locator('[data-slot="badge"]')).toHaveClass(
    style === "default" ? /\bbg-primary\b/ : /\bbg-secondary\b/,
  );
  for (const name of [
    "Department 1",
    "Color 1",
    "Size",
    "Material 1",
    "Brand 1",
    "Rating 1",
    "Quick filters 1",
  ]) {
    const trigger = button(scope, name);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
  }
  await expect(scope.getByRole("button", { expanded: true })).toHaveCount(9);
  await expect(button(scope, "Size").locator('[data-slot="badge"]')).toHaveCount(0);
  await expect(scope.getByRole("radio", { name: "4 & up" })).toBeChecked();
  await expect(stock(scope)).toBeChecked();
  await checkWidth(scope);
}
