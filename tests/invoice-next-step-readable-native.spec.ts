import { expect, test, type Locator, type Page } from "@playwright/test";
import { UI_STYLES, type UiStyle } from "../src/foundations/styles/index";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ actionTimeout: 5000, colorScheme: "light", deviceScaleFactor: 1, trace: "on" });

async function open(
  page: Page,
  primitive: "radix" | "base",
  style: UiStyle,
  width: number,
  large = false,
) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  if (large) {
    // Chromium's actual browser font setting, without a stylesheet override.
    const session = await page.context().newCDPSession(page);
    await session.send("Page.enable");
    await session.send("Page.setFontSizes", { fontSizes: { standard: 32, fixed: 32 } });
  }
  await page.goto(
    (primitive === "base" ? "/base/" : "/") +
      "#/preview/data-grid/advanced/data-grid-advanced-28?" +
      new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode: "light" }) }),
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  if (large) await expect(page.locator("html")).toHaveCSS("font-size", "32px");
  const ledger = page.getByRole("region", { name: "Invoice manager", exact: true });
  await expect(ledger.getByRole("table")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return ledger;
}

async function captionProof(buttons: Locator) {
  return buttons.evaluateAll((nodes) =>
    nodes.map((button) => {
      const span = button.querySelector(".truncate")!;
      const bounds = span.getBoundingClientRect();
      const control = button.getBoundingClientRect();
      const clipped: { char: string; reasons: string[] }[] = [];
      const walker = document.createTreeWalker(span, NodeFilter.SHOW_TEXT);
      const splitWords: string[] = [];
      let characters = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const value = node.textContent ?? "";
        for (const word of value.matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          if (new Set(Array.from(range.getClientRects(), (rect) => rect.top)).size > 1)
            splitWords.push(word[0]);
        }
        for (let index = 0; index < value.length; index++) {
          if (!value[index].trim()) continue;
          characters++;
          const range = document.createRange();
          range.setStart(node, index);
          range.setEnd(node, index + 1);
          const boxes = [...range.getClientRects()].filter(
            (box) => box.width > 0 && box.height > 0,
          );
          const reasons = [];
          if (!boxes.length) reasons.push("no glyph rectangle");
          for (const box of boxes) {
            if (
              box.left < bounds.left - 0.5 ||
              box.right > bounds.right + 0.5 ||
              box.top < bounds.top - 0.5 ||
              box.bottom > bounds.bottom + 0.5
            )
              reasons.push("caption clips glyph");
            if (
              box.left < control.left - 0.5 ||
              box.right > control.right + 0.5 ||
              box.top < control.top - 0.5 ||
              box.bottom > control.bottom + 0.5
            )
              reasons.push("glyph extends outside action button");
          }
          if (reasons.length) clipped.push({ char: value[index], reasons });
        }
      }
      return {
        label: button.textContent?.trim(),
        characters,
        clipped,
        splitWords,
        button: { width: control.width, height: control.height },
        caption: { width: bounds.width, height: bounds.height },
      };
    }),
  );
}

async function firstAction(page: Page, ledger: Locator) {
  const action = ledger.getByRole("button", { name: "Hand to Collections", exact: true }).first();
  await action.scrollIntoViewIfNeeded();
  await expect(action).toBeInViewport({ ratio: 1 });
  const hit = await action.evaluate((button) => {
    const box = button.getBoundingClientRect();
    const element = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return element !== null && button.contains(element);
  });
  expect(hit).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    await page.evaluate(() => innerWidth),
  );
  return action;
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of UI_STYLES) {
    test(`Invoice actions ${primitive} ${style} 1440px keep complete captions and native keyboard cancel`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const ledger = await open(page, primitive, style, 1440);
      const proof = await captionProof(ledger.locator(".invoice-step"));
      await info.attach("action-caption-proof", {
        body: JSON.stringify(proof),
        contentType: "application/json",
      });
      await page.screenshot({ path: info.outputPath("invoice-action-captions.png") });
      expect(proof.length).toBeGreaterThanOrEqual(8);
      for (const caption of proof) {
        expect(caption.characters).toBeGreaterThan(0);
        expect(caption.clipped, caption.label).toEqual([]);
      }
      const action = await firstAction(page, ledger);
      await action.press("Enter");
      const confirmation = page.getByRole("alertdialog", {
        name: "Hand to Collections?",
        exact: true,
      });
      const cancel = confirmation.getByRole("button", { name: "Cancel", exact: true });
      await expect(cancel).toBeFocused();
      await cancel.press("Enter");
      await expect(confirmation).toBeHidden();
      await expect(action).toBeFocused();
      expect(errors).toEqual([]);
    });
  }

  for (const large of [false, true]) {
    test(`Invoice actions ${primitive} sera 390px ${large ? "32px browser text" : "normal text"} wrap within usable buttons`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const ledger = await open(page, primitive, "sera", 390, large);
      const proof = await captionProof(ledger.locator(".invoice-step"));
      await info.attach("action-caption-proof", {
        body: JSON.stringify(proof),
        contentType: "application/json",
      });
      for (const caption of proof) {
        expect(caption.clipped, caption.label).toEqual([]);
        expect(caption.splitWords, caption.label).toEqual([]);
      }
      await firstAction(page, ledger);
      await page.screenshot({ path: info.outputPath("invoice-phone-action.png") });
      expect(errors).toEqual([]);
    });
  }
}
