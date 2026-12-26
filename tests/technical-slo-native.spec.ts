import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function checkWidth(sheet: Locator) {
  expect(await sheet.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(
    await sheet
      .locator(":scope > .overflow-y-auto")
      .evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBe(0);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

async function openSlo(page: Page, primitive: "base" | "radix", width: number, item: 20 | 21) {
  const style = width < 640 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  const root = primitive === "base" ? "./base/" : "./";
  await page.setViewportSize({ width, height: width < 640 ? 844 : 1000 });
  await page.goto(`${root}#/preview/application/sheet/sheet-${item}?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const title = item === 20 ? "SLO Error Budget" : "New SLO";
  const sheet = page.getByRole("dialog", { name: title, exact: true });
  await expect(sheet.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await checkWidth(sheet);
  const button = (name: string) => sheet.getByRole("button", { name, exact: true });
  const heading = (name: string) => sheet.getByRole("heading", { name, exact: true });
  const tab = (name: string | RegExp) => sheet.getByRole("tab", { name });
  const name = sheet.getByRole("textbox", { name: "Name", exact: true });
  return { sheet, button, heading, tab, name };
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`SLO Error Budget ${primitive} ${width}px recalculates the budget and restores changes`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const { sheet, button, heading, tab, name } = await openSlo(page, primitive, width, 20);
      await expect(heading("Ledger write integrity")).toBeVisible();
      await expect(sheet.getByText("1 of 18", { exact: true })).toBeVisible();
      await expect(sheet.getByRole("alert")).toContainText("42% over");
      const chart = sheet.getByRole("group", { name: "Daily error budget" });
      await expect(chart.locator('[data-reui-chart="c-chart-1"] g[role="button"]')).toHaveCount(37);
      await chart.press("Shift+ArrowLeft");
      await expect(chart.locator("..")).toContainText("1.5% spent");
      await button("Clear range").click();
      await expect(button("Clear range")).toHaveCount(0);
      await button("Mute Alerts").click();
      await tab("Burn Rate").click();
      await expect(sheet.locator('[data-reui-chart="c-chart-12"]')).toHaveCount(5);
      await expect(sheet.getByText("Muted", { exact: true })).toHaveCount(3);
      await button("Unmute Alerts").click();
      await expect(sheet.getByText("Clear", { exact: true })).toHaveCount(3);
      await checkWidth(sheet);
      const eventTab = tab(/^Events/);
      await eventTab.click();
      const switchEvent = sheet.getByRole("switch", {
        name: "Count Replica handover toward the budget",
      });
      await expect(switchEvent).toBeChecked();
      await switchEvent.click();
      await expect(sheet.getByText("Healthy", { exact: true })).toBeVisible();
      await tab("Overview").click();
      await expect(sheet.getByText("Deploy Freeze")).toHaveCount(0);
      await expect(sheet.getByText("32%", { exact: true })).toBeVisible();
      await button("Next SLO").click();
      await expect(heading("Search index freshness")).toBeVisible();
      await page.keyboard.press("k");
      await expect(heading("Ledger write integrity")).toBeVisible();
      await eventTab.click();
      await expect(switchEvent).not.toBeChecked();
      await switchEvent.click();
      await expect(sheet.getByText("Exhausted", { exact: true })).toBeVisible();
      await button("Edit").click();
      await name.fill("Temporary title");
      await button("Discard").click();
      await expect(heading("Ledger write integrity")).toBeVisible();
      await tab("Settings").click();
      await name.fill("Journal integrity");
      await sheet.getByText("7 days", { exact: true }).click();
      await button("Save Changes").click();
      await expect(heading("Journal integrity")).toBeVisible();
      await expect(sheet).toContainText("99.99% over 7 days");
      await expect(eventTab).toContainText("1");
      const menu = async (action: string) => {
        await button("More SLO actions").click();
        await page.getByRole("menuitem", { name: action, exact: true }).click();
      };
      await menu("Copy as OpenSLO");
      const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
      await expect.poll(clipboard).toContain('"displayName": "Journal integrity"');
      const exported = JSON.parse(await clipboard());
      expect(exported.spec.timeWindow).toEqual([{ duration: "7d", isRolling: true }]);
      await menu("Duplicate SLO");
      await expect(heading("Journal integrity (copy)")).toBeVisible();
      await expect(sheet.getByText("2 of 19", { exact: true })).toBeVisible();
      await menu("Delete SLO");
      const confirm = page.getByRole("alertdialog", { name: "Delete SLO?" });
      await confirm.getByRole("button", { name: "Delete SLO", exact: true }).click();
      await expect(heading("Search index freshness")).toBeVisible();
      await button("Undo").click();
      await expect(heading("Journal integrity (copy)")).toBeVisible();
      await checkWidth(sheet);
    });

    test(`New SLO ${primitive} ${width}px guards blank names, updates presets and saves a local objective`, async ({
      page,
    }) => {
      const { sheet, button, heading, name } = await openSlo(page, primitive, width, 21);
      const submit = button("Create SLO");
      await expect(submit).toBeDisabled();
      await expect(sheet).toContainText("40m 19s of full outage");
      await expect(sheet).toContainText("46.2K requests");
      await name.fill("    ");
      await expect(submit).toBeDisabled();
      await name.fill("  Payment round trip  ");
      await sheet.getByRole("combobox", { name: "Indicator" }).click();
      await page.getByRole("option", { name: "Latency" }).click();
      const threshold = sheet.locator('[data-slot="number-field-input"]');
      await expect(threshold).toHaveValue("300");
      await button("Increase threshold").click();
      await expect(threshold).toHaveValue("350");
      await sheet
        .getByRole("textbox", { name: "Good Event" })
        .fill("Payment confirmed before deadline");
      await sheet.getByText("99.99%", { exact: true }).click();
      await sheet.getByText("30 days", { exact: true }).click();
      await expect(sheet).toContainText("4m 19s of full outage");
      const alerts = sheet.getByRole("switch", { name: "Burn alerts" });
      const paging = sheet.getByRole("switch", { name: "Page on fast burn" });
      await alerts.click();
      await expect(paging).toBeDisabled();
      await alerts.click();
      await expect(paging).toBeEnabled();
      await paging.click();
      await sheet.getByRole("combobox", { name: "Owner" }).click();
      await page.getByRole("option", { name: /Leila Grant/ }).click();
      await checkWidth(sheet);
      await submit.click();
      await expect(heading("Payment round trip")).toBeVisible();
      await expect(sheet).toContainText("99.99% over 30 days");
      await expect(sheet).toContainText("350 ms");
      await expect(sheet).toContainText("Leila Grant");
      await button("Edit").click();
      await expect(paging).not.toBeChecked();
      await name.fill("New title");
      await button("Discard").click();
      await expect(heading("Payment round trip")).toBeVisible();
      await button("New SLO").click();
      await expect(name).toHaveValue("");
      await expect(submit).toBeDisabled();
      await button("Cancel").click();
      await expect(sheet).toBeHidden();
      await expect(page.getByRole("button", { name: "Open New SLO" })).toBeVisible();
    });
  }
}
