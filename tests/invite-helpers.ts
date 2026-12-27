import { expect, type Locator } from "@playwright/test";
import { checkDocumentation, completeRequest } from "./callout-helpers";

export function button(root: Locator, name: string) {
  return root.getByRole("button", { name, exact: true });
}

export async function launch(root: Locator, start = "Start Building") {
  await completeRequest(button(root, start), "Your next chapter starts here");
  await checkDocumentation(root, "Read Docs");
}

export async function checkPlanet(
  root: Locator,
  width: number,
  kind: "earth" | "mars",
  action: string,
) {
  const planet = root.locator('[data-planet="' + kind + '"]');
  const canvas = planet.locator("canvas");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("data-renderer", /^(still|webgl)$/);
  const [sphere, trigger] = await Promise.all([
    planet.boundingBox(),
    button(root, action).boundingBox(),
  ]);
  if (!sphere || !trigger) throw new Error("Missing local sphere or CTA");
  if (width < 640) expect(sphere.y).toBeGreaterThan(trigger.y + trigger.height);
  else expect(sphere.x).toBeGreaterThan(trigger.x + trigger.width);
  await root.page().emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toHaveAttribute("data-renderer", "still");
  const stats = await canvas.evaluate((node) => {
    const surface = node as HTMLCanvasElement;
    const context = surface.getContext("2d");
    if (!context) throw new Error("Missing CPU projection");
    const { data } = context.getImageData(0, 0, surface.width, surface.height);
    let opaque = 0,
      warm = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 255) opaque++;
      if (data[i] > 150 && data[i] > data[i + 2]) warm++;
    }
    return { coverage: opaque / (surface.width * surface.height), warm: warm / opaque };
  });
  expect(stats.coverage).toBeGreaterThan(0.77);
  expect(stats.coverage).toBeLessThan(0.8);
  if (kind === "mars") expect(stats.warm).toBeGreaterThan(0.1);
  else {
    expect(stats.warm).toBeGreaterThan(0.0005);
    expect(stats.warm).toBeLessThan(0.1);
  }
}
