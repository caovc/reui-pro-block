import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });
test.describe.configure({ timeout: 30000, retries: 0 });

async function expose(page: Page, viewport: Locator, header: Locator) {
  const target = await header.evaluate((node) => {
    const viewport = node.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
    const table = node.closest("table")!;
    const start = table.querySelector('th[data-col-id="metric"]')!.getBoundingClientRect().width;
    const end = table.querySelector('th[data-col-id="total"]')!.getBoundingClientRect().width;
    const box = node.getBoundingClientRect();
    const visible = viewport.getBoundingClientRect();
    return Math.round(
      Math.max(
        0,
        Math.min(
          viewport.scrollWidth - viewport.clientWidth,
          viewport.scrollLeft +
            box.x +
            box.width / 2 -
            visible.x -
            start -
            (viewport.clientWidth - start - end) / 2,
        ),
      ),
    );
  });
  const current = await viewport.evaluate((node) => node.scrollLeft);
  const box = await viewport.boundingBox();
  if (!box) throw new Error("The actual grid viewport is required");
  if (Math.abs(target - current) >= 0.5) {
    await viewport.hover({ position: { x: box.width / 2, y: 130 } });
    await page.mouse.wheel(target - current, 0);
    await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBeCloseTo(target, 0);
  }
}

async function paint(header: Locator) {
  return header.evaluate((node) => {
    const rect = (box: DOMRect) => ({
      left: box.left,
      top: box.top,
      right: box.right,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
    });
    const clips = [node, node.closest("th")!].map((element) => ({
      label: element.tagName,
      x: true,
      y: true,
      ...rect(element.getBoundingClientRect()),
    }));
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      const css = getComputedStyle(parent);
      const x = /^(hidden|clip|auto|scroll)$/.test(css.overflowX);
      const y = /^(hidden|clip|auto|scroll)$/.test(css.overflowY);
      if (x || y) {
        const b = parent.getBoundingClientRect();
        clips.push({
          label: parent.tagName + "." + parent.className,
          x,
          y,
          left: b.left + parent.clientLeft,
          right: b.left + parent.clientLeft + parent.clientWidth,
          top: b.top + parent.clientTop,
          bottom: b.top + parent.clientTop + parent.clientHeight,
          width: parent.clientWidth,
          height: parent.clientHeight,
        });
      }
    }
    const parts = [...node.querySelectorAll("strong,small")].map((part) => {
      const characters = [];
      const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        for (let index = 0; index < (text.textContent?.length ?? 0); index++) {
          const char = text.textContent![index];
          if (!char.trim()) continue;
          const range = document.createRange();
          range.setStart(text, index);
          range.setEnd(text, index + 1);
          for (const box of [...range.getClientRects()].filter(
            (box) => box.width > 0 && box.height > 0,
          )) {
            const reasons = [];
            for (const clip of clips) {
              if (clip.x && (box.left < clip.left - 0.5 || box.right > clip.right + 0.5))
                reasons.push("horizontal " + clip.label);
              if (clip.y && (box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5))
                reasons.push("vertical " + clip.label);
            }
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            if (!hit || !node.contains(hit)) reasons.push("covered or outside viewport");
            characters.push({ char, box: rect(box), reasons });
          }
        }
      }
      return {
        text: part.textContent?.trim(),
        characters,
        clipped: characters.filter((char) => char.reasons.length),
      };
    });
    const css = getComputedStyle(node);
    return {
      text: node.textContent,
      box: rect(node.getBoundingClientRect()),
      font: css.font,
      padding: css.padding,
      letterSpacing: css.letterSpacing,
      textTransform: css.textTransform,
      parts,
    };
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["sera", "nova"]) {
    for (const width of [390, 1440]) {
      test(`Merchant Mix headers ${primitive} ${style} ${width}px paint all category and SKU text across native scrolling`, async ({
        page,
        baseURL,
      }, info) => {
        if (!baseURL) throw new Error("An immutable Merchant preview is required");
        const origin = new URL("./", baseURL);
        if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
        const entry = new URL(primitive === "base" ? "base/" : "./", origin);
        const query = new URLSearchParams({
          preset: JSON.stringify({ primitive, style, mode: "light" }),
        });
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        await page.goto(`${entry}#/template-preview/merchant/assortment/mix?${query}`);
        const root = page.locator('[data-merchant-assortment="mix"]');
        await expect(root.locator('tbody tr[data-row-id="share"]')).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        const viewport = root
          .locator('[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]')
          .first();
        const controls = root.locator("[data-merchant-mix-header]");
        await expect(controls).toHaveCount(8);
        const initial = await root.locator("tbody").textContent();
        const proofs = [];
        for (let index = 0; index < 8; index++) {
          const control = controls.nth(index);
          await expose(page, viewport, control);
          proofs.push(await paint(control));
          await control.click();
          await expect(control).toHaveAttribute("aria-pressed", "true");
        }
        expect(await root.locator("tbody").textContent()).toBe(initial);
        await page.screenshot({ path: info.outputPath("merchant-mix-original-right-headers.png") });
        await root.getByRole("button", { name: "Add Category", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Add Category", exact: true });
        await dialog.getByRole("button", { name: "Add Category", exact: true }).click();
        await expect(dialog).toBeHidden();
        const lighting = controls.filter({
          has: page.locator("strong", { hasText: /^Lighting$/ }),
        });
        await expose(page, viewport, lighting);
        proofs.push(await paint(lighting));
        await page.screenshot({ path: info.outputPath("merchant-mix-lighting-header.png") });
        await info.attach("merchant-category-glyph-paint", {
          body: JSON.stringify(proofs),
          contentType: "application/json",
        });
        const clipped = proofs.flatMap((proof) =>
          proof.parts.flatMap((part) =>
            part.clipped.map((char) => ({ header: proof.text, part: part.text, ...char })),
          ),
        );
        expect(clipped).toEqual([]);
      });
    }
  }
}
