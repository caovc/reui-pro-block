import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "blog-1 " +
        primitive +
        " " +
        width +
        "px index covers, headings, footers and direct reading links",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "blog", 1);
        const link = (name: string) => page.getByRole("link", { name, exact: true });
        const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });

        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(3);
        await expect(title("News, Insights, Field Notes")).toBeVisible();
        await expect(cards.first()).toContainText("May 28, 2026");
        await expect(cards.first()).toContainText("5 min read");
        await expect(cards.nth(1)).toContainText("Platform Engineer");
        await expect(cards.last()).toContainText("Design Systems");
        const tops = await cards.evaluateAll((cards) =>
          cards.map((entry) => entry.getBoundingClientRect().top),
        );
        expect(new Set(tops).size).toBe(width === 1440 ? 1 : 3);
        const hash = new URL(page.url()).hash;
        for (let i = 0; i < 3; i++) {
          const card = cards.nth(i);
          const links = card.getByRole("link");
          await expect(links).toHaveCount(3);
          const hrefs = await links.evaluateAll((items) =>
            items.map((item) => (item as HTMLAnchorElement).href),
          );
          expect(new Set(hrefs).size).toBe(1);
          const image = card.locator("img");
          await expect
            .poll(() => image.evaluate((image) => (image as HTMLImageElement).naturalWidth))
            .toBeGreaterThan(1000);
          const frame = await card.locator('[data-slot="aspect-ratio"]').boundingBox();
          expect(frame!.width / frame!.height).toBeCloseTo(1.6, 2);
          const entry = links.nth(i);
          await entry.press("Enter");
          const headline = title(
            [
              "What's New in Daymark 3.2",
              "Cutting Cold Start Latency",
              "Rethinking Our Color System",
            ][i],
          );
          await expect(headline).toBeFocused();
          expect(new URL(page.url()).hash).toBe(hash);
          await expect(
            page.getByRole("region", { name: "Read Next" }).getByRole("link"),
          ).toHaveCount(2);
          if (i === 1) await page.goBack();
          else await link("Blog").click();
          await expect(entry).toBeFocused();
        }
        await link("Cutting cold start latency").click();
        await page.reload();
        await expect(title("Cutting Cold Start Latency")).toBeVisible();
        await link("Blog").press("Enter");
        await expect(title("News, Insights, Field Notes")).toBeVisible();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
