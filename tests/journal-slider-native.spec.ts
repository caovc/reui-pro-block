import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "blog-3 " +
        primitive +
        " " +
        width +
        "px responsive carousel, last visible progress and preserved slide",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "blog", 3);
        const link = (name: string) => page.getByRole("link", { name, exact: true });
        const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });

        const rail = page.getByRole("region", { name: "Featured articles" });
        const visible = width === 1440 ? 3 : 1;
        const previous = rail.getByRole("button", { name: "Previous articles" });
        const next = rail.getByRole("button", { name: "Next articles" });
        const bar = rail.getByRole("progressbar");
        const articles = rail.getByRole("article");
        const check = async (start: number, count = visible) => {
          const text = "Showing articles " + (start + 1) + " to " + (start + count) + " of 6";
          await expect(bar).toHaveAccessibleName(text);
          await expect(rail.getByRole("status")).toHaveText(text);
          await expect(articles).toHaveCount(count);
          await expect(rail.getByRole("link")).toHaveCount(count * 3);
          expect(Number(await bar.getAttribute("aria-valuenow"))).toBeCloseTo(
            ((start + count) * 100) / 6,
            1,
          );
        };
        await expect(title("Notes & Insights")).toBeVisible();
        await expect(rail.locator('[data-slot="carousel-item"]')).toHaveCount(6);
        await check(0);
        await expect(bar).toHaveCSS("height", "1px");
        await expect(previous).toBeDisabled();
        await expect(next).toBeEnabled();
        await link("Interfaces That Earn Trust").press("ArrowRight");
        await expect(rail).toBeFocused();
        await check(1);
        await previous.click();
        await check(0);
        await next.press("Enter");
        await check(1);
        const category = link("View Product Strategy articles");
        await category.click();
        await expect(title("Product Strategy")).toBeFocused();
        await expect(link("Read Launch Plans Without Drift")).toBeVisible();
        await expect(link("Read No-Code Systems That Scale")).toHaveCount(0);
        await link("Back to blog").press("Enter");
        await expect(category).toBeFocused();
        await check(1);
        await link("Launch Plans Without Drift").press("Enter");
        await expect(title("Launch Plans Without Drift")).toBeFocused();
        await link("Blog").click();
        await expect(link("Launch Plans Without Drift")).toBeFocused();
        await check(1);
        await page.emulateMedia({ reducedMotion: "reduce" });
        for (let i = 2; i <= 6 - visible; i++) {
          await next.click();
          await check(i);
        }
        await expect(next).toBeDisabled();
        await expect(link("Read Web Builds With Staying Power")).toBeInViewport();
        await rail.press("ArrowLeft");
        await check(5 - visible);
        if (width === 1440) {
          await page.setViewportSize({ width: 780, height: 950 });
          await check(2, 2);
          await page.setViewportSize({ width: 1440, height: 1000 });
          await check(2, 3);
        }

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
