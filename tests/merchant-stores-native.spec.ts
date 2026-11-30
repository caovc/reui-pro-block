import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import {
  createSalesTargetStores,
  INITIAL_TARGET_MONTH,
} from "../src/blocks/data/grid-advanced-sales-target-model";
import { storePnlRows } from "../src/blocks/data/grid-advanced-seeds";

test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });
test.describe.configure({ timeout: 30000, retries: 0 });

async function sidebar(page: Page, width: number) {
  if (
    width === 390 &&
    !(await page.getByRole("button", { name: /switch retail chain/ }).isVisible())
  )
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
}

async function navigate(page: Page, width: number, name: "Performance" | "Store P&L") {
  await sidebar(page, width);
  const link = page.getByRole("link", { name, exact: true });
  if (!(await link.isVisible()))
    await page.getByRole("button", { name: "Stores", exact: true }).click();
  await link.click();
  await expect(
    page.locator(`[data-merchant-stores="${name === "Performance" ? "performance" : "pnl"}"]`),
  ).toBeVisible();
  await expect(
    page
      .locator(
        `[data-merchant-stores="${name === "Performance" ? "performance" : "pnl"}"] tbody tr[data-row-id]`,
      )
      .first(),
  ).toBeVisible();
  if (width === 390)
    await expect(page.getByRole("button", { name: /switch retail chain/ })).toBeHidden();
}

async function chain(page: Page, width: number, name: string) {
  await sidebar(page, width);
  await page.getByRole("button", { name: /switch retail chain/ }).click();
  await page.getByRole("menuitem", { name, exact: true }).click();
  await expect(page).toHaveURL(/\/home(?:\?|$)/);
  if (
    width === 390 &&
    (await page.getByRole("button", { name: /switch retail chain/ }).isVisible())
  ) {
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /switch retail chain/ })).toBeHidden();
  }
}

async function snapshot(page: Page, label: string) {
  const wait = page.waitForEvent("download");
  await page
    .getByRole("status", { name: label, exact: true })
    .getByRole("button", { name: "Download snapshot", exact: true })
    .click();
  const path = await (await wait).path();
  if (!path) throw new Error("Expected the actual browser download");
  return JSON.parse(await readFile(path, "utf8"));
}

function independentReview(stores: ReturnType<typeof createSalesTargetStores>) {
  const totals = { actual: 0, target: 0, on: 0, close: 0, behind: 0, no: 0 };
  for (const store of stores) {
    const fact = store.facts.find((item) => item.month === INITIAL_TARGET_MONTH)!;
    totals.actual += fact.actualCents;
    totals.target += fact.targetCents;
    if (!fact.targetCents) totals.no++;
    else if (fact.actualCents >= fact.targetCents) totals.on++;
    else if (fact.actualCents * 100 >= fact.targetCents * 95) totals.close++;
    else totals.behind++;
  }
  return totals;
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    for (const path of ["performance", "pnl"] as const) {
      test(`Merchant Stores ${primitive} ${width}px ${path} saves actual local approvals and resets when leaving`, async ({
        page,
        baseURL,
      }, info) => {
        if (!baseURL) throw new Error("A frozen Merchant preview is required");
        const faults: string[] = [];
        page.on("pageerror", (error) => faults.push(error.message));
        page.on("console", (message) => {
          if (["error", "warning"].includes(message.type())) faults.push(message.text());
        });
        const origin = new URL("./", baseURL);
        if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
        const entry = new URL(primitive === "base" ? "base/" : "./", origin);
        const preset = new URLSearchParams({
          preset: JSON.stringify({
            primitive,
            style: width === 1440 ? "sera" : "nova",
            mode: "light",
          }),
        });
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
        await page.goto(`${entry}#/template-preview/merchant/stores/${path}?${preset}`);
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
        const root = page.locator(`[data-merchant-stores="${path}"]`);
        await expect(root).toBeVisible();
        const action = page.getByRole("button", {
          name: path === "pnl" ? "Sign Off P&L" : "Submit Review",
          exact: true,
        });
        const title = path === "pnl" ? "Sign Off LTM P&L?" : "Submit Store Review?";
        await action.click();
        const dialog = page.getByRole("alertdialog", { name: title, exact: true });
        await expect(dialog).toBeVisible();
        await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(dialog).toBeHidden();
        await expect(action).toBeFocused();
        await expect(
          page.getByRole("status", {
            name: path === "pnl" ? "Saved P&L sign-off" : "Saved store review",
            exact: true,
          }),
        ).toHaveCount(0);
        const name = `Native ${path} ${primitive} ${width}`;
        if (path === "performance") {
          const records = createSalesTargetStores();
          await root.getByRole("button", { name: records[0].name, exact: true }).click();
          const editor = page.getByRole("dialog", { name: "Store sales", exact: true });
          await editor.getByLabel("Store name", { exact: true }).fill(name);
          await editor.getByLabel("Actual sales", { exact: true }).fill("123456.78");
          await editor.getByLabel("Actual sales", { exact: true }).press("Tab");
          await editor.getByLabel("Sales target", { exact: true }).fill("99999.99");
          await editor.getByLabel("Sales target", { exact: true }).press("Tab");
          await editor.getByRole("button", { name: "Save changes", exact: true }).click();
          await editor.locator("form").getByRole("button", { name: "Close", exact: true }).click();
          records[0].name = name;
          const fact = records[0].facts.find((item) => item.month === INITIAL_TARGET_MONTH)!;
          fact.actualCents = 12345678;
          fact.targetCents = 9999999;
          await expect(root.getByRole("button", { name, exact: true })).toBeVisible();
          await action.click();
          const totals = independentReview(records);
          await expect(dialog).toContainText(`${records.length} stores`);
          await expect(dialog).toContainText(
            `${totals.on} on target, ${totals.close} close and ${totals.behind} behind`,
          );
          await page.screenshot({ path: info.outputPath("merchant-store-review-dialog.png") });
          await dialog.getByRole("button", { name: "Submit Review", exact: true }).click();
          await expect(action).toBeFocused();
          const saved = await snapshot(page, "Saved store review");
          expect(saved.chain).toBe("Bricklane");
          expect(saved.records).toEqual({ month: INITIAL_TARGET_MONTH, stores: records });
          await root.getByRole("button", { name: "Previous month", exact: true }).click();
          await expect(
            page.getByRole("status", { name: "Saved store review", exact: true }),
          ).toContainText("Current records have changed");
          expect(await snapshot(page, "Saved store review")).toEqual(saved);
          await navigate(page, width, "Store P&L");
          await navigate(page, width, "Performance");
          await expect(
            root.getByRole("button", { name: records[0].name, exact: true }),
          ).toHaveCount(0);
          await expect(
            root.getByRole("button", { name: createSalesTargetStores()[0].name, exact: true }),
          ).toBeVisible();
          await expect(
            page.getByRole("status", { name: "Saved store review", exact: true }),
          ).toHaveCount(0);
          await chain(page, width, "Linden Market");
          await navigate(page, width, "Performance");
          await expect(root.getByRole("button", { name, exact: true })).toHaveCount(0);
          await expect(
            page.getByRole("status", { name: "Saved store review", exact: true }),
          ).toHaveCount(0);
          await chain(page, width, "Bricklane");
          await navigate(page, width, "Performance");
          await expect(
            page.getByRole("status", { name: "Saved store review", exact: true }),
          ).toHaveCount(0);
          await expect(root.getByRole("button", { name, exact: true })).toHaveCount(0);
        } else {
          await root.getByRole("button", { name: "New Store", exact: true }).click();
          const editor = page.getByRole("dialog", { name: "New store", exact: true });
          await editor.getByLabel("Store name", { exact: true }).fill(name);
          await editor.getByRole("button", { name: "Create", exact: true }).click();
          await expect(editor).toBeHidden();
          await root.getByRole("textbox", { name: "Search stores...", exact: true }).fill(name);
          await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(1);
          await action.click();
          const salesCents = storePnlRows.reduce(
            (sum, row) => sum + Math.round(row.sales * 100000000),
            0,
          );
          const profitCents = storePnlRows.reduce(
            (sum, row) => sum + Math.round(row.profit * 100),
            0,
          );
          const losses = storePnlRows.filter((row) => row.profit < 0).length;
          await expect(dialog).toContainText(`${storePnlRows.length + 1} stores`);
          await expect(dialog).toContainText(`${losses} stores closed at a loss`);
          await page.screenshot({ path: info.outputPath("merchant-store-pnl-dialog.png") });
          await dialog.getByRole("button", { name: "Sign Off", exact: true }).click();
          await expect(action).toBeFocused();
          const saved = await snapshot(page, "Saved P&L sign-off");
          expect(saved.chain).toBe("Bricklane");
          expect(saved.records.length).toBe(storePnlRows.length + 1);
          expect(saved.records.at(-1).name).toBe(name);
          expect(
            saved.records.reduce(
              (sum: number, row: (typeof storePnlRows)[number]) =>
                sum + Math.round(row.sales * 100000000),
              0,
            ),
          ).toBe(salesCents);
          expect(
            saved.records.reduce(
              (sum: number, row: (typeof storePnlRows)[number]) =>
                sum + Math.round(row.profit * 100),
              0,
            ),
          ).toBe(profitCents);
          await root.getByRole("button", { name: "New Store", exact: true }).click();
          await editor.getByLabel("Store name", { exact: true }).fill(`${name} second`);
          await editor.getByRole("button", { name: "Create", exact: true }).click();
          await expect(
            page.getByRole("status", { name: "Saved P&L sign-off", exact: true }),
          ).toContainText("Current records have changed");
          expect(await snapshot(page, "Saved P&L sign-off")).toEqual(saved);
          await navigate(page, width, "Performance");
          await navigate(page, width, "Store P&L");
          await expect(
            page.getByRole("status", { name: "Saved P&L sign-off", exact: true }),
          ).toHaveCount(0);
          await root.getByRole("textbox", { name: "Search stores...", exact: true }).fill(name);
          await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(0);
          await chain(page, width, "Linden Market");
          await navigate(page, width, "Store P&L");
          await expect(
            page.getByRole("status", { name: "Saved P&L sign-off", exact: true }),
          ).toHaveCount(0);
          await root.getByRole("textbox", { name: "Search stores...", exact: true }).fill(name);
          await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(0);
          await chain(page, width, "Bricklane");
          await navigate(page, width, "Store P&L");
          await expect(
            page.getByRole("status", { name: "Saved P&L sign-off", exact: true }),
          ).toHaveCount(0);
          await root.getByRole("textbox", { name: "Search stores...", exact: true }).fill(name);
          await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(0);
        }
        await page.screenshot({ path: info.outputPath(`merchant-stores-${path}-saved.png`) });
        expect(faults).toEqual([]);
      });
    }
  }
}
