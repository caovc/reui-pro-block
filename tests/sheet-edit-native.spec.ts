import { expect, test, type Locator, type Page } from "@playwright/test";
test.use({ actionTimeout: 5000 });

function button(root: Locator, name: string) {
  return root.getByRole("button", { name, exact: true });
}
function row(sheet: Locator, name: string) {
  return sheet.getByRole("group", { name, exact: true });
}
async function fits(sheet: Locator) {
  const measure = (el: HTMLElement | SVGElement) => el.scrollWidth - el.clientWidth;
  expect(await sheet.evaluate(measure)).toBe(0);
  expect(await sheet.locator('[data-slot="scroll-area-viewport"]').first().evaluate(measure)).toBe(
    0,
  );
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}
async function open(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: "sheet-1" | "sheet-9",
) {
  const style = width <= 390 ? "sera" : "nova";
  await page.setViewportSize({ width, height: width === 320 ? 660 : 844 });
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/sheet/${id}?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const name = id === "sheet-1" ? "Create Project" : "Ticket Edit Sheet";
  const sheet = page.getByRole("dialog", { name, exact: true });
  await expect(sheet).toBeVisible();
  await fits(sheet);
  return sheet;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`Create Project ${primitive} ${width}px submits seven properties and clears the next draft`, async ({
      page,
    }) => {
      const sheet = await open(page, primitive, width, "sheet-1");
      const create = button(sheet, "Create project");
      const name = sheet.getByRole("textbox", { name: "Project name" });
      await expect(create).toBeDisabled();
      await name.fill("   ");
      await expect(name).toHaveAttribute("aria-invalid", "true");
      await name.fill("Mobile checkout");
      await sheet
        .getByRole("textbox", { name: "Project description" })
        .fill("Test the new basket.");
      const select = (label: string) => sheet.getByLabel("Select " + label, { exact: true });
      for (const [field, placeholder, option] of [
        ["project status", "Change status", "Paused"],
        ["project priority", "Change priority", "Urgent"],
        ["project lead", "Select lead", "Leo Grant"],
        ["project milestone", "Find milestone", "Pilot release"],
      ]) {
        const picker = select(field);
        await picker.click();
        const input = page.getByPlaceholder(placeholder, { exact: true });
        await input.fill(option);
        await input.press("Enter");
        await expect(picker).toContainText(option);
      }
      const members = select("project members");
      await members.click();
      await page.getByRole("option", { name: /Nora Chen/ }).click();
      await page.getByPlaceholder("Select members").press("Escape");
      await expect(members).toContainText("1 member");
      const labels = select("project labels");
      await labels.click();
      await page.getByRole("option", { name: "Support", exact: true }).click();
      await page.getByPlaceholder("Select labels").press("Escape");
      await expect(labels).toContainText("Support");
      const date = select("target date");
      await date.click();
      await page.getByRole("option", { name: /^Tomorrow/ }).click();
      await expect(date).toContainText("Tomorrow");
      await fits(sheet);
      await create.click();
      await expect(sheet.getByText("Project created", { exact: true })).toBeVisible();
      await expect(name).toHaveValue("Mobile checkout");
      await button(sheet, "Create another").click();
      await expect(name).toHaveValue("");
      await expect(name).toBeFocused();
      await expect(date).toContainText("Set target date");
      await expect(select("project lead")).toContainText("No lead");
      await expect(create).toBeDisabled();
    });

    test(`Ticket Edit ${primitive} ${width}px isolates row saves, validation, discard and batched changes`, async ({
      page,
    }) => {
      const sheet = await open(page, primitive, width, "sheet-9");
      const saveAll = button(sheet, "Save changes");
      await expect(saveAll).toBeDisabled();
      await expect(button(sheet, "Edit Owners")).toHaveCount(0);
      await button(sheet, "Edit Status").click();
      await row(sheet, "Status").getByRole("combobox").click();
      await page.getByRole("option", { name: "Pending", exact: true }).click();
      await button(sheet, "Edit Channel").click();
      const channel = sheet.getByRole("textbox", { name: "Channel" });
      await channel.fill("bad name");
      await expect(button(sheet, "Save Channel")).toBeDisabled();
      await expect(saveAll).toBeDisabled();
      await button(sheet, "Save Status").click();
      await expect(button(sheet, "Edit Status")).toBeVisible();
      await expect(row(sheet, "Status")).toContainText("Pending");
      await expect(channel).toHaveValue("bad name");
      await channel.fill("account-help");
      await channel.press("Enter");
      await expect(button(sheet, "Edit Channel")).toBeVisible();
      await expect(row(sheet, "Channel")).toContainText("account-help");
      await button(sheet, "Edit SLA").click();
      await row(sheet, "SLA").getByRole("switch").click();
      await button(sheet, "Discard SLA").click();
      await expect(row(sheet, "SLA")).toContainText("SLA Met");
      await button(sheet, "Show all values").click();
      await expect(sheet.getByText("Created", { exact: true })).toBeVisible();
      await button(sheet, "Edit Updates").click();
      await row(sheet, "Updates").getByRole("switch").click();
      await button(sheet, "Hide values").click();
      await expect(sheet.getByText("1 hidden change")).toBeVisible();
      await button(sheet, "Edit Form").click();
      await row(sheet, "Form").locator('[data-slot="combobox-trigger"]').click();
      await page.getByRole("option", { name: "Login Help", exact: true }).click();
      await saveAll.click();
      await expect(sheet.getByText("Ticket changes saved", { exact: true })).toBeVisible();
      await expect(row(sheet, "Form")).toContainText("Login Help");
      await button(sheet, "Show all values").click();
      await expect(row(sheet, "Updates")).toContainText("Notifications off");
      await expect(sheet.getByText("Just now", { exact: true })).toBeVisible();
      await expect(saveAll).toBeDisabled();
      await fits(sheet);
    });
  }

  test(`Create Project ${primitive} 320px keeps nested pickers and guide inside the sheet`, async ({
    page,
  }) => {
    const sheet = await open(page, primitive, 320, "sheet-1");
    const status = sheet.getByLabel("Select project status", { exact: true });
    await status.click();
    await page.getByPlaceholder("Change status").press("Escape");
    await expect(status).toBeFocused();
    const target = sheet.getByLabel("Select target date", { exact: true });
    await target.click();
    await page.getByRole("option", { name: "Custom date...", exact: true }).click();
    const calendar = page.getByRole("dialog", { name: "Pick a date" });
    await expect(calendar.getByRole("grid")).toHaveCount(1);
    await button(calendar, "Confirm").click();
    await expect(calendar).toBeHidden();
    await expect(target).not.toContainText("Set target date");
    await button(sheet, "View Guide").click();
    const guide = page.getByRole("dialog", { name: "Project planning guide" });
    await expect(guide).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(guide).toBeHidden();
    await fits(sheet);
    await button(sheet, "Close project").click();
    await expect(page.getByRole("button", { name: "Open Create Project" })).toBeFocused();
  });

  test(`Ticket Edit ${primitive} 320px updates owners, tags and the calendar without losing the drawer`, async ({
    page,
  }) => {
    const sheet = await open(page, primitive, 320, "sheet-9");
    await button(sheet, "Show all values").click();
    await button(sheet, "Edit Owners").click();
    await row(sheet, "Owners").locator('[data-slot="combobox-trigger"]').click();
    await page.getByRole("option", { name: /Nora Chen/ }).click();
    await page.getByPlaceholder("Select members").press("Escape");
    await button(sheet, "Edit Tags").click();
    await row(sheet, "Tags").locator('[data-slot="combobox-trigger"]').click();
    await page.getByRole("option", { name: "Support", exact: true }).click();
    await page.getByPlaceholder("Select labels").press("Escape");
    await button(sheet, "Edit Due Date").click();
    await button(sheet, "Due Date").click();
    const calendar = page.locator('[data-slot="calendar"]');
    await expect(calendar.getByRole("grid")).toBeVisible();
    await calendar.getByRole("button", { name: /December 17th, 2026/ }).click();
    await button(sheet, "Save changes").click();
    await expect(row(sheet, "Owners")).toContainText("Nora Chen");
    await expect(row(sheet, "Tags")).toContainText(/support/i);
    await expect(row(sheet, "Due Date")).toContainText("Dec 17, 2026");
    await fits(sheet);
  });
}
