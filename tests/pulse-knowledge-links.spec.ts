import { expect, test } from "@playwright/test";

for (const primitive of ["radix", "base"] as const) {
  for (const width of [320, 390, 540, 541]) {
    test(`Pulse ${primitive} Sera sidebar trigger leaves the mobile breadcrumb clear at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      const path = primitive === "base" ? "./base/" : "./";
      const preset = encodeURIComponent(
        JSON.stringify({ primitive, style: "sera", mode: "light" }),
      );
      await page.goto(`${path}#/template-preview/pulse?preset=${preset}&article=kb-refund`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
      const article = page.getByRole("dialog", { name: "Knowledge base / Billing" });
      await expect(article).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(article).toBeHidden();
      await expect(page.locator('[data-slot="sheet-overlay"]')).toHaveCount(0);

      const trail = page.locator(".ct-pulse .ct-layout-pagebar");
      const trigger = trail.getByRole("button", { name: "Toggle Sidebar", exact: true });
      await expect(trail.getByText("Home", { exact: true })).toBeVisible();
      await expect(trail.getByText("Knowledge Base", { exact: true })).toBeVisible();
      const geometry = await trigger.evaluate((button) => {
        const home = button.parentElement!.querySelector(":scope > svg")!;
        const icon = home.getBoundingClientRect();
        const bounds = button.getBoundingClientRect();
        const iconCenterY = icon.top + icon.height / 2;
        const centerY = bounds.top + bounds.height / 2;
        return {
          gap: icon.left - bounds.right,
          centerOffset: Math.abs(iconCenterY - centerY),
          iconHitIsOutsideButton: !button.contains(
            document.elementFromPoint(icon.left + icon.width / 2, iconCenterY),
          ),
          buttonEdgeIsClickable: button.contains(
            document.elementFromPoint(bounds.right - 2, centerY),
          ),
        };
      });
      expect(geometry.gap).toBeGreaterThanOrEqual(4);
      expect(geometry.centerOffset).toBeLessThanOrEqual(1);
      expect(geometry.iconHitIsOutsideButton).toBe(true);
      expect(geometry.buttonEdgeIsClickable).toBe(true);

      const drawer = page.getByRole("dialog", { name: "Sidebar", exact: true });
      await trigger.press("Enter");
      await expect(drawer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await expect(trigger).toBeFocused();
      await trigger.click();
      await expect(drawer).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      const search = trail.getByRole("textbox", { name: "Search knowledge articles" });
      await search.fill("refund");
      const guides = page.getByRole("region", { name: "Article categories" }).getByRole("link");
      await expect(guides).toHaveCount(1);
      await expect(guides.first()).toHaveText("How refunds are processed");
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
    });
  }
}

for (const primitive of ["radix", "base"] as const) {
  for (const [style, width] of [
    ["nova", 1440],
    ["nova", 320],
    ["sera", 390],
    ["sera", 320],
  ] as const) {
    test(`Pulse ${primitive} ${style} ${width} keeps article actions reachable and returns focus to the guide`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.setViewportSize({ width, height: width > 500 ? 1000 : 844 });
      const preset = encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }));
      const path = primitive === "base" ? "./base/" : "./";
      await page.goto(`${path}#/template-preview/pulse?preset=${preset}&article=kb-refund`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      const dialog = page.getByRole("dialog", { name: "Knowledge base / Billing", exact: true });
      await expect(
        dialog.getByRole("heading", { name: "How refunds are processed" }),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const breadcrumb = dialog.locator('[data-slot="sheet-title"]');
      await expect(breadcrumb.locator('svg[aria-hidden="true"]')).toBeVisible();
      if (style === "nova") {
        const separator = breadcrumb.getByText("/", { exact: true });
        const category = breadcrumb.getByText("Billing", { exact: true });
        await expect
          .poll(async () => {
            const slash = await separator.boundingBox();
            const label = await category.boundingBox();
            return slash && label ? label.x - (slash.x + slash.width) : null;
          })
          .toBe(0);
        const close = dialog.getByRole("button", { name: "Close", exact: true });
        await expect
          .poll(async () => {
            const sheet = await dialog.boundingBox();
            const button = await close.boundingBox();
            return sheet && button
              ? [
                  sheet.x + sheet.width - (button.x + button.width),
                  button.y - sheet.y,
                  button.width,
                  button.height,
                ]
              : null;
          })
          .toEqual([20, 4, 32, 32]);
      }
      const articleHeading = dialog.locator("article header");
      for (const label of ["Internal only", "Verified"]) {
        const badge = articleHeading.getByText(label, { exact: true });
        await expect(badge.locator('svg[aria-hidden="true"]')).toBeVisible();
      }
      const author = await articleHeading.getByText("Priya Patel", { exact: true }).boundingBox();
      const date = await articleHeading
        .getByText("Updated 4 days ago", { exact: true })
        .boundingBox();
      expect(author).not.toBeNull();
      expect(date).not.toBeNull();
      expect(date!.x).toBeGreaterThan(author!.x + author!.width);
      expect(Math.abs(date!.y - author!.y)).toBeLessThanOrEqual(1);

      await expect(dialog.getByRole("button", { name: "Copy article text" })).toHaveAttribute(
        "data-variant",
        "default",
      );
      for (const name of ["Copy link", "Copy article text"]) {
        const action = dialog.getByRole("button", { name, exact: true });
        await expect
          .poll(() =>
            action.evaluate((el) => {
              const box = el.getBoundingClientRect();
              const y = box.top + box.height / 2;
              return [box.left + 2, box.right - 2].every((x) =>
                el.contains(document.elementFromPoint(x, y)),
              );
            }),
          )
          .toBe(true);
      }
      await dialog.getByRole("button", { name: "Copy link", exact: true }).click();
      await expect(dialog.getByRole("status")).toHaveText("Article link copied");
      await dialog.getByRole("button", { name: "Copy article text", exact: true }).click();
      await expect(dialog.getByRole("status")).toHaveText("Article text copied");
      await page.keyboard.press("Tab");
      await expect
        .poll(() => dialog.evaluate((el) => el.contains(document.activeElement)))
        .toBe(true);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();

      const categories = page.getByRole("region", { name: "Article categories" });
      const billing = categories.getByRole("navigation", { name: "Billing guides" });
      const guides = billing.getByRole("link");
      await expect(guides).toHaveCount(3);
      await guides.first().focus();
      await page.keyboard.press("Tab");
      const opener = guides.nth(1);
      await expect(opener).toBeFocused();
      await expect(opener).toHaveCSS("outline-style", "solid");
      await expect(opener).toHaveCSS("white-space", "normal");
      await expect(opener).toHaveCSS("font-size", "13px");
      await expect(opener).toHaveCSS("padding-left", "20px");
      await expect(opener).toHaveCSS("text-transform", "none");
      const title = await opener.innerText();
      await opener.press("Enter");
      await expect(dialog.getByRole("heading", { name: title, exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
      await opener.click();
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }
}

for (const primitive of ["radix", "base"] as const) {
  for (const [style, width] of [
    ["nova", 320],
    ["sera", 320],
    ["sera", 390],
  ] as const) {
    test(`Pulse ${primitive} ${style} ${width} keeps all category titles clear of the article close button`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      const preset = encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }));
      const path = primitive === "base" ? "./base/" : "./";
      await page.goto(`${path}#/template-preview/pulse?preset=${preset}&article=kb-refund`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      const groups = page
        .getByRole("region", { name: "Article categories" })
        .getByRole("navigation");
      await expect(groups).toHaveCount(6);
      for (const group of await groups.all()) {
        const link = group.getByRole("link").first();
        await link.press("Enter");
        const title = dialog.locator('[data-slot="sheet-title"]');
        const close = dialog.getByRole("button", { name: "Close", exact: true });
        await expect(title).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect
          .poll(
            () =>
              dialog.evaluate((node) => {
                const heading = node.querySelector('[data-slot="sheet-title"]')!;
                const close = node
                  .querySelector('[data-slot="sheet-close"]')!
                  .getBoundingClientRect();
                const range = document.createRange();
                range.selectNodeContents(heading);
                const lines = [...range.getClientRects()];
                return lines.length > 0 && lines.every((line) => line.right + 4 <= close.left);
              }),
            { message: (await title.textContent()) ?? "Article header" },
          )
          .toBe(true);
        await close.click();
        await expect(dialog).toBeHidden();
        await expect(link).toBeFocused();
      }
    });
  }
}
