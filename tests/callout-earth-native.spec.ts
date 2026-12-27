import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { checkDocumentation, completeRequest } from "./callout-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "cta-8 " +
        primitive +
        " " +
        width +
        "px earth uses local lights with graceful WebGL fallback",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: width === 320 ? "reduce" : "no-preference" });
        if (width === 390)
          await page.addInitScript(() => {
            const original = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function (
              this: HTMLCanvasElement,
              ...args: Parameters<typeof original>
            ) {
              if (String(args[0]).startsWith("webgl"))
                throw new Error("Controlled WebGL unavailable");
              return Reflect.apply(original, this, args);
            } as typeof original;
          });
        await openMarketing(page, primitive, width, "cta", 8);
        const root = page.locator('[data-marketing="cta-8"]');
        await expect(
          root.getByRole("heading", { name: "Build Modern Apps Faster With Bricklane Blocks" }),
        ).toBeVisible();
        const globe = root.locator('[data-planet="earth"]');
        const canvas = globe.locator("canvas");
        await expect(canvas).toBeVisible();
        const action = root.getByRole("button", { name: "Get Started", exact: true });
        const sphere = await globe.boundingBox();
        const start = await action.boundingBox();
        if (!sphere || !start) throw new Error("Missing earth or CTA");
        if (width < 768) expect(sphere.y).toBeGreaterThan(start.y + start.height);
        else expect(sphere.x).toBeGreaterThan(start.x + start.width);
        if (width === 1440) {
          const enabled = await page.evaluate(() =>
            Boolean(document.createElement("canvas").getContext("webgl")),
          );
          await expect(canvas).toHaveAttribute("data-renderer", enabled ? "webgl" : "still");
          if (enabled) {
            await canvas.evaluate((node) => {
              const context = (node as HTMLCanvasElement).getContext("webgl");
              if (!context?.getParameter(context.CURRENT_PROGRAM))
                throw new Error("No active globe shader");
              const lost = context.getExtension("WEBGL_lose_context");
              if (lost) lost.loseContext();
              else node.dispatchEvent(new Event("webglcontextlost"));
            });
          }
        }
        await expect(canvas).toHaveAttribute("data-renderer", "still");
        await page.emulateMedia({ reducedMotion: "reduce" });
        const pixels = await canvas.evaluate((node) => {
          const surface = node as HTMLCanvasElement;
          const ctx = surface.getContext("2d");
          if (!ctx) throw new Error("No static fallback");
          const { data } = ctx.getImageData(0, 0, surface.width, surface.height);
          let light = 0,
            opaque = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i] > 150 && data[i] > data[i + 2]) light++;
            if (data[i + 3] === 255) opaque++;
          }
          return { light, coverage: opaque / (surface.width * surface.height) };
        });
        expect(pixels.light).toBeGreaterThan(100);
        expect(pixels.coverage).toBeGreaterThan(0.77);
        expect(pixels.coverage).toBeLessThan(0.8);
        await completeRequest(action);
        await checkDocumentation(root, "Read Docs");
      },
    );
  }
}
