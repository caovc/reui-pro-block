import { expect, test, type Locator, type Page } from "@playwright/test";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

async function expose(page: Page, viewport: Locator, header: Locator) {
  const target = await header.evaluate((node) => {
    const viewport = node.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
    const box = viewport.getBoundingClientRect();
    const cell = node.getBoundingClientRect();
    return Math.round(
      Math.max(
        0,
        Math.min(
          viewport.scrollWidth - viewport.clientWidth,
          viewport.scrollLeft + cell.x + cell.width / 2 - box.x - viewport.clientWidth / 2,
        ),
      ),
    );
  });
  const box = await viewport.boundingBox();
  if (!box) throw new Error("The real grid viewport is required.");
  await viewport.hover({ position: { x: box.width / 2, y: Math.min(300, box.height / 2) } });
  const current = await viewport.evaluate((node) => node.scrollLeft);
  if (current !== target) await page.mouse.wheel(target - current, 0);
  await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBe(target);
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["nova", "sera"] as const) {
    test(`Brand tooltip ${primitive} ${style} 390px paints every opening frame during native horizontal hover`, async ({
      page,
      baseURL,
    }, info) => {
      if (!baseURL) throw new Error("A frozen Brand header preview is required.");
      const origin = new URL("./", baseURL);
      if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
      const entry = new URL(primitive === "base" ? "base/" : "./", origin);
      await page.setViewportSize({ width: 390, height: 844 });
      const faults: string[] = [];
      page.on("pageerror", (error) => faults.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") faults.push(message.text());
      });
      await page.goto(
        `${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode: "light" }) })}`,
      );
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      const root = page.locator('[data-merch-review="brand-scorecard"]');
      const viewport = root
        .locator('[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]')
        .first();
      await expect(root.locator('[data-slot="data-grid-table"]')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      for (const [id, name] of [
        ["bracken", "Bracken & Co"],
        ["fieldnote", "Fieldnote Supply"],
        ["mossvale", "Mossvale Workshop"],
        ["northfork", "Northfork Goods"],
      ]) {
        const header = root.locator(`th[data-col-id="${id}"]`);
        await expose(page, viewport, header);
        // Observe rendered frames before native hover, including the frame on which
        // a positioned popup becomes visible. Waiting until an animation ends would
        // miss the transparent first frame behind the original CI failure.
        await page.evaluate((name) => {
          const probe = {
            running: true,
            samples: [] as {
              text: string;
              opacity: number;
              visibility: string;
              animation: string;
              badAncestors: string[];
            }[],
          };
          (window as unknown as { brandPaintProbe: typeof probe }).brandPaintProbe = probe;
          const sample = () => {
            for (const popup of document.querySelectorAll<HTMLElement>(
              '[data-slot="tooltip-content"]',
            )) {
              if (
                popup.textContent?.trim() !== name ||
                popup.getAttribute("data-state") === "closed"
              )
                continue;
              const box = popup.getBoundingClientRect();
              if (
                box.width <= 1 ||
                box.height <= 1 ||
                box.left < 0 ||
                box.top < 0 ||
                box.right > innerWidth ||
                box.bottom > innerHeight
              )
                continue;
              const css = getComputedStyle(popup);
              if (css.visibility !== "visible" || css.display === "none") continue;
              const badAncestors = [];
              for (let parent = popup.parentElement; parent; parent = parent.parentElement) {
                const style = getComputedStyle(parent);
                if (
                  style.visibility !== "visible" ||
                  style.display === "none" ||
                  Number(style.opacity) !== 1
                )
                  badAncestors.push(parent.tagName);
              }
              probe.samples.push({
                text: popup.textContent,
                opacity: Number(css.opacity),
                visibility: css.visibility,
                animation: css.animationName,
                badAncestors,
              });
            }
            if (probe.running) requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        }, name);
        await header.getByRole("button", { name: `Review ${name}`, exact: true }).hover();
        const tooltip = page.locator('[data-slot="tooltip-content"]').filter({ hasText: name });
        await expect(tooltip).toBeVisible();
        await page.evaluate(
          () =>
            new Promise<void>((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            ),
        );
        const samples = await page.evaluate(() => {
          const probe = (
            window as unknown as { brandPaintProbe: { running: boolean; samples: object[] } }
          ).brandPaintProbe;
          probe.running = false;
          return probe.samples;
        });
        await info.attach(`opening-frames-${id}`, {
          body: JSON.stringify(samples),
          contentType: "application/json",
        });
        expect(samples.length).toBeGreaterThan(0);
        expect(samples).toEqual(
          samples.map(() => ({
            text: name,
            opacity: 1,
            visibility: "visible",
            animation: "none",
            badAncestors: [],
          })),
        );
        await page.screenshot({ path: info.outputPath(`brand-tooltip-${id}.png`) });
        await page.mouse.move(382, 836, { steps: 16 });
        await expect(tooltip).toBeHidden();
      }
      expect(faults).toEqual([]);
    });
  }
}
