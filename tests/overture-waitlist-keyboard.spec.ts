import { expect, test } from "@playwright/test";

test.use({ actionTimeout: 5000 });
test.describe.configure({ retries: 0 });

for (const primitive of ["radix", "base"] as const) {
  for (const width of [1440, 390]) {
    test(`Overture ${primitive} ${width}px keyboard entry reaches and submits the waitlist`, async ({
      page,
      baseURL,
    }, info) => {
      await page.setViewportSize({ width, height: 844 });
      const issues: string[] = [];
      page.on("pageerror", (error) => issues.push(error.message));
      page.on("console", (message) => {
        if (["warning", "error"].includes(message.type())) issues.push(message.text());
      });
      if (!baseURL) throw new Error("Overture requires the configured production baseURL");
      const root = new URL("./", baseURL);
      if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
      const entry = new URL(primitive === "base" ? "base/" : "./", root);
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
      });
      const route = new URL(`#/template-preview/overture?${preset}`, entry).href;
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator(".ct-overture h1")).toContainText("interfaces that stand out");
      await page.evaluate(() => document.fonts.ready);

      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: "Skip to content", exact: true });
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await expect
        .poll(async () =>
          skip.evaluate((node) => {
            const rect = node.getBoundingClientRect();
            const range = document.createRange();
            range.selectNodeContents(node);
            const text = range.getBoundingClientRect();
            const hit = document.elementFromPoint(
              rect.left + rect.width / 2,
              rect.top + rect.height / 2,
            );
            return (
              rect.top >= 0 &&
              rect.left >= 0 &&
              rect.right <= innerWidth &&
              rect.bottom <= innerHeight &&
              text.left >= rect.left &&
              text.right <= rect.right &&
              text.top >= rect.top &&
              text.bottom <= rect.bottom &&
              node.contains(hit)
            );
          }),
        )
        .toBe(true);
      await page.screenshot({ path: info.outputPath("skip-focused.png") });
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();
      await expect(page).toHaveURL(route);
      await page.keyboard.press("Tab");

      const email = page.getByRole("textbox", { name: "Email Address", exact: true });
      await expect(email).toBeFocused();
      await expect(email).toHaveAttribute("autocomplete", "email");
      await expect(email).toHaveAttribute("inputmode", "email");
      await expect(email).toHaveAttribute("autocapitalize", "none");
      await expect(email).toHaveAttribute("autocorrect", "off");
      await expect(email).toHaveAttribute("spellcheck", "false");
      await email.fill("not-an-email");
      await page.keyboard.press("Enter");
      await expect(email).toBeFocused();
      expect(await email.evaluate((node: HTMLInputElement) => node.validity.typeMismatch)).toBe(
        true,
      );
      await expect(page.getByText("2,431", { exact: true })).toBeVisible();
      await expect(page.getByRole("status")).toHaveCount(0);

      await email.fill("keyboard@example.test");
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name: "Join Waitlist", exact: true })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("status")).toContainText("You're on the list");
      await expect(
        page.getByText("Your early access discount is reserved for keyboard@example.test"),
      ).toBeVisible();
      await expect(page.getByText("2,432", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Join Waitlist", exact: true })).toHaveCount(0);
      await expect(page).toHaveURL(route);
      await page.screenshot({ path: info.outputPath("keyboard-confirmed.png") });
      expect(issues).toEqual([]);
    });
  }

  test(`Overture ${primitive} Sera 320px keeps the complete reserved email visible`, async ({
    page,
    baseURL,
  }, info) => {
    await page.setViewportSize({ width: 320, height: 844 });
    if (!baseURL) throw new Error("Overture requires the configured production baseURL");
    const root = new URL("./", baseURL);
    if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
    const entry = new URL(primitive === "base" ? "base/" : "./", root);
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "sera", mode: "light" }),
    });
    await page.goto(new URL(`#/template-preview/overture?${preset}`, entry).href);
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
    await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
    const address = "abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefgh@example.test";
    const email = page.getByRole("textbox", { name: "Email Address", exact: true });
    await email.fill(address);
    expect(await email.evaluate((node: HTMLInputElement) => node.checkValidity())).toBe(true);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status")).toContainText("You're on the list");
    const note = page.getByText(`Your early access discount is reserved for ${address}`, {
      exact: true,
    });
    await expect(note).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: info.outputPath("complete-reserved-email.png") });
    const geometry = await note.evaluate((node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const rect = node.getBoundingClientRect();
      return {
        viewport: document.documentElement.clientWidth,
        left: rect.left,
        right: rect.right,
        lines: [...range.getClientRects()].map((line) => ({
          left: line.left,
          right: line.right,
          top: line.top,
          bottom: line.bottom,
        })),
      };
    });
    await info.attach("reserved-email-bounds", {
      body: JSON.stringify(geometry, null, 2),
      contentType: "application/json",
    });
    expect(geometry.left).toBeGreaterThanOrEqual(0);
    expect(geometry.right).toBeLessThanOrEqual(geometry.viewport);
    expect(geometry.lines.length).toBeGreaterThan(1);
    for (const line of geometry.lines) {
      expect(line.left).toBeGreaterThanOrEqual(geometry.left - 0.75);
      expect(line.right).toBeLessThanOrEqual(geometry.right + 0.75);
      expect(line.top).toBeGreaterThanOrEqual(0);
      expect(line.bottom).toBeLessThanOrEqual(844);
    }
  });
}
