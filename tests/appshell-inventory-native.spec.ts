import { expect, test, type Page } from "@playwright/test";

const foundations = [
  { name: "Radix UI", entry: "./", primitive: "radix" },
  { name: "Base UI", entry: "./base/", primitive: "base" },
] as const;
const railNames = ["Home", "Inventory", "Orders", "Customers", "Messages", "Analytics", "Settings"];
const headerNames = ["Switch organization", "Switch environment", "Create", "Notifications"];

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

async function headerLayoutIssues(page: Page) {
  return page
    .locator('.shell-reference[data-shell-variant="8"] .shell-header')
    .evaluate((header, labels) => {
      const issues: string[] = [];
      const bounds = header.getBoundingClientRect();
      const buttons = [...header.querySelectorAll("button")];
      const controls = labels.flatMap((label) => {
        const button = buttons.find(
          (node) => (node.getAttribute("aria-label") || node.textContent?.trim()) === label,
        );
        if (!button || !button.getClientRects().length) {
          issues.push(`${label} is missing`);
          return [];
        }
        const rect = button.getBoundingClientRect();
        if (
          rect.left < bounds.left ||
          rect.right > bounds.right ||
          rect.top < bounds.top ||
          rect.bottom > bounds.bottom
        ) {
          issues.push(`${label} extends past the header`);
        }
        const y = rect.top + rect.height / 2;
        for (const x of [rect.left + 2, rect.left + rect.width / 2, rect.right - 2]) {
          if (!button.contains(document.elementFromPoint(x, y))) {
            issues.push(`${label} has an obstructed hit target at x=${x.toFixed(1)}`);
          }
        }
        const text = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
        for (let node = text.nextNode(); node; node = text.nextNode()) {
          if (!node.textContent?.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const part of range.getClientRects()) {
            if (!part.width || !part.height) continue;
            if (
              part.left < rect.left - 1 ||
              part.right > rect.right + 1 ||
              part.top < rect.top - 1 ||
              part.bottom > rect.bottom + 1
            ) {
              issues.push(`${label} does not contain its caption`);
            }
          }
        }
        return [{ label, rect }];
      });
      controls.forEach(({ label, rect }, index) => {
        for (const other of controls.slice(index + 1)) {
          if (
            rect.left < other.rect.right &&
            other.rect.left < rect.right &&
            rect.top < other.rect.bottom &&
            other.rect.top < rect.bottom
          ) {
            issues.push(`${label} overlaps ${other.label}`);
          }
        }
      });
      return issues;
    }, headerNames);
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
    test(`${foundation.name} Inventory rail and header controls fit at ${width}px`, async ({
      page,
    }) => {
      await openInventory(page, foundation, width);
      await page.evaluate(() => document.fonts.ready);
      const rail = page.locator(".inventory-rail-navigation");
      const railButtons = rail.getByRole("button");
      await expect(railButtons).toHaveCount(railNames.length);
      const railLayout = await railButtons.evaluateAll((buttons) =>
        buttons.map((button) => {
          const rect = button.getBoundingClientRect();
          const icon = button.querySelector("svg")?.getBoundingClientRect();
          const center = rect.left + rect.width / 2;
          return {
            label: button.getAttribute("aria-label"),
            ink: (button as HTMLButtonElement).innerText.trim(),
            iconCentered: Boolean(icon && Math.abs(icon.left + icon.width / 2 - center) <= 1),
            hit: button.contains(document.elementFromPoint(center, rect.top + rect.height / 2)),
          };
        }),
      );
      expect.soft(railLayout).toEqual(
        railNames.map((name) => ({
          label: `${name} section`,
          ink: "",
          iconCentered: true,
          hit: true,
        })),
      );
      expect(await headerLayoutIssues(page)).toEqual([]);
      await expect(
        page.getByRole("button", { name: "Switch application", exact: true }),
      ).toBeHidden();

      for (const [name, value] of [
        ["Switch organization", "Personal Workspace"],
        ["Switch environment", "Development"],
      ]) {
        const trigger = page.getByRole("button", { name, exact: true });
        await trigger.click();
        await page.getByRole("menuitem", { name: value, exact: true }).click();
        await expect(trigger).toHaveText(value);
      }
      expect(await headerLayoutIssues(page)).toEqual([]);
      await page.getByRole("button", { name: "Create", exact: true }).click();
      await expect(page.getByRole("menuitem", { name: "New product", exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Notifications", exact: true }).click();
      const notifications = page.getByRole("dialog", { name: "Notifications", exact: true });
      await expect(notifications).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(notifications).toBeHidden();
      const orders = rail.getByRole("button", { name: "Orders section", exact: true });
      await orders.press("Enter");
      await expect(
        page.getByRole("dialog", { name: "Orders navigation", exact: true }),
      ).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(orders).toBeFocused();
    });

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
