import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { button } from "./invite-helpers";
import { browseBlocks, checkDocumentation } from "./callout-helpers";
test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-17 " +
        primitive +
        " " +
        width +
        "px half-star pill, sample review filters, docs and block gallery",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "cta", 17);
        const root = page.locator('[data-marketing="cta-17"]');

        await expect(root.locator('[data-slot="icon-tile"]')).toBeVisible();
        const reviews = button(root, "Read reviews, rated 4.6 out of 5 from 2600+ reviews");
        const stars = reviews.locator('[data-slot="rating-star-filled"]');
        await expect(stars).toHaveCount(5);
        expect(
          await stars.evaluateAll((nodes) => nodes.map((el) => el.parentElement?.style.width)),
        ).toEqual(["100%", "100%", "100%", "100%", "50%"]);
        await expect(reviews).toContainText("4.6");
        const [icons, label] = await Promise.all([
          reviews.locator('[data-slot="rating"]').boundingBox(),
          reviews.getByText("From 2600+ Reviews", { exact: false }).boundingBox(),
        ]);
        if (!icons || !label) throw new Error("Missing review detail");
        if (width === 1440) expect(label.x).toBeGreaterThan(icons.x + icons.width);
        else expect(label.y).toBeGreaterThanOrEqual(icons.y + icons.height);
        await reviews.press("Enter");
        const panel = page.getByRole("dialog", { name: "Builder reviews" });
        const comments = panel.getByRole("list", { name: "Sample reviews" }).getByRole("listitem");
        await expect(comments).toHaveCount(3);
        await panel.getByText("4 stars", { exact: true }).click();
        await expect(comments).toHaveCount(1);
        await expect(comments.first()).toContainText("Leon Vargas");
        await panel.getByText("5 stars", { exact: true }).press("Space");
        await expect(comments).toHaveCount(2);
        await panel.getByText("All", { exact: true }).click();
        await expect(comments).toHaveCount(3);
        await page.keyboard.press("Escape");
        await expect(reviews).toBeFocused();
        await browseBlocks(root, "View Blocks");
        await checkDocumentation(root, "Read Docs");

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
