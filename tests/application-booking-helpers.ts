import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

export async function fitsBooking(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const frame = page.locator('[data-slot="frame"]').first();
  await expect(frame).toBeVisible();
  expect(await frame.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
}

export async function openBooking(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: 5 | 6 | 7 | 10,
) {
  const style = width === 320 ? "sera" : "nova";
  const mode = width === 320 ? "dark" : "light";
  await page.setViewportSize({ width, height: width === 320 ? 680 : width === 390 ? 844 : 1000 });
  const preset = new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode }) });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/application/schedule/schedule-" +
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
  await expect(page.locator('[data-slot="frame"]').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await fitsBooking(page);
}
