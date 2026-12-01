import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const [style, width] of [
    ["nova", 1440],
    ["maia", 720],
    ["sera", 390],
  ] as const) {
    test(`Two-column FAQ keyboard controls on ${primitive} ${style} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      const path = `${primitive === "base" ? "/base/" : "/"}#/preview/marketing/faq/faq-2?${preset}`;
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);

      const section = page.getByRole("region", { name: "Two-Column FAQ" });
      const accordion = section.locator('[data-slot="accordion"]');
      if (style === "maia") {
        for (const viewport of [639, 640, 720, 767, 768]) {
          await page.setViewportSize({ width: viewport, height: 844 });
          await expect(section).toHaveCSS("padding-top", viewport < 640 ? "56px" : "64px");
        }
        await page.setViewportSize({ width, height: 844 });
        await expect(accordion).toHaveCSS("border-top-width", "1px");
        await expect(accordion).toHaveCSS("border-radius", "16px");
      }
      const questions = accordion.getByRole("button");
      await expect(questions).toHaveCount(6);
      await page.keyboard.press("Tab");
      await expect(questions.first()).toBeFocused();
      await expect(questions.first()).toHaveAttribute("aria-expanded", "true");
      await expect(questions.nth(3)).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("ArrowDown");
      await expect(questions.nth(1)).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(questions.nth(1)).toHaveAttribute("aria-expanded", "true");
      await expect(questions.first()).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect(questions.nth(3)).toBeFocused();
      await page.keyboard.press("End");
      await expect(questions.last()).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(questions.first()).toBeFocused();
      await page.keyboard.press("ArrowUp");
      await expect(questions.last()).toBeFocused();
      await page.keyboard.press("Home");
      await expect(questions.first()).toBeFocused();
      await page.keyboard.press("End");
      await page.keyboard.press("Tab");
      const support = section.getByRole("link", { name: "Book a review" });
      await expect(support).toBeFocused();
      await expect(support).toHaveAttribute("href", "#");
      if (width === 390) {
        const frame = (await section.locator('[data-slot="frame"]').boundingBox())!;
        const action = (await support.boundingBox())!;
        expect(Math.abs(action.x + action.width / 2 - (frame.x + frame.width / 2))).toBeLessThan(1);
      }
      const before = page.url();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(before);
    });
  }
}
