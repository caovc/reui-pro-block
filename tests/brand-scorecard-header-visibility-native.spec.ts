import { expect as baseExpect, test, type Locator, type Page } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

const brands = [
  { id: "bracken", name: "Bracken & Co" },
  { id: "fieldnote", name: "Fieldnote Supply" },
  { id: "mossvale", name: "Mossvale Workshop" },
  { id: "northfork", name: "Northfork Goods" },
];

async function open(
  page: Page,
  baseURL: string | undefined,
  primitive: "radix" | "base",
  style: "nova" | "sera",
  width: number,
) {
  if (!baseURL) throw new Error("A frozen Brand header preview is required");
  const origin = new URL("./", baseURL);
  if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
  const entry = new URL(primitive === "base" ? "base/" : "./", origin);
  const query = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(`${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${query}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const root = page.locator('[data-merch-review="brand-scorecard"]');
  await expect(root.locator('[data-slot="data-grid-table"]')).toBeVisible();
  await expect(root.getByRole("combobox", { name: "Chart metric", exact: true })).toContainText(
    "Markdown",
  );
  await page.evaluate(() => document.fonts.ready);
  return root;
}

async function body(root: Locator) {
  return root.locator("tbody tr[data-row-id]").evaluateAll((rows) =>
    rows.map((row) => ({
      id: row.getAttribute("data-row-id"),
      cells: [...(row as HTMLTableRowElement).cells].map((cell) => cell.textContent?.trim()),
    })),
  );
}

async function scrollState(viewport: Locator) {
  return viewport.evaluate((node) => ({
    left: node.scrollLeft,
    max: node.scrollWidth - node.clientWidth,
    width: node.clientWidth,
    top: node.scrollTop,
  }));
}

async function wheelTo(page: Page, viewport: Locator, target: number) {
  const state = await scrollState(viewport);
  const wanted = Math.max(0, Math.min(state.max, Math.round(target)));
  const box = await viewport.boundingBox();
  if (!box) throw new Error("The real grid viewport is required");
  await viewport.hover({ position: { x: box.width / 2, y: Math.min(300, box.height / 2) } });
  if (wanted !== state.left) await page.mouse.wheel(wanted - state.left, 0);
  await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBe(wanted);
  return scrollState(viewport);
}

async function expose(page: Page, viewport: Locator, header: Locator) {
  const target = await header.evaluate((node) => {
    const viewport = node.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
    const cell = node.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    return viewport.scrollLeft + cell.x + cell.width / 2 - bounds.x - viewport.clientWidth / 2;
  });
  await wheelTo(page, viewport, target);
  const bounds = await header.evaluate((node) => {
    const viewport = node.closest<HTMLElement>('[data-slot="scroll-area-viewport"]')!;
    const cell = node.getBoundingClientRect();
    const box = viewport.getBoundingClientRect();
    return {
      left: cell.left,
      right: cell.right,
      clipLeft: box.left,
      clipRight: box.left + viewport.clientWidth,
    };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(bounds.clipLeft - 0.5);
  expect(bounds.right).toBeLessThanOrEqual(bounds.clipRight + 0.5);
}

async function textPaint(target: Locator) {
  return target.evaluate((element) => {
    const rect = (box: DOMRect) => ({
      x: box.x,
      y: box.y,
      right: box.right,
      bottom: box.bottom,
      width: box.width,
      height: box.height,
    });
    const clips = [];
    let painted = true;
    for (let parent: Element | null = element; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const box = parent.getBoundingClientRect();
      if (style.display === "none" || style.visibility !== "visible" || Number(style.opacity) === 0)
        painted = false;
      const x = /^(hidden|clip|auto|scroll)$/.test(style.overflowX);
      const y = /^(hidden|clip|auto|scroll)$/.test(style.overflowY);
      if (x || y)
        clips.push({
          tag: parent.tagName,
          className: parent.getAttribute("class"),
          x,
          y,
          left: box.left + parent.clientLeft,
          right: box.left + parent.clientLeft + parent.clientWidth,
          top: box.top + parent.clientTop,
          bottom: box.top + parent.clientTop + parent.clientHeight,
        });
    }
    const control = element.closest("button");
    const characters = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      let accessibilityCopy = false;
      for (
        let parent = node.parentElement;
        parent && parent !== element;
        parent = parent.parentElement
      ) {
        const box = parent.getBoundingClientRect();
        const style = getComputedStyle(parent);
        if (
          parent.getAttribute("role") === "tooltip" &&
          box.width <= 1 &&
          box.height <= 1 &&
          (style.overflow === "hidden" || style.clip !== "auto")
        )
          accessibilityCopy = true;
      }
      if (accessibilityCopy) continue;
      const value = node.textContent ?? "";
      for (let index = 0; index < value.length; index++) {
        const char = value[index];
        if (!char.trim()) continue;
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + 1);
        // A wrapped character can also report a zero-width line-break fragment.
        // It is not a painted glyph and must not count as clipped label text.
        const glyphs = [...range.getClientRects()].filter((box) => box.width > 0 && box.height > 0);
        if (!glyphs.length)
          characters.push({
            char,
            box: rect(range.getBoundingClientRect()),
            reasons: ["not painted"],
          });
        for (const box of glyphs) {
          const reasons = [];
          if (!painted || box.width <= 0 || box.height <= 0) reasons.push("not painted");
          if (
            box.left < -0.5 ||
            box.right > innerWidth + 0.5 ||
            box.top < -0.5 ||
            box.bottom > innerHeight + 0.5
          )
            reasons.push("outside page viewport");
          for (const clip of clips) {
            if (clip.x && (box.left < clip.left - 0.5 || box.right > clip.right + 0.5))
              reasons.push(`horizontal clip by ${clip.tag}.${clip.className}`);
            if (clip.y && (box.top < clip.top - 0.5 || box.bottom > clip.bottom + 0.5))
              reasons.push(`vertical clip by ${clip.tag}.${clip.className}`);
          }
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          if (control && (!hit || !control.contains(hit)))
            reasons.push("covered by another control or clip");
          characters.push({ char, box: rect(box), reasons });
        }
      }
    }
    const style = getComputedStyle(element);
    return {
      text: element.textContent?.trim(),
      box: rect(element.getBoundingClientRect()),
      scrollWidth: element.scrollWidth,
      scrollHeight: element.scrollHeight,
      clientWidth: element.clientWidth,
      clientHeight: element.clientHeight,
      font: style.font,
      letterSpacing: style.letterSpacing,
      textTransform: style.textTransform,
      clips,
      characters,
      clipped: characters.filter((character) => character.reasons.length > 0),
    };
  });
}

async function centerHit(control: Locator) {
  return control.evaluate((node) => {
    const box = node.getBoundingClientRect();
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return !!hit && node.contains(hit);
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    for (const style of ["sera", "nova"] as const) {
      test(`Brand headers ${primitive} ${style} ${width}px remain fully painted across native horizontal scrolling`, async ({
        page,
        baseURL,
      }, info) => {
        const faults: string[] = [];
        page.on("pageerror", (error) => faults.push(error.message));
        page.on("console", (message) => {
          if (message.type() === "error" || message.type() === "warning")
            faults.push(message.type() + ": " + message.text());
        });
        const root = await open(page, baseURL, primitive, style, width);
        const viewport = root
          .locator('[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]')
          .first();
        const originalBody = await body(root);
        expect(originalBody.length).toBe(18);
        const originalPageScroll = await page.evaluate(() => ({ x: scrollX, y: scrollY }));
        const originalHeaderY = await root
          .locator("thead")
          .evaluate((node) => node.getBoundingClientRect().y);
        const observations = [];
        const defects = [];
        const left = await wheelTo(page, viewport, 0);
        await page.screenshot({ path: info.outputPath("brand-header-left.png") });
        for (const brand of brands) {
          const header = root.locator(`th[data-col-id="${brand.id}"]`);
          await expose(page, viewport, header);
          const label = header.locator(".merch-brand-open > span:last-child");
          await expect(label).toHaveText(brand.name);
          const proof = await textPaint(label);
          expect(proof.characters.length).toBeGreaterThan(0);
          observations.push({ name: brand.name, scroll: await scrollState(viewport), proof });
          if (proof.clipped.length)
            defects.push(
              `${brand.name}: ${proof.clipped.length}/${proof.characters.length} characters clipped; ${proof.clipped[0].reasons.join("; ")}`,
            );
        }
        const right = await wheelTo(page, viewport, left.max);
        const spread = root.locator('th[data-col-id="spread"]');
        const sort = spread.getByRole("button", { name: "Visible brand spread", exact: true });
        await expect(sort).toBeVisible();
        const spreadProof = await textPaint(sort);
        expect(spreadProof.characters.length).toBeGreaterThan(0);
        observations.push({ name: "Visible brand spread", scroll: right, proof: spreadProof });
        if (spreadProof.clipped.length)
          defects.push(
            `Visible brand spread: ${spreadProof.clipped.length}/${spreadProof.characters.length} characters clipped; ${spreadProof.clipped[0].reasons.join("; ")}`,
          );
        await page.screenshot({ path: info.outputPath("brand-header-right.png") });
        await info.attach("brand-header-layout-before-interaction", {
          body: JSON.stringify({ primitive, style, width, left, right, observations, defects }),
          contentType: "application/json",
        });
        await expect(spread).toHaveAttribute("aria-sort", "none");
        expect(await centerHit(sort)).toBe(true);
        await sort.click();
        await expect(spread).toHaveAttribute("aria-sort", "ascending");
        await expect(sort).toBeFocused();
        const ascending = await body(root);
        expect(ascending.map((row) => row.id)).not.toEqual(originalBody.map((row) => row.id));
        await sort.press("Space");
        await expect(spread).toHaveAttribute("aria-sort", "descending");
        const descending = await body(root);
        expect(descending.map((row) => row.id)).not.toEqual(ascending.map((row) => row.id));
        await sort.press("Enter");
        await expect(spread).toHaveAttribute("aria-sort", "none");
        expect(await body(root)).toEqual(originalBody);
        for (const brand of brands) {
          const header = root.locator(`th[data-col-id="${brand.id}"]`);
          await expose(page, viewport, header);
          const review = header.getByRole("button", { name: `Review ${brand.name}`, exact: true });
          expect(await centerHit(review)).toBe(true);
          await review.hover();
          const tooltip = page
            .locator('[data-slot="tooltip-content"]')
            .filter({ hasText: brand.name });
          await expect(tooltip).toHaveCount(1);
          await expect(tooltip).toBeVisible();
          const tooltipProof = await textPaint(tooltip);
          expect(tooltipProof.clipped).toEqual([]);
          await page.mouse.move(width - 8, (width === 390 ? 844 : 1000) - 8, { steps: 16 });
          await expect(tooltip).toBeHidden();
          await review.click();
          const sheet = page.getByRole("dialog", { name: brand.name, exact: true });
          await expect(sheet).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(sheet).toBeHidden();
          await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
          await expect(review).toBeFocused();
          await review.press("Tab");
        }
        const returned = await wheelTo(page, viewport, 0);
        expect(returned.top).toBe(left.top);
        expect(returned.max).toBe(left.max);
        expect(await body(root)).toEqual(originalBody);
        expect(await page.evaluate(() => ({ x: scrollX, y: scrollY }))).toEqual(originalPageScroll);
        expect(await root.locator("thead").evaluate((node) => node.getBoundingClientRect().y)).toBe(
          originalHeaderY,
        );
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await page.screenshot({ path: info.outputPath("brand-header-returned-left.png") });
        await info.attach("brand-header-paint-proof", {
          body: JSON.stringify({
            primitive,
            style,
            width,
            left,
            right,
            returned,
            observations,
            defects,
            faults,
          }),
          contentType: "application/json",
        });
        expect(faults).toEqual([]);
        expect(defects).toEqual([]);
      });
    }
  }
}
