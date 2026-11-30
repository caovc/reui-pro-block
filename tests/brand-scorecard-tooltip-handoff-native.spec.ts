import { expect, test } from "@playwright/test";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["sera", "nova"] as const) {
    test(`Brand tooltip ${primitive} ${style} 1440px hands native hover to adjacent brands`, async ({
      page,
      baseURL,
    }, info) => {
      if (!baseURL) throw new Error("A frozen Brand scorecard preview is required.");
      const origin = new URL("./", baseURL);
      if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
      const entry = new URL(primitive === "base" ? "base/" : "./", origin);
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") faults.push(message.text());
      });
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(
        `${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode: "light" }) })}`,
      );
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      const root = page.locator('[data-merch-review="brand-scorecard"]');
      await expect(root.locator('[data-slot="data-grid-table"]')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const fieldnote = root.getByRole("button", { name: "Review Fieldnote Supply", exact: true });
      const mossvale = root.getByRole("button", { name: "Review Mossvale Workshop", exact: true });
      const tooltip = (name: string) =>
        page.locator('[data-slot="tooltip-content"]').filter({ hasText: name });
      const prior = tooltip("Fieldnote Supply");
      const next = tooltip("Mossvale Workshop");
      await fieldnote.hover();
      await expect(prior).toHaveCount(1);
      await expect(prior).toBeVisible();
      // This is one native movement between adjacent triggers, with the prior
      // tooltip still open. Moving away first would hide a blocked handoff.
      await mossvale.hover();
      await expect(next).toHaveCount(1);
      await expect(next).toBeVisible();
      await expect(prior).toBeHidden();
      await page.screenshot({ path: info.outputPath("adjacent-brand-tooltip.png") });
      // Tooltip content remains hoverable, including after crossing the gap.
      await next.hover();
      await expect(next).toBeVisible();
      await page.screenshot({ path: info.outputPath("hovered-tooltip-content.png") });
      await page.mouse.move(1432, 992, { steps: 16 });
      await expect(prior).toBeHidden();
      await expect(next).toBeHidden();
      await mossvale.click();
      const sheet = page.getByRole("dialog", { name: "Mossvale Workshop", exact: true });
      await expect(sheet).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
      await expect(mossvale).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(next).toBeHidden();
      await expect(mossvale).toBeFocused();
      expect(faults).toEqual([]);
    });
  }
}
