import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const items = (page: Page) => page.locator("[data-slot=timeline-item]");
export const dialog = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

export async function fitsPage(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

export async function openHistory(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: number,
  count: number,
) {
  const style = width === 320 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 650 : width === 390 ? 844 : 1000 });
  await page.emulateMedia({ reducedMotion: width < 400 ? "reduce" : "no-preference" });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/application/timeline/timeline-" +
      id +
      "?" +
      preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(items(page)).toHaveCount(count);
  await expect(items(page).first()).toBeVisible();
  await fitsPage(page);
}
