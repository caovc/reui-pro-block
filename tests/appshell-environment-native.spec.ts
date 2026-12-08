import { expect, test, type Locator, type Page } from "@playwright/test";

async function selectRoute(page: Page, query: string, name: string) {
  const input = page.getByRole("combobox", { name: "Search workspace routes" });
  await expect(input).toBeFocused();
  await input.fill(query);
  await expect(page.getByRole("option", { name, exact: true })).toBeVisible();
  await input.press("Enter");
  await expect(input).toBeHidden();
}

async function expectSelected(nav: Locator, group: string, page: string) {
  await expect(nav.getByRole("button", { name: group, exact: true })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(nav.getByRole("button", { name: page, exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [1440, 390]) {
    test(`Environment Shell ${primitive} ${width} searches the actual nested navigation`, async ({
      page,
    }) => {
      const mobile = width === 390;
      const style = mobile ? "sera" : "nova";
      const entry = primitive === "base" ? "./base/" : "./";
      const preset = encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }));
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`${entry}#/preview/application/app-shell/app-shell-7?preset=${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      await expect(page.locator('[data-shell-variant="7"]')).toBeVisible();

      const nav = page.getByRole(mobile ? "dialog" : "complementary", {
        name: "Navigation",
        exact: true,
      });
      const mobileOpener = page.getByRole("button", { name: "Open navigation", exact: true });
      if (mobile) await mobileOpener.click();
      const search = nav.getByRole("button", { name: "Search workspace", exact: true });
      await expect(search).toBeVisible();
      if (mobile) await search.press("Enter");
      else await page.keyboard.press("Control+k");
      await selectRoute(page, "audit log", "Security · Audit Log");
      await expect(search).toBeFocused();
      await expectSelected(nav, "Security", "Audit Log");

      if (mobile) {
        await page.keyboard.press("Escape");
        await expect(nav).toBeHidden();
        await expect(mobileOpener).toBeFocused();
      }
      await expect(page.getByRole("heading", { name: "Audit Log", exact: true })).toBeVisible();

      if (mobile) await mobileOpener.click();
      else await page.keyboard.press("Control+b");
      await search.click();
      await selectRoute(page, "teams", "Organizations · Teams");
      await expect(search).toBeFocused();
      if (mobile) {
        await expectSelected(nav, "Organizations", "Teams");
        await nav.getByRole("button", { name: "Webhooks", exact: true }).click();
        await expect(nav).toBeHidden();
        await expect(mobileOpener).toBeFocused();
        await expect(page.getByRole("heading", { name: "Webhooks", exact: true })).toBeVisible();
      } else {
        await expect(page.getByRole("heading", { name: "Teams", exact: true })).toBeVisible();
        await page.keyboard.press("Control+b");
        await expectSelected(nav, "Organizations", "Teams");
      }
    });
  }
}
