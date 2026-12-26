import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const dialog = (page: Page, name: string) => page.getByRole("dialog", { name, exact: true });

export async function fitsPage(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

export async function openDashboard(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: number,
) {
  const style = width === 320 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 650 : width === 390 ? 844 : 1000 });
  await page.emulateMedia({ reducedMotion: width < 400 ? "reduce" : "no-preference" });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/application/dashboard/dashboard-" +
      id +
      "?" +
      preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(page.locator(".reui-reference").first()).toBeVisible();
  await fitsPage(page);
}
