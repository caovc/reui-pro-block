import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

const sheetNames = {
  "sheet-6": "View Customizer",
  "sheet-8": "Relay Settings",
  "sheet-11": "Metric Detail Sheet",
};

function button(sheet: Locator, name: string) {
  return sheet.getByRole("button", { name, exact: true });
}

async function fits(sheet: Locator) {
  const viewport = sheet.locator('[data-slot="scroll-area-viewport"]');
  const overflow = (node: HTMLElement | SVGElement) => node.scrollWidth - node.clientWidth;
  expect(await sheet.evaluate(overflow)).toBe(0);
  expect(await viewport.evaluate(overflow)).toBe(0);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  await expect(button(sheet, "Close")).toBeInViewport();
}

async function open(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: keyof typeof sheetNames,
) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 660 : width === 390 ? 844 : 1000 });
  await page.goto(
    (primitive === "base" ? "./base/" : "./") + "#/preview/application/sheet/" + id + "?" + preset,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const name = sheetNames[id];
  const sheet = page.getByRole("dialog", { name, exact: true });
  await expect(sheet).toBeVisible();
  await fits(sheet);
  const trigger = page.getByRole("button", { name: "Open " + name, exact: true });
  async function reopen() {
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.press("Enter");
    await expect(sheet).toBeVisible();
  }
  return { sheet, trigger, reopen };
}

async function checkHint(page: Page, sheet: Locator, name: string, copy: string) {
  await button(sheet, name + " hint").hover();
  await expect(page.locator('[data-slot="tooltip-content"]')).toContainText(copy);
  await button(sheet, "Close").hover();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(
      "View Customizer " +
        primitive +
        " " +
        width +
        "px uses keyboard controls, resets and retains only saved preferences",
      async ({ page }) => {
        const { sheet, reopen } = await open(page, primitive, width, "sheet-6");
        const totals = sheet.getByRole("switch", { name: "Group Totals" });
        const deck = sheet.getByRole("radio", { name: "Select Command Deck layout" });
        const rail = sheet.getByRole("radio", { name: "Select Insight Rail layout" });
        await expect(sheet.getByRole("switch")).toHaveCount(4);
        await expect(sheet.getByRole("radio")).toHaveCount(2);
        await expect(totals).not.toBeChecked();
        await expect(deck).toBeChecked();
        await checkHint(page, sheet, "Layout Mode", "review details");
        await totals.press("Space");
        await expect(totals).toBeChecked();
        await deck.focus();
        // Radix selects on deferred focus while the navigation key is down.
        await page.keyboard.down("ArrowRight");
        try {
          await expect(rail).toBeFocused();
          await expect(rail).toBeChecked();
        } finally {
          await page.keyboard.up("ArrowRight");
        }
        await expect(rail).toBeFocused();
        await expect(rail).toBeChecked();
        await button(sheet, "Reset").click();
        await expect(deck).toBeChecked();
        await expect(totals).not.toBeChecked();
        await sheet.getByText("Insight Rail", { exact: true }).click();
        await expect(rail).toBeChecked();
        await totals.click();
        await button(sheet, "Save").click();
        await reopen();
        await expect(rail).toBeChecked();
        await expect(totals).toBeChecked();
        await button(sheet, "Reset").click();
        await button(sheet, "Close").click();
        await reopen();
        await expect(rail).toBeChecked();
        await expect(totals).toBeChecked();
        await fits(sheet);
      },
    );

    test(
      "Relay Settings " +
        primitive +
        " " +
        width +
        "px validates the label and preserves all eleven fields",
      async ({ page }) => {
        const { sheet, reopen } = await open(page, primitive, width, "sheet-8");
        const label = sheet.getByRole("textbox", { name: "Panel Label", exact: true });
        const save = button(sheet, "Save Settings");
        const select = (name: string) => sheet.getByRole("combobox", { name, exact: true });
        const toggle = (name: string) => sheet.getByRole("switch", { name, exact: true });
        const switches = ["Workdays Only", "Priority Escalation", "Retry Failed Sends"];
        const choices = [
          ["Quiet window start", "18:30", "17:00"],
          ["Quiet window end", "08:00", "07:30"],
          ["Region clock", "Asia/Tashkent", "America/New York"],
          ["Delivery channel", "Workspace inbox", "Mobile push"],
          ["Digest cadence", "Twice daily", "Manual only"],
          ["Digest route", "Ops brief", "Handoff thread"],
          ["Escalation delay", "10 minutes", "Next cycle"],
        ];
        await expect(save).toBeInViewport();
        await label.fill("   ");
        await save.click();
        await expect(label).toBeFocused();
        await expect(label).toHaveAttribute("aria-invalid", "true");
        await expect(sheet.getByText("Enter a panel label.")).toBeVisible();
        await label.fill("  Support desk  ");
        await checkHint(page, sheet, "Quiet Window", "next day");
        for (const [name, initial, choice] of choices) {
          await expect(select(name)).toContainText(initial);
          await select(name).click();
          await page.getByRole("option", { name: choice, exact: true }).click();
          await expect(select(name)).toContainText(choice);
        }
        await checkHint(page, sheet, "Priority Escalation", "selected delay");
        for (const name of switches) {
          await expect(toggle(name)).toBeChecked();
          await toggle(name).click();
          await expect(toggle(name)).not.toBeChecked();
        }
        await expect(select("Escalation delay")).toBeDisabled();
        await fits(sheet);
        await save.click();
        await reopen();
        await expect(label).toHaveValue("Support desk");
        for (const [name, , choice] of choices) await expect(select(name)).toContainText(choice);
        for (const name of switches) await expect(toggle(name)).not.toBeChecked();
        await expect(select("Escalation delay")).toBeDisabled();
        await button(sheet, "Reset").click();
        await expect(label).toHaveValue("Launch desk relay");
        for (const [name, initial] of choices) await expect(select(name)).toContainText(initial);
        for (const name of switches) await expect(toggle(name)).toBeChecked();
        await expect(select("Escalation delay")).toBeEnabled();
        await save.click();
        await reopen();
        await expect(label).toHaveValue("Launch desk relay");
        await fits(sheet);
      },
    );

    test(
      "Metric Detail Sheet " +
        primitive +
        " " +
        width +
        "px shows a read-only target and dated change history",
      async ({ page }) => {
        const { sheet, trigger } = await open(page, primitive, width, "sheet-11");
        await expect(sheet.getByText("MET-609", { exact: true })).toBeVisible();
        await expect(sheet.getByText("62.4%", { exact: true })).toBeVisible();
        await expect(sheet.getByText("+3.1 pts")).toBeVisible();
        await expect(
          sheet.getByRole("progressbar", { name: "Activation target progress" }),
        ).toHaveAttribute("aria-valuenow", "89");
        await expect(sheet.getByText("template_applied", { exact: true })).toBeVisible();
        await expect(sheet.getByRole("region", { name: "Owners" }).getByRole("img")).toHaveCount(4);
        await expect(sheet.getByText("Fires below 55%", { exact: false })).toBeVisible();
        await expect(sheet.getByRole("textbox")).toHaveCount(0);
        await expect(sheet.getByRole("button")).toHaveCount(1);
        const timeline = sheet.locator('[data-slot="timeline-item"]');
        await expect(timeline).toHaveCount(4);
        await expect(timeline.first()).toContainText("Target raised to 70%");
        await timeline.last().scrollIntoViewIfNeeded();
        await expect(timeline.last()).toBeInViewport();
        await expect(timeline.last().locator("time")).toHaveAttribute("datetime", "2026-05-28");
        await expect(sheet.getByRole("heading", { name: "Activation rate" })).toBeInViewport();
        await fits(sheet);
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
        await expect(trigger).toBeFocused();
      },
    );
  }

  test(
    "Settings " + primitive + " 320px keeps both footer actions on screen while scrolling",
    async ({ page }) => {
      for (const id of ["sheet-6", "sheet-8"] as const) {
        const { sheet } = await open(page, primitive, 320, id);
        const last =
          id === "sheet-6" ? sheet.getByRole("radio").last() : sheet.getByRole("switch").last();
        await last.scrollIntoViewIfNeeded();
        await expect(last).toBeInViewport();
        await expect(button(sheet, "Reset")).toBeInViewport({ ratio: 1 });
        await expect(button(sheet, id === "sheet-6" ? "Save" : "Save Settings")).toBeInViewport({
          ratio: 1,
        });
        await fits(sheet);
      }
    },
  );
}
