import { expect, test, type Locator, type Page } from "@playwright/test";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

async function tabTo(page: Page, target: Locator, backwards = false) {
  for (let step = 0; step < 12; step++) {
    if (await target.evaluate((node) => node === document.activeElement)) return;
    await page.keyboard.press(backwards ? "Shift+Tab" : "Tab");
  }
  await expect(target).toBeFocused();
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["sera", "nova"] as const) {
    test(`Brand Escape ${primitive} ${style}: sheet return, fresh pointer and keyboard refocus remain usable`, async ({
      page,
      baseURL,
    }, info) => {
      if (!baseURL) throw new Error("A frozen Brand scorecard preview is required.");
      const origin = new URL("./", baseURL);
      if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
      const entry = new URL(primitive === "base" ? "base/" : "./", origin);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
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
      const northfork = root.getByRole("button", { name: "Review Northfork Goods", exact: true });
      const popup = (name: string) =>
        page.locator('[data-slot="tooltip-content"]').filter({ hasText: name });
      const current = popup("Mossvale Workshop");

      await page.mouse.move(1432, 992);
      await fieldnote.focus();
      await tabTo(page, mossvale);
      await expect(current).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(current).toBeHidden();
      await expect(mossvale).toBeFocused();

      // A new physical hover must work while the dismissed trigger retains focus.
      await mossvale.hover();
      await expect(current).toBeVisible();
      await current.hover();
      await expect(current).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(current).toBeHidden();
      await expect(mossvale).toBeFocused();
      await page.mouse.move(1432, 992, { steps: 16 });
      await fieldnote.hover();
      await expect(popup("Fieldnote Supply")).toBeVisible();
      await mossvale.hover();
      await expect(current).toBeVisible();
      await expect(popup("Fieldnote Supply")).toBeHidden();

      // Keep the pointer at the Review button while the keyboard closes its Sheet.
      // Release the first Escape after native focus restoration, then dismiss again
      // before waiting for the Sheet's other closing state assertions.
      await mossvale.click();
      const sheet = page.getByRole("dialog", { name: "Mossvale Workshop", exact: true });
      await expect(sheet).toBeVisible();
      await page.keyboard.down("Escape");
      await page.waitForFunction(
        () => document.activeElement?.getAttribute("aria-label") === "Review Mossvale Workshop",
        undefined,
        { polling: 1, timeout: 5000 },
      );
      await page.keyboard.up("Escape");
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
      await expect(current).toBeHidden();
      await expect(mossvale).toBeFocused();
      // Observe beyond the provider's native 300ms skip-delay window so a queued
      // stationary-pointer hover cannot reopen after the first hidden observation.
      const samples = await page.evaluate(async () => {
        const observations: { elapsed: number; open: boolean }[] = [];
        const started = performance.now();
        do {
          await new Promise(requestAnimationFrame);
          const content = [...document.querySelectorAll('[data-slot="tooltip-content"]')].find(
            (node) => node.textContent === "Mossvale Workshop",
          );
          observations.push({
            elapsed: performance.now() - started,
            open: Boolean(
              content &&
              (content.hasAttribute("data-open") ||
                ["delayed-open", "instant-open"].includes(
                  content.getAttribute("data-state") ?? "",
                )),
            ),
          });
        } while (performance.now() - started < 350);
        return observations;
      });
      await info.attach("post-escape-hover-window", {
        body: JSON.stringify(samples, null, 2),
        contentType: "application/json",
      });
      expect(samples.some((sample) => sample.open)).toBe(false);
      await expect(mossvale).toBeFocused();

      const bounds = await mossvale.boundingBox();
      expect(bounds).not.toBeNull();
      await page.mouse.move(bounds!.x + bounds!.width / 2 + 2, bounds!.y + bounds!.height / 2);
      await expect(current).toBeVisible();
      await page.mouse.move(1432, 992, { steps: 16 });
      await expect(current).toBeHidden();
      await tabTo(page, northfork);
      await expect(popup("Northfork Goods")).toBeVisible();
      await tabTo(page, mossvale, true);
      await expect(current).toBeVisible();
      await expect(popup("Northfork Goods")).toBeHidden();
      await page.keyboard.press("Escape");
      await expect(current).toBeHidden();
      await expect(mossvale).toBeFocused();
      await page.screenshot({ path: info.outputPath("brand-escape-and-refocus.png") });
      expect(errors).toEqual([]);
    });
  }
}
