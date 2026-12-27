import { expect, test, type Locator, type Page } from "@playwright/test";
import { openMarketing, selectMarketingTab } from "./application-marketing-helpers";

async function pageFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

async function disclosure(page: Page) {
  const trigger = page.getByRole("button", { name: "See how it works" });
  const details = page.getByText(/Choose a block, open its source tab/);
  await trigger.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(details).toBeVisible();
  await pageFits(page);
  await trigger.press("Space");
  await expect(details).toBeHidden();
}

async function rowsAlign(left: Locator, right: Locator, desktop: boolean) {
  const top = (row: Locator) => row.evaluate((node) => node.getBoundingClientRect().top);
  const delta = (await top(right)) - (await top(left));
  if (desktop) expect(Math.abs(delta)).toBeLessThan(1);
  else expect(delta).toBeGreaterThan(100);
}

async function openExample(page: Page) {
  const about = page.getByRole("button", { name: "About Search by Task" });
  await about.focus();
  await expect(page.getByRole("tooltip")).toContainText("Search by the job");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await about.click();
  await expect(about).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText(/assign a shift/)).toBeVisible();
  await pageFits(page);
  return about;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "compare-1 steps, quick start and registry " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "compare", 1);
        const before = page
          .getByRole("list", { name: "Traditional Prompting" })
          .getByRole("listitem");
        const after = page.getByRole("list", { name: "Bricklane Workflow" }).getByRole("listitem");
        await expect(before).toHaveCount(5);
        await expect(after).toHaveCount(5);
        await rowsAlign(before.last(), after.last(), width === 1440);
        await disclosure(page);
        const docs = page.getByRole("button", { name: "View Docs" });
        await docs.press("Enter");
        await expect(page.getByRole("dialog", { name: "Bricklane quick start" })).toContainText(
          "Connect your data",
        );
        await page.keyboard.press("Escape");
        await expect(docs).toBeFocused();
        const browse = page.getByRole("button", { name: "Browse Registry" });
        await browse.click();
        const registry = page.getByRole("dialog", { name: "Bricklane registry" });
        await selectMarketingTab(registry, "Badge", "Approved");
        await registry.getByRole("tab", { name: "Switch" }).click();
        const previews = registry.getByRole("switch", { name: "Show previews" });
        await previews.press("Space");
        await expect(previews).toBeChecked();
        await expect(registry.getByRole("status")).toContainText("Previews are on");
        await pageFits(page);
        await registry.getByRole("button", { name: "Close" }).click();
        await expect(browse).toBeFocused();
      },
    );
    test(
      "compare-2 aligned matrix and notes " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "compare", 2);
        const table = page.getByRole("table", { name: "Workflow features" });
        await expect(table.getByRole("columnheader")).toHaveCount(3);
        await expect(table.getByRole("rowheader")).toHaveCount(9);
        await expect(table.getByText("Included", { exact: true })).toHaveCount(9);
        await disclosure(page);
        const about = await openExample(page);
        expect(await table.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
        await about.press("Escape");
        await expect(page.getByText(/assign a shift/)).toBeHidden();
        await table.getByRole("button", { name: "About Final UI Review" }).press("Enter");
        await expect(table.getByText(/a long item name/)).toBeVisible();
        await pageFits(page);
      },
    );
    test(
      "compare-3 stacked and paired tools " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "compare", 3);
        const tools = page.getByRole("list", { name: "Bricklane approach" }).getByRole("listitem");
        const manual = page
          .getByRole("list", { name: "Prompt-only approach" })
          .getByRole("listitem");
        await expect(tools).toHaveCount(7);
        await expect(manual).toHaveCount(7);
        await disclosure(page);
        const about = await openExample(page);
        await rowsAlign(tools.nth(1), manual.nth(1), width === 1440);
        await about.press("Space");
        await expect(page.getByText(/assign a shift/)).toBeHidden();
        await rowsAlign(tools.last(), manual.last(), width === 1440);
      },
    );
  }
}
