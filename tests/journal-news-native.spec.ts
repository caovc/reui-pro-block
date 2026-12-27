import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "blog-4 " +
        primitive +
        " " +
        width +
        "px stacked frames, grayscale motion and category archive",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "blog", 4);
        const link = (name: string) => page.getByRole("link", { name, exact: true });
        const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });

        await expect(title("News & Insights")).toBeVisible();
        const cards = page.getByRole("article");
        await expect(cards).toHaveCount(3);
        await expect(cards.first().locator('[data-slot="frame-panel"]')).toHaveCount(2);
        await expect(cards.nth(1).locator('[data-slot="frame-panel-footer"]')).toContainText(
          "Nora Vale",
        );
        await expect(cards.last()).toContainText("Interface Engineer");
        const image = cards.nth(1).locator("img");
        await expect(image).toHaveCSS("filter", /grayscale\(1\)/);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await cards.nth(1).getByRole("link").first().hover();
        await expect
          .poll(() =>
            image.evaluate(
              (el) => el.getBoundingClientRect().width / (el as HTMLImageElement).offsetWidth,
            ),
          )
          .toBeGreaterThan(1.03);
        await expect(image).toHaveCSS("filter", /grayscale\(1\)/);
        await link("Design Systems").press("Enter");
        await expect(title("Design Systems")).toBeFocused();
        await expect(link("Read Rethinking Our Color System")).toBeVisible();
        await expect(link("Read Prototype to Production")).toHaveCount(0);
        await link("Read Token Rhythm").click();
        await expect(title("Token Rhythm")).toBeFocused();
        await page.goBack();
        await expect(title("Design Systems")).toBeVisible();
        await link("Back to blog").click();
        await expect(link("Design Systems")).toBeFocused();
        const read = cards
          .last()
          .getByRole("link", { name: "Read Critique Before Shipping" })
          .last();
        await read.click();
        await expect(title("Critique Before Shipping")).toBeFocused();
        await link("Blog").click();
        await expect(read).toBeFocused();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
