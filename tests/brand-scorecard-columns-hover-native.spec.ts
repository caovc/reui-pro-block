import { expect as baseExpect, test } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

for (const primitive of ["radix", "base"] as const) {
  test(`Brand Columns ${primitive} Sera restored headers preserve a direct native pointer path to the third opening`, async ({
    page,
    baseURL,
  }, info) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    const origin = new URL("./", baseURL!);
    if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
    const entry = new URL(primitive === "base" ? "base/" : "./", origin);
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "sera", mode: "light" }),
    });
    await page.goto(`${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${preset}`);
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
    await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
    const root = page.locator('[data-merch-review="brand-scorecard"]');
    await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(18);
    await page.evaluate(() => document.fonts.ready);
    const columns = root.locator('button[aria-label="Columns"]');
    const closeColumns = async () => {
      await page.keyboard.press("Escape");
      await expect(page.locator('[data-slot="dropdown-menu-content"]')).toHaveCount(0);
      await expect(columns).toBeFocused();
    };
    await root.getByRole("button", { name: "Review Mossvale Workshop", exact: true }).hover();
    await expect(
      page.locator(".brand-scorecard-brand-tooltip").filter({ hasText: "Mossvale Workshop" }),
    ).toBeVisible();
    await columns.click();
    await page.getByRole("menuitemcheckbox", { name: "bracken", exact: true }).click();
    await closeColumns();
    await expect(root.locator('th[data-col-id="bracken"]')).toHaveCount(0);
    await columns.click();
    await page.getByRole("menuitemcheckbox", { name: "bracken", exact: true }).click();
    await closeColumns();
    await expect(root.locator('th[data-col-id="bracken"]')).toHaveCount(1);
    await expect(columns).toHaveAttribute("aria-expanded", "false");
    const bounds = await columns.boundingBox();
    expect(bounds).not.toBeNull();
    const center = { x: bounds!.x + bounds!.width / 2, y: bounds!.y + bounds!.height / 2 };
    // Exercise the actual pointer path. A tooltip intercepting this press must
    // fail the native open assertion rather than be bypassed by a forced click.
    await page.mouse.move(center.x, center.y, { steps: 16 });
    await info.attach("third-opening-pointer-target", {
      body: JSON.stringify(
        await columns.evaluate(
          (button, center) => ({
            target: document.elementFromPoint(center.x, center.y)?.outerHTML,
            columns: button.outerHTML,
            tooltips: Array.from(
              document.querySelectorAll('[data-slot="tooltip-content"]'),
              (node) => ({
                text: node.textContent,
                open:
                  node.hasAttribute("data-open") ||
                  ["instant-open", "delayed-open"].includes(node.getAttribute("data-state") ?? ""),
              }),
            ),
          }),
          center,
        ),
        null,
        2,
      ),
      contentType: "application/json",
    });
    await page.mouse.click(center.x, center.y);
    await expect(columns).toHaveAttribute("aria-expanded", "true");
    await expect(
      page.getByRole("menuitemcheckbox", { name: "bracken", exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: info.outputPath("third-columns-opening.png") });
    await closeColumns();
    await page.mouse.move(1432, 992, { steps: 16 });
    const bracken = root.getByRole("button", { name: "Review Bracken & Co", exact: true });
    await bracken.hover();
    const plain = page
      .locator(".brand-scorecard-brand-tooltip")
      .filter({ hasText: "Bracken & Co" });
    await expect(plain).toBeVisible();
    await plain.hover();
    await expect(plain).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(plain).toBeHidden();
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Brand tooltip clearance ${primitive} Sera ${width} preserves material, toolbar and origin activation`, async ({
      page,
      baseURL,
    }, info) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const origin = new URL("./", baseURL!);
      if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
      const entry = new URL(primitive === "base" ? "base/" : "./", origin);
      const query = new URLSearchParams({
        preset: JSON.stringify({ primitive, style: "sera", mode: "light" }),
      });
      await page.goto(`${entry}#/preview/data-grid/advanced/data-grid-advanced-25?${query}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      const root = page.locator('[data-merch-review="brand-scorecard"]');
      await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(18);
      await page.evaluate(() => document.fonts.ready);
      const columns = root.locator('button[aria-label="Columns"]');
      for (const name of ["Bracken & Co", "Mossvale Workshop"]) {
        const trigger = root.getByRole("button", { name: `Review ${name}`, exact: true });
        await trigger.hover();
        const popup = page.locator(".brand-scorecard-brand-tooltip").filter({ hasText: name });
        await expect(popup).toBeVisible();
        await expect
          .poll(() =>
            popup.evaluate((node) => {
              const tip = node.getBoundingClientRect();
              const header = document.querySelector(".brand-scorecard-header")!;
              const overlap = Array.from(
                header.querySelectorAll("button, input, [role=combobox]"),
              ).some((control) => {
                const box = control.getBoundingClientRect();
                return (
                  box.width > 0 &&
                  box.height > 0 &&
                  tip.left < box.right &&
                  tip.right > box.left &&
                  tip.top < box.bottom &&
                  tip.bottom > box.top
                );
              });
              return {
                onscreen:
                  tip.left >= 0 &&
                  tip.right <= innerWidth &&
                  tip.top >= 0 &&
                  tip.bottom <= innerHeight,
                overlap,
              };
            }),
          )
          .toEqual({ onscreen: true, overlap: false });
        const tip = await popup.boundingBox();
        await page.mouse.move(tip!.x + tip!.width / 2, tip!.y + tip!.height / 2, { steps: 16 });
        await expect(popup).toBeVisible();
        await page.screenshot({ path: info.outputPath(`material-${name.split(" ")[0]}.png`) });
        const button = await columns.boundingBox();
        await page.mouse.move(button!.x + button!.width / 2, button!.y + button!.height / 2, {
          steps: 16,
        });
        await page.mouse.click(button!.x + button!.width / 2, button!.y + button!.height / 2);
        await expect(columns).toHaveAttribute("aria-expanded", "true");
        await page.keyboard.press("Escape");
        await page.mouse.move(width - 1, width === 390 ? 843 : 999, { steps: 16 });
        await trigger.hover();
        await trigger.click();
        const sheet = page.getByRole("dialog", { name, exact: true });
        await expect(sheet).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
        await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
        await expect(trigger).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();
      }
      // Retain the native positioner's viewport fallback at a short, scrolled edge.
      await page.setViewportSize({ width, height: 360 });
      await page.mouse.move(1, 1);
      await page.mouse.wheel(0, 60);
      const bracken = root.getByRole("button", { name: "Review Bracken & Co", exact: true });
      await bracken.hover();
      const edge = page
        .locator(".brand-scorecard-brand-tooltip")
        .filter({ hasText: "Bracken & Co" });
      await expect(edge).toBeVisible();
      await expect
        .poll(() =>
          edge.evaluate((node) => {
            const box = node.getBoundingClientRect();
            return (
              box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
            );
          }),
        )
        .toBe(true);
      await page.screenshot({ path: info.outputPath("short-viewport-tooltip.png") });
      const edgeBox = await edge.boundingBox();
      await page.mouse.move(edgeBox!.x + edgeBox!.width / 2, edgeBox!.y + edgeBox!.height / 2, {
        steps: 16,
      });
      await expect(edge).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(
        page.locator('[data-slot="tooltip-content"]').filter({ hasText: "Bracken & Co" }),
      ).toBeHidden();
      const originButton = await bracken.boundingBox();
      expect(originButton).not.toBeNull();
      expect(
        await bracken.evaluate((node) => {
          const box = node.getBoundingClientRect();
          return node.contains(
            document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2),
          );
        }),
      ).toBe(true);
      await bracken.click();
      const edgeSheet = page.getByRole("dialog", { name: "Bracken & Co", exact: true });
      await expect(edgeSheet).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(edgeSheet).toBeHidden();
      await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);
    });
  }
}
