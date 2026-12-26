import { expect, type Page } from "@playwright/test";

export const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
export const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });
export const progress = (page: Page) => page.getByRole("tablist", { name: "Setup progress" });
export const tab = (page: Page, name: string) =>
  progress(page).getByRole("tab", { name, exact: true });

export async function checkPanel(page: Page, name: string) {
  const panel = page.getByRole("tabpanel", { name, exact: true });
  await expect(panel).toBeVisible();
  if (name !== "Workspace ready")
    await expect(tab(page, name)).toHaveAttribute("aria-selected", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  expect(await panel.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
}

export async function openSetup(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9,
) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 650 : width === 390 ? 844 : 1000 });
  await page.emulateMedia({ reducedMotion: width <= 390 ? "reduce" : "no-preference" });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/application/onboarding/onboarding-" +
      id +
      "?" +
      preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(progress(page).getByRole("tab")).toHaveCount(id === 6 || id === 8 ? 8 : 6);
  await checkPanel(page, "Profile");
}
