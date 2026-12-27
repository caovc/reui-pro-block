import { expect, test } from "@playwright/test";
import { openMarketing, selectMarketingTab } from "./application-marketing-helpers";
import { button } from "./invite-helpers";
import { completeRequest } from "./callout-helpers";
test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-10 " +
        primitive +
        " " +
        width +
        "px builder roster, local design frames and editable Cursor handoff",
      async ({ page }) => {
        await page.addInitScript((available) => {
          Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: available
              ? {
                  writeText: async (text: string) => {
                    document.documentElement.dataset.brief = text;
                  },
                }
              : undefined,
          });
        }, width !== 320);

        await openMarketing(page, primitive, width, "cta", 10);
        const root = page.locator('[data-marketing="cta-10"]');

        await expect(root.getByText("Ready to Build?")).toBeVisible();
        const builders = root.locator('[data-slot="avatar-group"]');
        await expect(builders.getByRole("img")).toHaveCount(9);
        const visible = await builders
          .getByRole("img")
          .evaluateAll((images) => images.map((el) => el.getBoundingClientRect().y));
        expect(new Set(visible).size).toBe(1);
        const preview = button(root, "Preview in Figma");
        await expect(preview.locator("span[aria-hidden]")).toHaveCSS("mask-image", /^url\(/);
        const start = button(root, "Start with Cursor");
        const [figma, cursor] = await Promise.all([preview.boundingBox(), start.boundingBox()]);
        if (!figma || !cursor) throw new Error("Missing handoff triggers");
        if (width === 320) expect(cursor.y).toBeGreaterThan(figma.y);
        else expect(cursor.y).toBeCloseTo(figma.y, 0);
        await preview.press("Enter");
        const design = page.getByRole("dialog", { name: "Preview in Figma", exact: true });
        await expect(design.getByRole("tabpanel")).toContainText("$24,800");
        const frames = design.getByRole("tablist", { name: "Design frames" });
        await expect(frames.getByRole("tab")).toHaveCount(3);
        expect(
          await frames.evaluate((list) => {
            const box = list.getBoundingClientRect();
            return Array.from(list.querySelectorAll('[role="tab"]')).every((tab) => {
              const rect = tab.getBoundingClientRect();
              return (
                rect.left >= box.left &&
                rect.right <= box.right &&
                tab.scrollWidth <= tab.clientWidth
              );
            });
          }),
        ).toBe(true);
        await design.getByText("Month", { exact: true }).click();
        await expect(design.getByRole("tabpanel")).toContainText("$98,450");
        await selectMarketingTab(design, "Team", "Team members");
        await selectMarketingTab(design, "Security", "Protected");
        await button(design, "Console notifications").click();
        await expect(design.getByRole("status")).toContainText("You’re all caught up");
        expect(await design.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
        await completeRequest(button(design, "Use this design"), "Your next chapter starts here");
        await page.keyboard.press("Escape");
        await expect(preview).toBeFocused();
        await start.press("Enter");
        const handoff = page.getByRole("dialog", { name: "Start with Cursor", exact: true });
        const brief = handoff.getByRole("textbox", { name: "Project brief" });
        const initial = await brief.inputValue();
        await brief.fill("  ");
        await expect(button(handoff, "Copy brief")).toBeDisabled();
        await brief.fill("Build a weekly report with keyboard navigation.");
        await button(handoff, "Copy brief").click();
        if (width === 320) {
          await expect(handoff.getByRole("status")).toContainText("manually");
          await expect(brief).toBeFocused();
        } else {
          await expect(handoff.getByRole("status")).toContainText("Brief copied.");
          expect(await page.evaluate(() => document.documentElement.dataset.brief)).toBe(
            await brief.inputValue(),
          );
        }
        await button(handoff, "Reset").click();
        await expect(brief).toBeFocused();
        await expect(brief).toHaveValue(initial);
        await page.keyboard.press("Escape");
        await expect(start).toBeFocused();

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
