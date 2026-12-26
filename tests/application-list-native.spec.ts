import { expect, test, type Locator, type Page } from "@playwright/test";
import catalog from "../src/data/catalog.json" with { type: "json" };

const entries = catalog
  .flatMap((section) => section.blocks)
  .filter((entry) => entry.group === "application" && entry.category === "list");
const button = (scope: Page | Locator, name: string) =>
  scope.getByRole("button", { name, exact: true });

async function fits(region: Locator) {
  const overflow = await region.evaluate((element) => [
    document.documentElement.scrollWidth - innerWidth,
    element.scrollWidth - element.clientWidth,
    ...Array.from(
      element.querySelectorAll(
        'table, [data-slot="table-container"], [role="tabpanel"]:not([hidden]):not([inert])',
      ),
      (el) => el.scrollWidth - el.clientWidth,
    ),
  ]);
  expect(
    overflow.every((extra) => extra <= 0),
    JSON.stringify(overflow),
  ).toBe(true);
}

async function openList(page: Page, primitive: "base" | "radix", width: number, id: number) {
  const entry = entries.find((item) => item.id === "list-" + id)!;
  const style = width === 320 ? "sera" : "nova";
  const mode = width === 320 ? "dark" : "light";
  await page.setViewportSize({ width, height: width === 320 ? 680 : width < 640 ? 844 : 1000 });
  const preset = new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode }) });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") +
      "#/preview/application/list/" +
      entry.id +
      "?" +
      preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const region = page.getByRole("region", { name: entry.name, exact: true });
  await expect(region).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await fits(region);
  return region;
}

async function period(scope: Locator, name: string) {
  const tab = scope.getByRole("tab", { name, exact: true });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const panel = scope.getByRole("tabpanel", { name, exact: true });
  await expect(panel).toBeVisible();
  return panel;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 1440]) {
    const context = primitive + " " + width + "px";

    test(
      "list-1 " + context + " order breakdown opens from the keyboard and returns focus",
      async ({ page }) => {
        const box = await openList(page, primitive, width, 1);
        const trigger = button(box, "Open Total Orders details");
        await trigger.focus();
        await page.keyboard.press("Enter");
        const dialog = page.getByRole("dialog", { name: "Total Orders", exact: true });
        await expect(dialog).toContainText(
          "1,208 delivered orders and 38 orders still in transit.",
        );
        await fits(dialog);
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
        await trigger.click();
        await button(dialog, "Done").click();
        await expect(trigger).toBeFocused();
      },
    );

    test(
      "list-2 " + context + " changes the number of ranked funds without changing their values",
      async ({ page }) => {
        const box = await openList(page, primitive, width, 2);
        const filter = box.getByRole("combobox", { name: "Filter funds shown" });
        const funds = box.getByRole("listitem");
        await expect(funds).toHaveCount(3);
        for (const [label, count] of [
          ["Top 5 Funds", 5],
          ["All funds", 7],
          ["Top 3 Funds", 3],
        ] as const) {
          await filter.click();
          await page.getByRole("option", { name: label, exact: true }).click();
          await expect(funds).toHaveCount(count);
          await expect(funds.first()).toContainText("Northbank Cash");
          await expect(funds.first()).toContainText("$7,928,400");
        }
        await fits(box);
      },
    );

    test(
      "list-3 " + context + " explains fund percentages and changes deposit periods",
      async ({ page }) => {
        const box = await openList(page, primitive, width, 3);
        const hint = button(box, "Capital Inflows info");
        await hint.focus();
        await expect(page.getByRole("tooltip")).toContainText("share of all sample deposits");
        await page.keyboard.press("Escape");
        await expect(page.getByRole("tooltip")).toBeHidden();
        const all = await period(box, "All Time");
        await expect(all).toContainText("$42.8M");
        await expect(all).toContainText("39%");
        const weekly = await period(box, "Weekly");
        await expect(weekly).toContainText("$7.6M");
        await expect(weekly).toContainText("48%");
        await fits(box);
      },
    );

    test(
      "list-4 " + context + " validates an asset and keeps additions in both periods until Undo",
      async ({ page }) => {
        const box = await openList(page, primitive, width, 4);
        const open = button(box, "Add Asset");
        await open.click();
        const dialog = page.getByRole("dialog", { name: "Add Asset", exact: true });
        await fits(dialog);
        const quantity = dialog.getByLabel("Quantity", { exact: true });
        await quantity.fill("0.0000001");
        await button(dialog, "Add holding").click();
        await expect(quantity).toBeFocused();
        await expect(quantity).toHaveAttribute("aria-invalid", "true");
        await expect(dialog).toContainText("six decimal places");
        await quantity.fill("1.5");
        await button(dialog, "Add holding").click();
        await expect(dialog).toBeHidden();
        await expect(open).toBeFocused();
        const solana = box.getByRole("listitem").filter({ hasText: "Solana" });
        await expect(solana).toHaveCount(1);
        await expect(solana).toContainText("1.5 SOL");
        await expect(solana).toContainText("$214.20");
        const all = await period(box, "All Time");
        await expect(all).toContainText("1.5 SOL");
        await expect(all).toContainText("0.0534 BTC");
        await button(box, "Undo").click();
        await expect(open).toBeFocused();
        await expect(all).not.toContainText("SOL");
        const weekly = await period(box, "Weekly");
        await expect(weekly).not.toContainText("SOL");
        await expect(weekly).toContainText("0.052 BTC");
        await fits(box);
      },
    );

    test(
      "list-5 " + context + " keeps dates and the direction of every credit and debit visible",
      async ({ page }) => {
        const box = await openList(page, primitive, width, 5);
        const rows = box.getByRole("listitem");
        await expect(rows).toHaveCount(5);
        await expect(rows.first()).toContainText("May 12, 2026");
        await expect(rows.first()).toContainText("+ $1,980");
        await expect(rows.filter({ hasText: "Bitcoin Sold" })).toContainText("− $2,450");
        await expect(rows.last()).toContainText("May 6, 2026");
      },
    );

    for (const id of [6, 7]) {
      test(
        "list-" +
          id +
          " " +
          context +
          " expands transactions and resets the row limit for another period",
        async ({ page }) => {
          const box = await openList(page, primitive, width, id);
          const wallet = id === 6;
          const rows = box
            .getByRole("tabpanel", { name: "Weekly", exact: true })
            .getByRole("listitem");
          await expect(rows).toHaveCount(wallet ? 4 : 5);
          await expect(rows.first()).toContainText(wallet ? "+ 8.4910 AVAX" : "$3,100.00");
          const show = button(box, wallet ? "View All" : "View More");
          await show.click();
          await expect(rows).toHaveCount(wallet ? 6 : 7);
          await expect(rows.last()).toContainText(wallet ? "To: Reserve" : "Farmers Market");
          await fits(box);
          await button(box, "Show Less").click();
          await expect(rows).toHaveCount(wallet ? 4 : 5);
          await show.click();
          const all = await period(box, "All Time");
          await expect(show).toHaveAttribute("aria-expanded", "false");
          await expect(all.getByRole("listitem")).toHaveCount(wallet ? 4 : 5);
          await expect(all).toContainText(wallet ? "+ 68.4020 AVAX" : "$18,750.00");
          await fits(box);
        },
      );
    }

    for (const id of [8, 9]) {
      test(
        "list-" + id + " " + context + " toggles a local connection and remembers hidden rows",
        async ({ page }) => {
          const box = await openList(page, primitive, width, id);
          const manual = id === 9;
          const rows = box.getByRole("listitem");
          const more = button(box, manual ? "Browse More" : "See All Integrations");
          await expect(rows).toHaveCount(5);
          await more.click();
          await expect(rows).toHaveCount(7);
          const enable = button(
            box,
            manual ? "Add Report Builder integration" : "Connect Mixpanel",
          );
          const disable = button(
            box,
            manual ? "Remove Report Builder integration" : "Disconnect Mixpanel",
          );
          await enable.click();
          await expect(disable).toHaveAttribute("aria-pressed", "true");
          await expect(box.getByRole("status")).toContainText(
            manual ? "Report Builder added." : "Mixpanel connected.",
          );
          await fits(box);
          await button(box, "Show Less").click();
          await expect(rows).toHaveCount(5);
          await more.click();
          await expect(disable).toHaveAttribute("aria-pressed", "true");
          await disable.click();
          await expect(enable).toHaveAttribute("aria-pressed", "false");
          await expect(box.getByRole("status")).toContainText("Local preview only.");
        },
      );
    }

    for (const id of [10, 11]) {
      test(
        "list-" +
          id +
          " " +
          context +
          " keyboard search preserves signed values, clears and restores all rows",
        async ({ page }) => {
          const box = await openList(page, primitive, width, id);
          const recent = id === 10;
          const input = box.getByRole("textbox", { name: "Search" });
          const table = box.getByRole("table");
          const status = box.getByRole("status");
          await expect(status).toHaveText("4 companies");
          await page.keyboard.press("Control+k");
          await expect(input).toBeFocused();
          await input.fill(recent ? "kite" : "bRaZiL");
          await expect(status).toHaveText("1 company");
          await expect(table).toContainText(recent ? "Kite Finance" : "Kindlefield");
          await expect(table).toContainText(recent ? "−$92,000" : "−$2.1M");
          await fits(box);
          await input.fill("no such company");
          await expect(status).toHaveText("0 companies");
          await expect(table).toContainText("No matching companies");
          await page.keyboard.press("Escape");
          await expect(input).toHaveValue("");
          await expect(status).toHaveText("4 companies");
          await input.fill("ORBIT");
          await expect(table).toContainText(recent ? "Orbit Freight" : "Orbit Labs");
          await button(box, "Clear search").click();
          await expect(input).toBeFocused();
          await expect(status).toHaveText("4 companies");
        },
      );
    }
  }
}
