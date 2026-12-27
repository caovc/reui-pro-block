import { expect, test, type Page } from "@playwright/test";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, style] of [
    [390, "sera"],
    [1440, "nova"],
  ] as const) {
    const events = "#/template-preview/golf-robot-fleet/events";
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
    });
    async function openUpcoming(page: Page) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(`${mount}${events}?${preset}`);
      const main = page.locator('[data-golf-admin="events"]');
      await expect(main.getByRole("heading", { name: "Events", exact: true })).toBeVisible();
      await main.getByRole("tab", { name: "Upcoming", exact: true }).click();
      return main;
    }
    test(`Golf ${foundation} ${style} ${width} opens an upcoming event with its field and tee times`, async ({
      page,
    }) => {
      const main = await openUpcoming(page);
      const link = main.getByRole("link", { name: "Open field for Autumn Pairs" });
      await expect(link).toHaveAttribute("href", `${events}/event-2?${preset}`);
      await expect(link.getByText("Autumn Pairs", { exact: true })).toBeVisible();
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(main.getByRole("heading", { name: "Autumn Pairs", exact: true })).toBeVisible();
      const field = main.getByRole("region", { name: "Field", exact: true });
      await expect(field.locator("tbody tr")).toHaveCount(18);
      await expect(field).toContainText("18 of 48 places");
      await expect(field).toContainText("4 still to pay");
      const member = field.locator("tbody tr").first().getByRole("link");
      const memberName = await member.innerText();
      await expect(member).toHaveAttribute("href", /\/members\/golf-member-\d+\?preset=/);
      await member.click();
      await expect(
        page.getByRole("heading", { name: memberName, level: 1, exact: true }),
      ).toBeVisible();
      await page.goBack();
      await expect(field.locator("tbody tr")).toHaveCount(18);

      await main.getByRole("tab", { name: "Tee times", exact: true }).click();
      const schedule = main.getByRole("region", { name: "Tee times", exact: true });
      const groups = schedule.locator("tbody tr");
      await expect(groups).toHaveCount(5);
      await expect(groups.nth(0)).toContainText("9:04 AM");
      await expect(groups.nth(0)).toContainText(memberName);
      await expect(groups.nth(1)).toContainText("9:12 AM");
      await expect(groups.last()).toContainText("9:36 AM");

      await main.getByRole("tab", { name: "Details", exact: true }).click();
      const details = main.getByRole("region", { name: "Details", exact: true });
      await expect(details).toContainText("Four-ball better ball");
      const edit = details.getByRole("button", { name: "Edit event", exact: true });
      await edit.click();
      const editor = page.getByRole("dialog", { name: "Autumn Pairs", exact: true });
      await expect(editor.getByRole("textbox", { name: "Name", exact: true })).toHaveValue(
        "Autumn Pairs",
      );
      await editor.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(edit).toBeFocused();

      await page.reload();
      await expect(field.locator("tbody tr")).toHaveCount(18);
      await main.getByRole("link", { name: "Back to events", exact: true }).click();
      await expect(main.getByRole("tab", { name: "Upcoming", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await main.getByRole("link", { name: "Open field for Twilight Scramble" }).click();
      await main.getByRole("tab", { name: "Tee times", exact: true }).click();
      await expect(groups).toHaveCount(9);
      for (const row of await groups.all()) {
        await expect(row).toContainText("9:04 AM");
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

    test(`Golf ${foundation} ${style} ${width} distinguishes a shotgun start from timed groups in the editor`, async ({
      page,
    }) => {
      const main = await openUpcoming(page);
      await main.getByRole("link", { name: "Open field for Twilight Scramble" }).click();
      const times = main.getByRole("tab", { name: "Tee times", exact: true });
      await times.click();
      const groups = main
        .getByRole("region", { name: "Tee times", exact: true })
        .locator("tbody tr");
      await expect(groups).toHaveCount(9);
      await expect(groups.first()).toContainText("9:04 AM");
      await expect(groups.last()).toContainText("9:04 AM");
      await main.getByRole("tab", { name: "Details", exact: true }).click();
      const edit = main.getByRole("button", { name: "Edit event", exact: true });
      await edit.click();
      const editor = page.getByRole("dialog", { name: "Twilight Scramble", exact: true });
      const start = editor.getByRole("combobox", { name: "How play starts", exact: true });
      const interval = editor.getByRole("combobox", { name: "Tee interval", exact: true });
      const schedule = editor.locator("form p").filter({ hasText: "already entered" });
      await expect(start).toContainText("Shotgun");
      await expect(schedule).toHaveText("36 already entered · All groups start at 9:04 AM.");
      await expect(interval).toBeDisabled();
      await start.click();
      await page.getByRole("option", { name: "Tee times", exact: true }).click();
      await expect(interval).toBeEnabled();
      await interval.click();
      await page.getByRole("option", { name: "10 minutes", exact: true }).click();
      await expect(schedule).toHaveText(
        "36 already entered · Tee times from 9:04 AM, every 10 minutes.",
      );
      await editor.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(edit).toBeFocused();
      await times.click();
      await expect(groups).toHaveCount(9);
      await expect(groups.nth(1)).toContainText("9:14 AM");
      await expect(groups.last()).toContainText("10:24 AM");
    });

    test(`Golf ${foundation} ${style} ${width} keeps long event names inside the title column`, async ({
      page,
    }) => {
      const main = await openUpcoming(page);
      await main.getByRole("button", { name: "Edit Autumn Pairs", exact: true }).click();
      const editor = page.getByRole("dialog", { name: "Autumn Pairs", exact: true });
      const name = "Harbor" + "Championship".repeat(6);
      await editor.getByRole("textbox", { name: "Name", exact: true }).fill(name);
      await editor.getByRole("button", { name: "Save changes", exact: true }).click();
      // The renamed row can paint before the dialog restores focus. Enter
      // must follow the user's move from the edit button to the field link.
      await expect(editor).toBeHidden();
      await expect(main.getByRole("button", { name: `Edit ${name}`, exact: true })).toBeFocused();
      const link = main.getByRole("link", { name: `Open field for ${name}`, exact: true });
      const title = link.getByText(name, { exact: true });
      await expect(title).toBeVisible();
      const overflow = await title.evaluate((el) => {
        const text = document.createRange();
        text.selectNodeContents(el);
        return text.getBoundingClientRect().right - el.getBoundingClientRect().right;
      });
      expect(overflow).toBeLessThanOrEqual(1);
      await link.focus();
      await expect(link).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(main.getByRole("heading", { name, exact: true })).toBeVisible();
      await page.goBack();
      await expect(main.getByRole("button", { name: `Edit ${name}`, exact: true })).toBeVisible();
    });

    test(`Golf ${foundation} ${style} ${width} dismisses a detail editor when browser Back returns to Upcoming`, async ({
      page,
    }) => {
      const main = await openUpcoming(page);
      const link = main.getByRole("link", { name: "Open field for Autumn Pairs" });
      await link.click();
      await main.getByRole("tab", { name: "Details", exact: true }).click();
      await main.getByRole("button", { name: "Edit event", exact: true }).click();
      const editor = page.getByRole("dialog", { name: "Autumn Pairs", exact: true });
      const name = editor.getByRole("textbox", { name: "Name", exact: true });
      await expect(name).toHaveValue("Autumn Pairs");
      await name.fill("Unsaved autumn field");
      await page.goBack();
      await expect.poll(() => new URL(page.url()).hash).toBe(`${events}?${preset}`);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(main.getByRole("tab", { name: "Upcoming", exact: true })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(link).toContainText("Autumn Pairs");
      const edit = main.getByRole("button", { name: "Edit Autumn Pairs", exact: true });
      await edit.click();
      await expect(editor).toHaveCount(1);
      await expect(name).toHaveValue("Autumn Pairs");
      await editor.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(edit).toBeFocused();
      await page.goForward();
      await expect(main.getByRole("heading", { name: "Autumn Pairs", exact: true })).toBeVisible();
      await expect(page.getByRole("dialog")).toHaveCount(0);
    });
  }
}
