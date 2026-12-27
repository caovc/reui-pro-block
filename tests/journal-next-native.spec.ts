import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "blog-6 " +
        primitive +
        " " +
        width +
        "px breadcrumb, byline, topic badges, author archive and Read Next",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "blog", 6);
        const link = (name: string) => page.getByRole("link", { name, exact: true });
        const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });

        const headline = title("What's New in Daymark 3.2");
        await expect(headline).toBeVisible();
        const article = page.getByRole("article");
        const hero = await article.locator("img").boundingBox();
        const heading = await headline.boundingBox();
        expect(hero!.y).toBeGreaterThan(heading!.y + heading!.height);
        expect(hero!.width / hero!.height).toBeCloseTo(1.6, 2);
        await expect(article.getByRole("navigation", { name: "breadcrumb" })).toContainText(
          "Product Update",
        );
        await expect(article).toContainText("daily planning");
        await expect(article.locator("blockquote")).toHaveCount(0);
        await expect(article.locator('[data-slot="badge"]')).toHaveText([
          "Release Notes",
          "Boards",
          "Saved Views",
        ]);
        // The outer preview is named “Read Next Post” and includes the byline and breadcrumb.
        const related = article.getByRole("region", { name: "Read Next", exact: true });
        await expect(
          related.getByRole("heading", { level: 2, name: "Read Next", exact: true }),
        ).toBeVisible();
        const cards = related.getByRole("link");
        await expect(cards).toHaveCount(2);
        const tops = await cards.evaluateAll((links) =>
          links.map((link) => link.getBoundingClientRect().top),
        );
        expect(new Set(tops).size).toBe(width === 1440 ? 1 : 2);
        await cards.first().press("Enter");
        await expect(title("Cutting Cold Start Latency")).toBeFocused();
        await expect(article).toContainText("Measure the First Useful Action");
        await page.goBack();
        await expect(headline).toBeFocused();
        await link("More articles by Mira Stone").click();
        await expect(title("More from Mira Stone")).toBeFocused();
        await expect(link("Read Cutting Cold Start Latency")).toHaveCount(0);
        await expect(link("Read Prototype to Production")).toBeVisible();
        await link("Read Shipping Rituals").press("Enter");
        await expect(title("Shipping Rituals")).toBeFocused();
        await link("Blog").click();
        await expect(title("Blog")).toBeFocused();
        await link("Back to article").press("Enter");
        await expect(headline).toBeFocused();
        await cards.last().click();
        await expect(title("Rethinking Our Color System")).toBeFocused();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
