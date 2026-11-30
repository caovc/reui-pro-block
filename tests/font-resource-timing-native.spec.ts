import { expect, test } from "@playwright/test";
import { attachFontRenderDiagnostics } from "./font-render-diagnostics";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ actionTimeout: 5000, trace: "on" });

for (const primitive of ["radix", "base"] as const) {
  test(`font diagnostics ${primitive} retain the actual Inter bytes when resource timing overflows`, async ({
    page,
  }, info) => {
    // Stress only the diagnostic channel. The actual font, stylesheet and
    // canvas rendering remain the normal production Flow surface.
    await page.addInitScript(() => performance.setResourceTimingBufferSize(1));
    await page.goto((primitive === "base" ? "/base/" : "/") + "#/preview/application/flow/flow-1");
    const selector = '[data-flow-node="form"] [data-slot="badge"]';
    await expect(page.locator(selector)).toHaveText("Success");
    await page.evaluate(() => document.fonts.ready);
    const evidence = await attachFontRenderDiagnostics(
      page,
      info,
      `overflow-${primitive}`,
      selector,
    );
    expect(evidence).toMatchObject({
      before: { resources: [] },
      platformFonts: { fonts: [{ familyName: "Inter", isCustomFont: true, glyphCount: 7 }] },
      loadedFontResources: [{ type: "Font", mimeType: "font/woff2", contentSize: 48432 }],
      buildFontFiles: [
        {
          bytes: 48432,
          sha256: "c940764593d0fe5d596be327ca7558855e018039fb78509aa21921fd3644c3e4",
        },
      ],
    });
    await expect(page.locator(selector)).toHaveCSS("font-family", "Inter, Arial, sans-serif");
    await expect(page.locator(selector)).toHaveCSS("font-size", "12px");
  });
}
