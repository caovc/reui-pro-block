import { expect, type Page } from "@playwright/test";

export async function openFacet(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: number,
): Promise<void> {
  const style = width === 320 ? "sera" : "nova";
  const mode = width === 320 ? "dark" : "light";
  await page.setViewportSize({ width, height: width === 320 ? 680 : width < 640 ? 844 : 1000 });
  const preset = new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode }) });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/ecommerce/filter-sidebar/filter-sidebar-" +
      id +
      "?" +
      preset,
  );
  const root = page.locator("html");
  await expect(root).toHaveAttribute("data-ui-primitive", primitive);
  await expect(root).toHaveAttribute("data-ui-style", style);
  await expect
    .poll(() => root.evaluate((el) => el.classList.contains("dark")))
    .toBe(mode === "dark");
  await expect(page.locator('[data-facet="filter-sidebar-' + id + '"]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}
