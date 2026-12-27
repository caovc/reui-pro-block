import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "blog-5 " +
        primitive +
        " " +
        width +
        "px overlay crop, pull quote, text recommendations and archive",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "blog", 5);
        const link = (name: string) => page.getByRole("link", { name, exact: true });
        const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });

        const headline = title("What's New in Daymark 3.2");
        await expect(headline).toBeVisible();
        const article = page.getByRole("article");
        const image = article.locator("img");
        const cover = await image.boundingBox();
        const heading = await headline.boundingBox();
        if (width === 1440) expect(cover!.width / cover!.height).toBeCloseTo(16 / 9, 2);
        else expect(cover!.height).toBe(512);
        expect(heading!.y).toBeGreaterThan(cover!.y);
        expect(heading!.y + heading!.height).toBeLessThan(cover!.y + cover!.height);
        await expect(article).toContainText("May 30, 2026");
        await expect(article.getByRole("heading", { level: 2 })).toHaveText([
          "A Faster Board Engine",
          "Saved Views That Stay Useful",
          "Release Quality Work",
          "More From The Blog",
        ]);
        await expect(article.locator("blockquote")).toContainText("where their work went");
        await expect(article.locator('[data-slot="badge"]')).toHaveText([
          "Product Update",
          "UX",
          "Strategy",
          "Web Systems",
        ]);
        const related = page.getByRole("region", { name: "More From The Blog" });
        await expect(related.locator("img")).toHaveCount(0);
        await expect(related.getByRole("link")).toHaveCount(2);
        await related.getByRole("link", { name: "Read Launch Plans Without Drift" }).press("Enter");
        await expect(title("Launch Plans Without Drift")).toBeFocused();
        await expect(article.locator("blockquote")).toContainText("short plan");
        await page.goBack();
        await expect(headline).toBeFocused();
        await link("Read No-Code Systems That Scale").click();
        await expect(title("No-Code Systems That Scale")).toBeFocused();
        await link("Blog").press("Enter");
        await expect(title("Blog")).toBeFocused();
        await expect(page.getByRole("link", { name: /^Read / })).toHaveCount(15);
        await link("Read What's New in Daymark 3.2").click();
        await expect(headline).toBeFocused();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
