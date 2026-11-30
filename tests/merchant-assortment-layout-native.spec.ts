import { expect, test, type Page } from "@playwright/test";

test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });
test.describe.configure({ timeout: 30000, retries: 0 });

async function bounds(page: Page) {
  return page.locator("[data-merchant-assortment]").evaluate((root) => {
    const frame = root.querySelector<HTMLElement>(".merchant-assortment-frame")!;
    const header = frame.querySelector("header")!;
    return {
      viewport: innerWidth,
      outerWidth: document.documentElement.scrollWidth,
      frame: frame.getBoundingClientRect().toJSON(),
      actions: [...header.querySelectorAll("button")].map((button) => {
        const box = button.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return {
          name: button.getAttribute("aria-label") ?? button.textContent?.trim(),
          box: box.toJSON(),
          hit: top === button || (!!top && button.contains(top)),
          disabled: button.disabled,
        };
      }),
    };
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["sera", "nova"]) {
    for (const width of [390, 1440]) {
      test(`Merchant assortment layout ${primitive} ${style} ${width}px keeps real controls usable`, async ({
        page,
        baseURL,
      }, info) => {
        if (!baseURL) throw new Error("A frozen Merchant preview is required");
        const faults: string[] = [];
        page.on("pageerror", (error) => faults.push(error.message));
        page.on("console", (message) => {
          if (["error", "warning"].includes(message.type())) faults.push(message.text());
        });
        const origin = new URL("./", baseURL);
        if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
        const entry = new URL(primitive === "base" ? "base/" : "./", origin);
        const preset = new URLSearchParams({
          preset: JSON.stringify({ primitive, style, mode: "light" }),
        });
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        const proofs = [];
        for (const path of ["lines", "mix"]) {
          await page.goto(
            `${entry}#/template-preview/merchant/assortment/${path}?${preset}${path === "lines" ? "&category=coffee&period=4" : ""}`,
          );
          const root = page.locator(`[data-merchant-assortment="${path}"]`);
          await expect(root).toBeVisible();
          await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
          await page.evaluate(() => document.fonts.ready);
          await expect(root.locator("tbody tr[data-row-id]").first()).toBeInViewport();
          const proof = await bounds(page);
          expect(proof.outerWidth).toBeLessThanOrEqual(width + 1);
          expect(proof.frame.x).toBeGreaterThanOrEqual(0);
          expect(proof.frame.right).toBeLessThanOrEqual(width + 1);
          for (const action of proof.actions) {
            expect(action.box.width, action.name).toBeGreaterThan(20);
            expect(action.box.x, action.name).toBeGreaterThanOrEqual(0);
            expect(action.box.right, action.name).toBeLessThanOrEqual(width);
            if (!action.disabled) expect(action.hit, action.name).toBe(true);
          }
          proofs.push({ path, ...proof });
          await page.screenshot({ path: info.outputPath(`merchant-${path}-initial.png`) });
          if (path === "mix") {
            const budget = page.getByLabel("Working stock budget", { exact: true });
            const trigger = root.getByRole("button", { name: "Mix planning options", exact: true });
            if (width === 390) {
              await expect(budget).toHaveCount(0);
              await trigger.click();
            }
            await expect(budget).toBeVisible();
            await page.getByRole("button", { name: "Update Costs", exact: true }).click();
            await expect(
              page.getByRole("button", { name: "Costs Reviewed", exact: true }),
            ).toBeVisible();
            await page.screenshot({ path: info.outputPath("merchant-mix-cost-controls.png") });
            if (width === 390) {
              await page.keyboard.press("Escape");
              await expect(trigger).toBeFocused();
            }
            await root.getByRole("button", { name: "Add Category", exact: true }).click();
            const dialog = page.getByRole("dialog", { name: "Add Category", exact: true });
            await expect(
              dialog.getByRole("combobox", { name: "Category", exact: true }),
            ).toContainText("Lighting");
            await dialog.getByRole("button", { name: "Add Category", exact: true }).click();
            await expect(dialog).toBeHidden();
            await expect(
              root
                .locator(".merchant-mix-stages")
                .getByText("On hold", { exact: true })
                .locator(".."),
            ).toContainText("1");
            const viewport = root
              .locator('[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]')
              .first();
            const state = await viewport.evaluate((node) => ({
              left: node.scrollLeft,
              max: node.scrollWidth - node.clientWidth,
            }));
            if (state.max > state.left) {
              await viewport.hover({ position: { x: 200, y: 150 } });
              await page.mouse.wheel(state.max - state.left, 0);
              await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBe(state.max);
            }
            const heldIndex = await root
              .locator('thead th[data-col-id="lighting"]')
              .evaluate((node) => [...node.parentElement!.children].indexOf(node));
            const held = root.locator('tbody tr[data-row-id="order"] td').nth(heldIndex);
            await expect(held).toHaveText("On hold");
            await expect(held).toBeInViewport();
            const heading = await root
              .locator('tbody tr[data-row-id="target"] .merchant-mix-row-heading')
              .evaluate((node) => {
                const icon = node.querySelector("svg")!.getBoundingClientRect();
                const title = node.querySelector("strong")!.getBoundingClientRect();
                return { icon: icon.toJSON(), title: title.toJSON() };
              });
            expect(heading.icon.right).toBeLessThanOrEqual(heading.title.left);
            expect(
              Math.abs(
                (heading.icon.top + heading.icon.bottom) / 2 -
                  (heading.title.top + heading.title.bottom) / 2,
              ),
            ).toBeLessThanOrEqual(2);
            await page.screenshot({ path: info.outputPath("merchant-mix-held-right.png") });
          }
        }
        await info.attach("merchant-responsive-controls", {
          body: JSON.stringify({ proofs, faults }),
          contentType: "application/json",
        });
        expect(faults).toEqual([]);
      });
    }
  }
}
