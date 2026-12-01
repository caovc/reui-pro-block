import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const [style, width] of [
    ["nova", 1440],
    ["nova", 390],
    ["sera", 390],
    ["luma", 320],
  ] as const) {
    test(`FAQ categories and question navigation with ${primitive} ${style} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      const path = `${primitive === "base" ? "/base/" : "/"}#/preview/marketing/faq/faq-1?${preset}`;
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      const section = page.getByRole("region", { name: "Category Tabs FAQ" });
      const support = section.getByRole("link", { name: "Talk to support" });
      await expect(support).toHaveAttribute("href", "#");
      await page.keyboard.press("Tab");
      await expect(support).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL((url) => url.hash.includes("/preview/marketing/faq/faq-1"));
      await page.keyboard.press("Tab");

      const all = section.getByRole("tab", { name: "All", exact: true });
      const started = section.getByRole("tab", { name: "Getting Started" });
      const questions = section.locator('[data-slot="accordion-trigger"]');
      await expect(all).toBeFocused();
      await expect(questions).toHaveCount(7);
      await page.keyboard.press("ArrowRight");
      await expect(started).toBeFocused();
      if (primitive === "base") {
        await expect(all).toHaveAttribute("aria-selected", "true");
        await expect(questions).toHaveCount(7);
        await page.keyboard.press("Space");
      }
      await expect(started).toHaveAttribute("aria-selected", "true");
      await expect(questions).toHaveCount(3);
      await page.keyboard.press("Tab");
      await expect(questions.first()).toBeFocused();
      await expect(questions.first()).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("ArrowUp");
      await expect(questions.last()).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(questions.first()).toBeFocused();
      await page.keyboard.press("End");
      await expect(questions.last()).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(questions.last()).toHaveAttribute("aria-expanded", "true");
      await expect(questions.first()).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Home");
      await expect(questions.first()).toBeFocused();
      await all.click();
      await started.click();
      await expect(questions.last()).toHaveAttribute("aria-expanded", "false");

      await page.evaluate(() => document.fonts.ready);
      const list = section.getByRole("tablist");
      const listBounds = (await list.boundingBox())!;
      for (const tab of await list.getByRole("tab").all()) {
        const bounds = (await tab.boundingBox())!;
        expect(bounds.x).toBeGreaterThanOrEqual(listBounds.x);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(listBounds.x + listBounds.width + 0.5);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      if (style === "nova") {
        expect(listBounds.height).toBe(40);
        expect((await all.boundingBox())!.height).toBe(39);
        await expect(questions.first()).toHaveCSS("font-weight", "600");
      }
    });
  }
}
