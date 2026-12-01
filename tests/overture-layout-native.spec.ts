import { expect, test } from "@playwright/test";

test.use({ actionTimeout: 5000, colorScheme: "light", trace: "on" });

function entry(baseURL: string | undefined, primitive: "radix" | "base", route: string) {
  if (!baseURL) throw new Error("An actual Overture preview is required");
  const origin = new URL("./", baseURL);
  if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
  const url = new URL(primitive === "base" ? "base/" : "./", origin);
  url.hash = `${route}?${new URLSearchParams({ preset: JSON.stringify({ primitive, style: "nova", mode: "light" }) })}`;
  return url.href;
}

for (const primitive of ["radix", "base"] as const) {
  test(`Overture ${primitive} desktop hero follows viewport height and retains the visible count`, async ({
    page,
    baseURL,
  }, info) => {
    await page.setViewportSize({ width: 1440, height: 844 });
    await page.goto(entry(baseURL, primitive, "/template-preview/overture"));
    const root = page.locator(".ct-overture");
    await expect(root.locator(".ct-waitlist")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const samples = [];
    for (const [height, pillY, formY] of [
      [844, 146.5, 552.5],
      [1000, 224.5, 630.5],
    ]) {
      await page.setViewportSize({ width: 1440, height });
      await expect
        .poll(async () => Math.abs((await root.locator(".ct-early").boundingBox())!.y - pillY))
        .toBeLessThanOrEqual(1);
      const form = (await root.locator(".ct-waitlist").boundingBox())!;
      const count = (await root.locator(".ct-wait-count").boundingBox())!;
      expect(Math.abs(form.y - formY)).toBeLessThanOrEqual(1);
      expect(form.width).toBe(400);
      expect(form.height).toBe(50);
      expect(count.x + count.width).toBe(1400);
      expect(count.y + count.height).toBe(height - 40);
      expect(count.height).toBe(62);
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
      samples.push({ height, pillY, form, count });
      await page.screenshot({ path: info.outputPath(`desktop-${height}.png`) });
    }
    await info.attach("public-reference-height-geometry", {
      body: JSON.stringify(samples, null, 2),
      contentType: "application/json",
    });
  });

  test(`Overture ${primitive} 600px retains the reference stacked phone flow`, async ({
    page,
    baseURL,
  }, info) => {
    await page.setViewportSize({ width: 600, height: 844 });
    await page.goto(entry(baseURL, primitive, "/template-preview/overture"));
    const root = page.locator(".ct-overture");
    await expect(root.locator(".ct-waitlist")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const pill = (await root.locator(".ct-early").boundingBox())!;
    const title = (await root.locator("h1").boundingBox())!;
    const form = (await root.locator(".ct-waitlist").boundingBox())!;
    expect(pill.y).toBe(105);
    expect(pill.height).toBe(30);
    expect(title.y).toBe(167);
    expect(title.height).toBe(52);
    expect(form).toMatchObject({ x: 100, y: 529, width: 400, height: 100 });
    const features = await root
      .locator(".ct-feature-pills > span")
      .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
    expect(features).toHaveLength(4);
    for (let index = 0; index < features.length; index++) {
      expect(features[index].width).toBe(200);
      expect(features[index].height).toBe(32);
      if (index) expect(features[index].y - features[index - 1].bottom).toBe(6);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(600);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(844);
    await page.screenshot({ path: info.outputPath("phone-flow-600.png") });
  });

  for (const route of ["/template-preview/overture", "/templates/overture"]) {
    for (const [width, height] of [
      [320, 640],
      [1440, 360],
    ]) {
      test(`Overture ${primitive} ${route} ${width}x${height} count leaves native form actions reachable`, async ({
        page,
        baseURL,
      }, info) => {
        await page.setViewportSize({ width, height });
        await page.goto(entry(baseURL, primitive, route));
        const root = page.locator(".ct-overture");
        const input = root.getByRole("textbox", { name: "Email Address", exact: true });
        const submit = root.getByRole("button", { name: "Join Waitlist", exact: true });
        await expect(input).toBeVisible();
        if (route === "/templates/overture")
          await expect(
            page.getByRole("navigation", { name: "Template preview navigation" }),
          ).toBeVisible();
        await input.fill("layout-review@example.test");
        await submit.scrollIntoViewIfNeeded();
        const hit = await submit.evaluate((button) => {
          const box = button.getBoundingClientRect();
          const count = document.querySelector(".ct-wait-count")!.getBoundingClientRect();
          const own = (x: number) => {
            const target = document.elementFromPoint(x, box.y + box.height / 2);
            return target === button || (target !== null && button.contains(target));
          };
          return {
            button: box.toJSON(),
            count: count.toJSON(),
            left: own(box.left + 2),
            center: own(box.left + box.width / 2),
            right: own(box.right - 2),
            overlapsCount:
              box.left < count.right &&
              box.right > count.left &&
              box.top < count.bottom &&
              box.bottom > count.top,
          };
        });
        await info.attach("actual-submit-pointer-hits", {
          body: JSON.stringify(hit, null, 2),
          contentType: "application/json",
        });
        expect(hit.left).toBe(true);
        expect(hit.center).toBe(true);
        expect(hit.right).toBe(true);
        expect(hit.overlapsCount).toBe(false);
        await submit.click({ position: { x: hit.button.width - 2, y: hit.button.height / 2 } });
        await expect(root.getByRole("status")).toContainText("You're on the list");
        await page.screenshot({ path: info.outputPath("short-height-confirmed.png") });
      });
    }
  }
}
