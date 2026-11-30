import { expect, test } from "@playwright/test";

test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });
test.describe.configure({ timeout: 30000, retries: 0 });

const styles = ["nova", "vega", "maia", "lyra", "mira", "luma", "sera", "rhea"] as const;

for (const primitive of ["radix", "base"] as const) {
  for (const style of styles) {
    for (const width of [390, 1440]) {
      test(`Robot Fleet ${primitive} ${style} ${width}px keeps inner Fleet controls in the viewport`, async ({
        page,
        baseURL,
      }, info) => {
        if (!baseURL) throw new Error("The registered Robot Fleet main-site preview is required");
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const faults: string[] = [];
        page.on("pageerror", (error) => faults.push(error.message));
        page.on("console", (message) => {
          if (["warning", "error"].includes(message.type())) faults.push(message.text());
        });
        const root = new URL("./", baseURL);
        if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
        const url = new URL(primitive === "base" ? "base/" : "./", root);
        const query = new URLSearchParams({
          preset: JSON.stringify({ primitive, style, mode: "light" }),
        });
        url.hash = `/template-preview/robot-fleet/robots?${query}`;
        await page.goto(url.href, { waitUntil: "load" });
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
        await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
        const fleet = page.getByRole("region", { name: "Fleet status", exact: true });
        await expect(fleet).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const bounds = await page.locator(".robot-fleet-page-surface").evaluate((surface) => {
          const content = surface.querySelector('[data-slot="tabs-content"]');
          if (!content) throw new Error("The real Fleet content is required");
          const box = surface.getBoundingClientRect();
          const padding = getComputedStyle(surface);
          return {
            left: box.x + parseFloat(padding.paddingLeft),
            right: box.right - parseFloat(padding.paddingRight),
            clientWidth: content.clientWidth,
            scrollWidth: content.scrollWidth,
            children: [...content.children].map((child) => {
              const rect = child.getBoundingClientRect();
              return { left: rect.x, right: rect.right };
            }),
          };
        });
        // The outer shell clips overflow. Its scrollWidth alone missed the
        // original Sera phone regression, so inspect the actual inner grid.
        expect(bounds.scrollWidth).toBeLessThanOrEqual(bounds.clientWidth + 1);
        for (const child of bounds.children) {
          expect(child.left).toBeGreaterThanOrEqual(bounds.left - 1);
          expect(child.right).toBeLessThanOrEqual(bounds.right + 1);
        }
        const add = page.getByRole("button", { name: "Add robot", exact: true });
        const addBounds = await add.boundingBox();
        expect(addBounds).not.toBeNull();
        expect(addBounds!.x + addBounds!.width).toBeLessThanOrEqual(bounds.right + 1);
        await info.attach("robot-fleet-inner-width", {
          body: JSON.stringify(bounds, null, 2),
          contentType: "application/json",
        });
        await info.attach("robot-fleet-initial", {
          body: await page.screenshot({ animations: "disabled" }),
          contentType: "image/png",
        });
        const choices = page.locator(".robot-fleet-list-controls .robot-fleet-choices");
        await choices
          .locator("[data-slot=toggle-group-item]")
          .filter({ hasText: /^Needs attention$/ })
          .click();
        await expect(page.locator(".robot-fleet-robot-card")).toHaveCount(5);
        await choices.locator("[data-slot=toggle-group-item]").filter({ hasText: /^All$/ }).click();
        await expect(page.locator(".robot-fleet-robot-card")).toHaveCount(18);
        await add.click();
        const dialog = page.getByRole("dialog", { name: "Add robot", exact: true });
        await expect(dialog.getByRole("button", { name: "Add robot", exact: true })).toBeDisabled();
        await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(add).toBeFocused();
        await fleet.getByRole("link", { name: "Open alerts", exact: true }).click();
        await expect(page.getByRole("tab", { name: "Open", exact: true })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        expect(faults).toEqual([]);
      });
    }
  }
}
