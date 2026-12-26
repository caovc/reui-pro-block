import { expect, type Page } from "@playwright/test";
export const board = (page: Page) => page.locator('[data-slot="event-calendar"]');
export const tool = (page: Page, name: string) =>
  page
    .getByRole("toolbar", { name: "Calendar actions" })
    .getByRole("button", { name, exact: true });
export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });
export const chip = (page: Page, name: RegExp) => board(page).getByRole("button", { name });
export const title = (page: Page) => board(page).locator('[data-slot="event-calendar-title"]');
export async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const editor = page.getByRole("dialog");
  if ((await editor.count()) === 1)
    expect(await editor.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
}
export async function openAgenda(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: 1 | 2 | 3 | 4 | 5 | 6,
) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 650 : width === 390 ? 844 : 1000 });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/application/event-calendar/event-calendar-" +
      id +
      "?" +
      preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(board(page)).toBeVisible();
  await fits(page);
}
export async function switchView(page: Page, name: RegExp) {
  await button(page, "Select view").click();
  await page.getByRole("menuitem", { name }).click();
}
export async function confirmRemoval(page: Page, label: string) {
  await button(page, label).click();
  const confirm = page.getByRole("alertdialog");
  await confirm.getByRole("button", { name: "Cancel" }).click();
  await expect(confirm).toHaveCount(0);
  await button(page, label).click();
  await confirm.getByRole("button", { name: label }).click();
  await expect(confirm).toHaveCount(0);
}
