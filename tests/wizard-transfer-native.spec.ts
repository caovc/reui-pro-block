import { expect, test, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const panel = page.getByRole("tabpanel");
  expect(await panel.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  await expect(button(page, "Close fund transfer")).toBeInViewport();
}

async function open(page: Page, primitive: "base" | "radix", width: number) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width <= 320 ? 650 : width === 390 ? 844 : 1000 });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") + "#/preview/application/wizard/wizard-7?" + preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(page.getByRole("heading", { name: "Fund Transfer", exact: true })).toBeVisible();
  await expect(page.getByRole("tablist", { name: "Transfer steps" }).getByRole("tab")).toHaveCount(
    4,
  );
  await fits(page);
}

async function option(page: Page, name: string, choice: string) {
  await page.getByRole("combobox", { name, exact: true }).click();
  await page.getByRole("option", { name: choice }).click();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Fund Transfer " +
        primitive +
        " " +
        width +
        "px checks a shortfall, edits funding and simulates approval without accepting codes",
      async ({ page }) => {
        await open(page, primitive, width);
        await expect(page.getByRole("tab", { name: "Authorize" })).toBeDisabled();
        const recent = page.getByRole("region", { name: "Recent payees" });
        await expect(recent.getByRole("button")).toHaveCount(6);
        const search = page.getByRole("textbox", { name: "Search payees" });
        await search.fill("nowhere");
        await expect(page.getByText("No matching payees")).toBeVisible();
        await button(page, "Show all payees").click();
        await expect(search).toBeFocused();
        await button(page, "My wallets").click();
        await search.fill("Canada");
        await expect(button(page, "Noah Bennett ending in 6492")).toHaveCount(0);
        await expect(button(page, "Office wallet ending in 0238")).toBeVisible();
        await button(page, "All").click();
        await button(page, "Noah Bennett ending in 6492").press("Enter");
        const debit = page.getByRole("textbox", { name: "Debit from wallet" });
        await expect(debit).toHaveValue("1,842.35");
        await expect(page.getByRole("alert")).toContainText("$1,836.13");
        await expect(page.getByText("1,841.22", { exact: true })).toBeVisible();
        await fits(page);
        await debit.fill("1.135");
        const next = button(page, "Continue");
        await expect(next).toBeDisabled();
        await expect(debit).toHaveAttribute("aria-invalid", "true");
        await debit.fill("1842.35");
        await option(page, "Schedule delivery", "By Friday");
        const memo = page.getByRole("textbox", { name: /Memo for Noah Bennett/ });
        await memo.fill("Studio delivery");
        await next.click();
        await expect(page.getByRole("alert")).toContainText("Funding Source Required");
        await expect(next).toBeDisabled();
        await option(page, "Change Source", "Demo debit card");
        await expect(page.getByRole("alert")).toHaveCount(0);
        await expect(next).toBeEnabled();
        await expect(button(page, "Edit Should arrive")).toContainText("By Friday");
        await button(page, "Edit Memo").click();
        await expect(memo).toBeFocused();
        await expect(memo).toHaveValue("Studio delivery");
        await next.click();
        await fits(page);
        await next.click();
        const send = button(page, "Send transfer");
        const terms = page.getByRole("checkbox", { name: "Authorize this transfer" });
        await expect(
          page.getByRole("tabpanel").locator('input:not([type="checkbox"])'),
        ).toHaveCount(0);
        await expect(page.getByText("482613", { exact: true })).toBeVisible();
        await expect(send).toBeDisabled();
        await button(page, "Use demo code").click();
        await expect(send).toBeDisabled();
        await terms.click();
        await expect(send).toBeEnabled();
        await button(page, "Back").click();
        await next.click();
        await expect(send).toBeDisabled();
        await expect(terms).not.toBeChecked();
        await button(page, "Use demo code").click();
        await terms.click();
        await fits(page);
        await send.click();
        await expect(page.getByRole("heading", { name: "Demo transfer complete" })).toBeVisible();
        await expect(page.getByText("Studio delivery", { exact: true })).toBeVisible();
        await button(page, "New transfer").click();
        await expect(search).toHaveValue("");
        await button(page, "Close fund transfer").click();
        await expect(button(page, "Open fund transfer")).toBeFocused();
        await button(page, "Open fund transfer").press("Enter");
        await expect(recent).toBeVisible();
      },
    );
  }

  test(
    "Fund Transfer " + primitive + " 320px converts the net amount and checks balances in dollars",
    async ({ page }) => {
      await open(page, primitive, 320);
      await button(page, "Maya Ellis").click();
      const amount = page.getByRole("textbox", { name: "Debit from wallet" });
      await amount.fill("101.13");
      await page.getByLabel("Currency", { exact: true }).click();
      const search = page.getByPlaceholder("Find currency");
      await search.fill("British");
      await search.press("Enter");
      await expect(page.getByText("126.00", { exact: true })).toBeVisible();
      await expect(page.getByRole("alert")).toContainText("$121.20");
      await option(page, "Change", "Demo checking");
      await expect(page.getByRole("alert")).toHaveCount(0);
      await fits(page);
      await button(page, "Continue").click();
      await expect(button(page, "Edit Wallet debit")).toContainText("£101.13");
      await expect(button(page, "Edit Funding")).toContainText("$127.42 USD");
      await fits(page);
      await page.getByRole("tab", { name: "Amount" }).click();
      await expect(amount).toHaveValue("101.13");
    },
  );
}
