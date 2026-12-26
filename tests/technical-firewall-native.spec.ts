import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const titles = {
  "sheet-17": "New Firewall Rule",
  "sheet-18": "Edit Firewall Rule",
  "sheet-19": "Firewall Request",
};

function button(owner: Locator | Page, name: string) {
  return owner.getByRole("button", { name, exact: true });
}

async function checkWidth(sheet: Locator) {
  expect(
    await sheet.evaluate((node) =>
      [node, ...Array.from(node.children)].every(
        (part) => part.scrollWidth <= part.clientWidth + 1,
      ),
    ),
  ).toBe(true);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

async function openSheet(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: keyof typeof titles,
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
  const sheet = page.getByRole("dialog", { name: titles[id], exact: true });
  await expect(sheet).toBeVisible();
  await checkWidth(sheet);
  return sheet;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`New Firewall Rule ${primitive} ${width}px validates and previews conditions using native Filters`, async ({
      page,
    }) => {
      const sheet = await openSheet(page, primitive, width, "sheet-17");
      const filters = sheet.getByRole("group", { name: "Request conditions", exact: true });
      await expect(filters).toHaveAttribute("data-slot", "filters-advanced");
      const frame = sheet.locator('[data-slot="frame"]');
      const name = sheet.getByRole("textbox", { name: "Name", exact: true });
      const create = button(sheet, "Create Rule");
      await create.click();
      await expect(name).toBeFocused();
      await name.fill("Client preview policy");
      await create.click();
      await expect(button(filters, "Add condition")).toBeFocused();
      await button(filters, "Add group").click();
      await expect(filters.locator('[data-slot="filter-group"]')).toBeVisible();
      await button(filters, "Group options").click();
      await page.getByRole("menuitem", { name: "Remove group" }).click();
      await expect(filters.locator('[data-slot="filters-advanced-empty"]')).toBeVisible();
      await button(filters, "Add condition").click();
      await page.getByRole("option", { name: "Path", exact: true }).click();
      await page.getByRole("option", { name: "starts with", exact: true }).click();
      const path = filters.getByRole("textbox", { name: "Path", exact: true });
      await expect(path).toBeFocused();
      await path.fill("/private/");
      await path.press("Enter");
      await expect(frame).toContainText("Meets 3 of the last 150 requests");
      await expect(frame.getByRole("listitem")).toHaveCount(3);
      await expect(sheet.locator('[data-slot="code-block-code"]')).toContainText(
        'http.path starts_with "/private/"',
      );
      await expect(button(sheet, "Copy expression")).toBeEnabled();
      const enabled = sheet.getByRole("switch", { name: "Enabled" });
      await enabled.press("Space");
      await expect(frame).toContainText("Rule disabled");
      await expect(frame.getByRole("listitem")).toHaveCount(0);
      await enabled.press("Space");
      const challenge = sheet.getByRole("radio", { name: "Challenge", exact: true });
      await challenge.press("Space");
      await expect(challenge).toBeChecked();
      await sheet.getByRole("combobox", { name: "Priority" }).click();
      await page.getByRole("option", { name: "Bottom of the list" }).click();
      await checkWidth(sheet);
      await create.click();
      await expect(sheet).toBeHidden();
      await expect(page.getByText("Client preview policy created in preview")).toBeVisible();
      await expect(button(page, "Open New Firewall Rule")).toBeFocused();
    });

    test(`Edit Firewall Rule ${primitive} ${width}px isolates row edits, historic matches, save and deletion undo`, async ({
      page,
    }) => {
      const sheet = await openSheet(page, primitive, width, "sheet-18");
      const save = button(sheet, "Save Rule");
      const rule = sheet.getByRole("tabpanel", { name: "Rule", exact: true });
      const matches = sheet.getByRole("tabpanel", { name: "Matches", exact: true });
      const frame = rule.locator('[data-slot="frame"]:visible');
      const history = matches.locator('[data-slot="frame"]:visible');
      const rows = sheet.locator('[data-slot="filter-row"]');
      await expect(save).toBeDisabled();
      await expect(rows).toHaveCount(4);
      await expect(frame).toContainText("Meets 9 of the last 150 requests");
      await expect(frame.getByRole("listitem")).toHaveCount(4);
      await button(rows.first(), "starts with").click();
      await page.getByRole("option", { name: "is", exact: true }).click();
      await expect(button(rows.first(), "is")).toBeVisible();
      await expect(button(rows.nth(1), "contains")).toBeVisible();
      await expect(frame).toContainText("Meets 6 of the last 150 requests");
      await button(sheet, "Or, change combinator").click();
      await expect(button(sheet, "And, change combinator")).toBeVisible();
      await expect(frame).toContainText("Meets 0 of the last 150 requests");
      await checkWidth(sheet);
      await sheet.getByRole("tab", { name: "Matches", exact: true }).click();
      await expect(matches).toBeVisible();
      await expect(rule).toBeHidden();
      await expect(history).toContainText("In the sampled log, 9 events");
      await expect(history.getByRole("listitem")).toHaveCount(9);
      await sheet.getByRole("tab", { name: "Rule", exact: true }).click();
      await expect(rule).toBeVisible();
      await expect(matches).toBeHidden();
      await expect(frame).toContainText("Meets 0 of the last 150 requests");
      await expect(save).toBeEnabled();
      await save.click();
      await expect(save).toBeDisabled();
      await expect(button(sheet, "Undo")).toBeFocused();
      await button(sheet, "Undo").press("Enter");
      await expect(frame).toContainText("Meets 9 of the last 150 requests");
      await expect(button(rows.first(), "starts with")).toBeVisible();
      const confirm = page.getByRole("alertdialog", { name: "Delete rule?" });
      await button(sheet, "Delete").click();
      await button(confirm, "Cancel").click();
      await expect(confirm).toBeHidden();
      await button(sheet, "Delete").click();
      await button(confirm, "Delete Rule").click();
      await expect(sheet.getByText("Rule deleted", { exact: true })).toBeVisible();
      await button(sheet, "Undo").click();
      await expect(rows).toHaveCount(4);
      await expect(save).toBeDisabled();
      await button(sheet, "Clear all").click();
      await save.click();
      await expect(button(sheet, "Add condition")).toBeFocused();
      await button(sheet, "Cancel").click();
      await expect(sheet).toBeHidden();
    });

    test(`Firewall Request ${primitive} ${width}px keeps decisions stable while changing local lists and drafting a rule`, async ({
      page,
    }) => {
      const sheet = await openSheet(page, primitive, width, "sheet-19");
      await expect(sheet.getByText("2 of 112")).toBeVisible();
      await expect(sheet.getByRole("alert")).toContainText("Blocked by Block scanner probes");
      await expect(button(sheet, "Copy ray ID")).toBeVisible();
      await button(sheet, "Block IP").click();
      await expect(sheet.getByRole("status")).toHaveText(
        "203.0.113.12 added to the local blocklist.",
      );
      await button(sheet, "Allow IP").click();
      await expect(button(sheet, "Block IP")).toHaveAttribute("aria-pressed", "false");
      await expect(button(sheet, "Allow IP")).toHaveAttribute("aria-pressed", "true");
      await sheet.getByRole("tab", { name: "Trace", exact: true }).click();
      await expect(sheet.getByText("No match", { exact: true })).toHaveCount(5);
      await expect(sheet.getByText("Block scanner probes", { exact: true })).toBeVisible();
      await sheet.getByRole("tab", { name: "Raw", exact: true }).click();
      await expect(button(sheet, "Copy JSON")).toBeVisible();
      await button(sheet, "Show more").click();
      const json = sheet.locator('[data-slot="code-block-code"]');
      await expect(json).toContainText("203.0.113.12");
      await expect(json).toContainText("blocked");
      await checkWidth(sheet);
      await button(sheet, "Older event").click();
      await expect(sheet.getByText("3 of 112")).toBeVisible();
      await expect(json).toContainText("198.51.100.9");
      await page.keyboard.press("k");
      await expect(sheet.getByText("2 of 112")).toBeVisible();
      await expect(button(sheet, "Allow IP")).toHaveAttribute("aria-pressed", "true");
      await button(sheet, "Create Rule").click();
      await expect(sheet.getByRole("heading", { name: "Create rule from request" })).toBeFocused();
      await expect(sheet.getByRole("textbox", { name: "IP address" })).toHaveValue("203.0.113.12");
      await expect(sheet.locator('[data-slot="code-block-code"]')).toContainText(
        'ip.src is "203.0.113.12"',
      );
      await button(sheet, "Cancel").click();
      await expect(button(sheet, "Create Rule")).toBeFocused();
      await expect(sheet.getByRole("tab", { name: "Raw", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await page.keyboard.press("j");
      await expect(sheet.getByText("3 of 112")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(sheet).toBeHidden();
      await expect(button(page, "Open Firewall Request")).toBeFocused();
    });
  }
}
