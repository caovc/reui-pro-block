import { expect, test } from "@playwright/test";

for (const primitive of ["base", "radix"] as const) {
  for (const [style, height] of [
    ["nova", 28],
    ["maia", 32],
    ["sera", 36],
  ] as const) {
    test(`Open Answers FAQ support links on ${primitive} ${style}`, async ({ page }) => {
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      await page.goto(
        `${primitive === "base" ? "/base/" : "/"}#/preview/marketing/faq/faq-3?${preset}`,
      );
      const section = page.getByRole("region", { name: "Open Answers FAQ" });
      const support = section.getByRole("link", { name: "Support Desk" });
      const docs = section.getByRole("link", { name: "Read Docs" });
      for (const [width, padding, titleHeight] of [
        [390, 64, 37.5],
        [639, 64, 37.5],
        [640, 80, 45],
        [768, 80, 45],
        [1024, 96, 45],
      ]) {
        await page.setViewportSize({ width, height: 844 });
        await expect(section).toHaveCSS("padding-top", `${padding}px`);
        await expect(section.getByRole("heading", { level: 2 })).toHaveCSS(
          "line-height",
          `${titleHeight}px`,
        );
        await expect(section.getByRole("heading", { level: 3 })).toHaveCount(6);
        await expect(support).toHaveCSS("height", `${height}px`);
        await expect(docs).toHaveCSS("height", `${height}px`);
        const supportBox = (await support.boundingBox())!;
        const docsBox = (await docs.boundingBox())!;
        expect(Math.abs(docsBox.x - supportBox.x - supportBox.width - 8)).toBeLessThan(1);
        expect(docsBox.y).toBe(supportBox.y);
      }
      const original = page.url();
      for (const link of [support, docs]) {
        await page.keyboard.press("Tab");
        await expect(link).toBeFocused();
        await expect(link).toHaveAttribute("href", "#");
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL(original);
      }
    });
  }
}
