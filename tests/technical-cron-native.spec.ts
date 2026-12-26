import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function openCron(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: "sheet-12" | "sheet-13",
) {
  const style = width === 390 ? "sera" : "nova";
  const mount = primitive === "base" ? "./base/" : "./";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(mount + "#/preview/application/sheet/" + id + "?" + preset);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const name = id === "sheet-12" ? "Cron Job Detail" : "New Cron Job";
  const sheet = page.getByRole("dialog", { name, exact: true });
  await expect(sheet).toBeVisible();
  await checkWidth(sheet);
  return sheet;
}

function button(sheet: Locator, name: string) {
  return sheet.getByRole("button", { name, exact: true });
}

async function checkWidth(sheet: Locator) {
  expect(
    await sheet.evaluate((node) =>
      [node, ...Array.from(node.children)].every(
        (part) => part.scrollWidth <= part.clientWidth + 1,
      ),
    ),
  ).toBe(true);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await sheet.page().evaluate(() => innerWidth),
  );
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`New Cron Job ${primitive} ${width}px validates in order and calculates the next occurrences`, async ({
      page,
    }) => {
      const sheet = await openCron(page, primitive, width, "sheet-13");
      const name = sheet.getByRole("textbox", { name: "Name", exact: true });
      const command = sheet.getByRole("textbox", { name: "Command", exact: true });
      const cron = sheet.getByRole("textbox", { name: "Cron Expression", exact: true });
      const create = button(sheet, "Create Job");
      await expect(cron).toHaveValue("0 * * * *");
      await expect(sheet.getByText("First run in 40m")).toBeVisible();
      await create.click();
      await expect(name).toBeFocused();
      await expect(name).toHaveAccessibleDescription("Enter a job name.");
      await name.fill("Preview job");
      await create.click();
      await expect(command).toBeFocused();
      await command.fill("bricklane preview");
      await cron.fill("0 0 31 2 *");
      await create.click();
      await expect(cron).toBeFocused();
      await expect(cron).toHaveAccessibleDescription(/never fires/);
      await expect(sheet.getByText("Next 3 Runs")).toBeHidden();
      await cron.fill("60 * * * *");
      await expect(cron).toHaveAccessibleDescription(/between 0 and 59/);
      if (width === 390) {
        await sheet.getByRole("combobox", { name: "Schedule", exact: true }).click();
        await page.getByRole("option", { name: "Every 5 min", exact: true }).click();
      } else {
        await sheet
          .locator('[data-slot="toggle-group"]')
          .getByText("Every 5 min", { exact: true })
          .click();
      }
      await expect(cron).toHaveValue("*/5 * * * *");
      await expect(sheet.getByText("First run in 5m")).toBeVisible();
      await expect(sheet.getByText("Tue, Sep 29, 14:35 UTC", { exact: true })).toBeVisible();
      await sheet.getByRole("combobox", { name: "Timezone" }).click();
      await page.getByRole("option", { name: "New York (UTC-4)" }).click();
      await cron.fill("0 11 * * *");
      await expect(sheet.getByText("Tue, Sep 29, 11:00 UTC-4", { exact: true })).toBeVisible();
      await expect(sheet.getByText("First run in 40m")).toBeVisible();
      const start = sheet.getByRole("switch", { name: "Start enabled" });
      await start.press("Space");
      await expect(start).not.toBeChecked();
      await expect(sheet.getByText("Starts paused", { exact: true })).toBeVisible();
      await create.click();
      await expect(sheet).toBeHidden();
      await expect(page.getByText("Preview job created in preview", { exact: true })).toBeVisible();
      const open = button(page.locator("body"), "Open New Cron Job");
      await expect(open).toBeFocused();
      await open.press("Enter");
      await expect(name).toHaveValue("");
      await expect(page.getByText("Preview job created in preview", { exact: true })).toHaveCount(
        0,
      );
      await button(sheet, "Cancel").click();
      await expect(sheet).toBeHidden();
    });

    test(`Cron Job Detail ${primitive} ${width}px retains state across runs, tabs and job navigation`, async ({
      page,
    }) => {
      const sheet = await openCron(page, primitive, width, "sheet-12");
      const overview = sheet.getByRole("tab", { name: "Overview", exact: true });
      const settings = sheet.getByRole("tab", { name: "Settings", exact: true });
      const menu = button(sheet, "More job actions");
      await expect(
        sheet.getByRole("heading", { name: "Import bank settlement files" }),
      ).toBeVisible();
      await expect(sheet.getByText("2 of 32")).toBeVisible();
      await expect(sheet.getByRole("alert")).toContainText("4 consecutive failures");
      await expect(sheet.locator('[data-reui-chart="c-chart-1"]')).toBeVisible();
      await menu.press("Enter");
      await page.getByRole("menuitem", { name: "Skip Next Run" }).click();
      await expect(sheet.getByText("in 10m", { exact: true })).toBeHidden();
      await button(sheet, "Pause").click();
      await expect(sheet.getByText("Resume to schedule future runs.")).toBeVisible();
      await button(sheet, "Resume").click();
      await button(sheet, "View Log").press("Enter");
      await expect(sheet.getByRole("tab", { name: /Runs\s*21/ })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(sheet.getByText("17 succeeded")).toBeVisible();
      await button(sheet, "Show more").click();
      await expect(button(sheet, "Show less")).toBeVisible();
      await checkWidth(sheet);
      await button(sheet, "Retry Run").click();
      await expect(button(sheet, "Run Now")).toBeDisabled();
      await expect(sheet.getByText("Retry of RUN-58254", { exact: true })).toBeVisible();
      await expect(sheet.getByText("18 succeeded")).toBeVisible();
      await expect(sheet.getByText("Healthy", { exact: true })).toBeVisible();
      await settings.click();
      const cron = sheet.getByRole("textbox", { name: "Cron Expression", exact: true });
      await cron.fill("0 25 * * *");
      await button(sheet, "Save Changes").click();
      await expect(cron).toBeFocused();
      await button(sheet, "Discard").click();
      await expect(overview).toBeFocused();
      await settings.click();
      await expect(cron).toHaveValue("30 * * * *");
      await cron.fill("0 9 * * 1-5");
      await button(sheet, "Increase Retries").click();
      await sheet.getByRole("switch", { name: "Alert on failure" }).click();
      await checkWidth(sheet);
      await button(sheet, "Save Changes").click();
      await expect(sheet.getByText("Weekdays at 09:00 UTC", { exact: true }).first()).toBeVisible();
      await expect(sheet.getByText("4", { exact: true })).toBeVisible();
      await expect(sheet.getByText("Off", { exact: true })).toBeVisible();
      await settings.click();
      await sheet.getByRole("combobox", { name: "Timezone" }).click();
      await page.getByRole("option", { name: "Dublin (UTC+1)" }).click();
      await button(sheet, "Save Changes").click();
      await expect(
        sheet.getByText("Weekdays at 09:00 Dublin (UTC+1)", { exact: true }).first(),
      ).toBeVisible();
      await button(sheet, "Next job").click();
      await expect(sheet.getByText("3 of 32")).toBeVisible();
      await page.keyboard.press("k");
      await expect(sheet.getByText("2 of 32")).toBeVisible();
      await expect(
        sheet.getByText("Weekdays at 09:00 Dublin (UTC+1)", { exact: true }).first(),
      ).toBeVisible();
      await expect(sheet.getByText("Healthy", { exact: true })).toBeVisible();
      await menu.click();
      await page.getByRole("menuitem", { name: "Duplicate Job" }).click();
      await expect(sheet.getByText("33 of 33")).toBeVisible();
      await expect(sheet.getByText("Paused", { exact: true }).first()).toBeVisible();
      await sheet.getByRole("tab", { name: /Runs\s*0/ }).click();
      await expect(sheet.getByText("No runs yet")).toBeVisible();
      await button(sheet, "Run Now").click();
      await expect(sheet.getByText("1 succeeded")).toBeVisible();
      await menu.click();
      await page.getByRole("menuitem", { name: "Delete Job" }).click();
      const confirm = page.getByRole("alertdialog", { name: "Delete job?" });
      await expect(confirm).toBeVisible();
      await button(confirm, "Delete Job").click();
      await expect(confirm).toBeHidden();
      await expect(menu).toBeFocused();
      await expect(sheet.getByText("32 of 32")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(
        page.getByRole("button", { name: "Open Cron Job Detail", exact: true }),
      ).toBeFocused();
    });
  }
}
