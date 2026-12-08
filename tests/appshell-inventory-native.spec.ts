import { expect, test, type Page } from "@playwright/test";

const foundations = [
  { name: "Radix UI", entry: "./", primitive: "radix" },
  { name: "Base UI", entry: "./base/", primitive: "base" },
] as const;

async function openInventory(page: Page, foundation: (typeof foundations)[number], width: number) {
  await page.setViewportSize({ width, height: 844 });
  const style = width === 320 ? "sera" : "nova";
  const preset = encodeURIComponent(
    JSON.stringify({ primitive: foundation.primitive, style, mode: "light" }),
  );
  await page.goto(
    `${foundation.entry}#/preview/application/app-shell/app-shell-8?preset=${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation.primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(page.locator('[data-shell-variant="8"]')).toBeVisible();
}

async function chooseCommandResult(page: Page, query: string, name: string) {
  const dialogs = page.getByRole("dialog");
  const input = dialogs.getByRole("combobox", { name: "Search workspace routes" });
  await expect(input).toBeFocused();
  await input.fill(query);
  await expect(dialogs.getByRole("option", { name, exact: true })).toBeVisible();
  await input.press("Enter");
  await expect(input).toBeHidden();
}

for (const foundation of foundations) {
  test(`${foundation.name} Inventory command search opens actual pages in their sections`, async ({
    page,
  }) => {
    await openInventory(page, foundation, 1440);
    const search = page.getByRole("button", { name: "Search workspace", exact: true });
    await expect(search).toBeVisible();
    await page.keyboard.press("Control+k");
    await chooseCommandResult(page, "Stock Alerts", "Inventory · Stock Alerts");
    await expect(search).toBeFocused();
    await expect(
      page
        .getByRole("complementary", { name: "Inventory navigation" })
        .getByRole("button", { name: "Stock Alerts", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    await search.click();
    await chooseCommandResult(page, "Refunds", "Orders · Refunds");
    await expect(page.getByRole("button", { name: "Orders section" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(
      page
        .getByRole("complementary", { name: "Orders navigation" })
        .getByRole("button", { name: "Refunds", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Refunds", exact: true })).toBeVisible();
  });

  for (const width of [320, 390]) {
    test(`${foundation.name} Inventory uses searchable and direct section navigation at ${width}px`, async ({
      page,
    }) => {
      await openInventory(page, foundation, width);
      const search = page.getByRole("button", { name: "Search workspace", exact: true });
      await expect(search).toBeVisible();
      await search.click();
      await chooseCommandResult(page, "Stock Alerts", "Inventory · Stock Alerts");
      await expect(search).toBeFocused();
      await expect(page.getByRole("heading", { name: "Stock Alerts", exact: true })).toBeVisible();

      const browse = page.getByRole("button", { name: "Open section navigation" });
      await browse.click();
      const inventory = page.getByRole("dialog", { name: "Inventory navigation" });
      await expect(
        inventory.getByRole("button", { name: "Stock Alerts", exact: true }),
      ).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Escape");
      await expect(inventory).toBeHidden();
      await expect(browse).toBeFocused();

      const ordersButton = page.getByRole("button", { name: "Orders section", exact: true });
      await ordersButton.click();
      const orders = page.getByRole("dialog", { name: "Orders navigation" });
      const refunds = orders.getByRole("button", { name: "Refunds", exact: true });
      await refunds.press("Enter");
      await expect(orders).toBeHidden();
      await expect(ordersButton).toBeFocused();
      await expect(page.getByRole("heading", { name: "Refunds", exact: true })).toBeVisible();

      await browse.click();
      await expect(refunds).toHaveAttribute("aria-current", "page");
      await page.keyboard.press("Escape");
      await expect(browse).toBeFocused();
      const geometry = await page.evaluate(() => ({
        available: innerWidth,
        rendered: document.documentElement.scrollWidth,
      }));
      expect(geometry.rendered).toBeLessThanOrEqual(geometry.available);
    });
  }
}
