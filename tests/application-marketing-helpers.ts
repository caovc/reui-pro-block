import { expect, type Locator, type Page } from "@playwright/test";

export async function openMarketing(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  category: "blog" | "compare" | "hero" | "how-it-works" | "cta",
  id: number,
): Promise<void> {
  const style = width === 320 ? "sera" : "nova";
  const mode = width === 320 ? "dark" : "light";
  await page.setViewportSize({ width, height: width === 320 ? 680 : width < 640 ? 844 : 1000 });
  const preset = new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode }) });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/marketing/" +
      category +
      "/" +
      category +
      "-" +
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
  await expect(page.locator('[data-marketing="' + category + "-" + id + '"]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

export async function selectMarketingTab(dialog: Locator, name: string, text: string) {
  const tab = dialog.getByRole("tab", { name, exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  // Base UI keeps the inert outgoing panel mounted during its transition.
  const panel = dialog.getByRole("tabpanel");
  await expect(panel).toHaveCount(1);
  await expect(panel).toHaveAccessibleName(name);
  await expect(panel).toContainText(text);
}
