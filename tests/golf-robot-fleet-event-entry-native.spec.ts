import { expect, test, type Page } from "@playwright/test";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, style] of [
    [390, "sera"],
    [1440, "nova"],
  ] as const) {
    async function openUpcoming(page: Page) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const query = new URLSearchParams({
        preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
      });
      await page.goto(`${mount}#/template-preview/golf-robot-fleet/events?${query}`);
      const main = page.locator('[data-golf-admin="events"]');
      await main.getByRole("tab", { name: "Upcoming", exact: true }).click();
      return main;
    }

    test(`Golf ${foundation} ${style} ${width} respects closed event registration and preserves live admission`, async ({
      page,
    }) => {
      const main = await openUpcoming(page);
      const edit = main.getByRole("button", { name: "Edit Autumn Pairs", exact: true });
      const field = main.getByRole("link", { name: "Open field for Autumn Pairs" });
      await expect(field).toContainText("Entries closed");
      await edit.click();
      const editor = page.getByRole("dialog", { name: "Autumn Pairs", exact: true });
      const picker = editor.getByRole("combobox", { name: "Find a member to add" });
      const add = editor.getByRole("button", { name: "Add member", exact: true });
      const takingEntries = editor.getByRole("switch", { name: "Taking entries" });
      await expect(editor.locator(".golf-admin-field-members a")).toHaveCount(18);
      await expect(takingEntries).not.toBeChecked();
      await expect(add).toBeDisabled();
      await expect(picker).toBeDisabled();
      await takingEntries.click();
      await expect(add).toBeDisabled();
      await editor.getByRole("button", { name: "Save changes" }).click();
      await expect(edit).toBeFocused();
      await expect(field).toContainText("Entries open");
      await edit.click();
      await expect(picker).toBeEnabled();
      await add.click();
      await expect(editor.locator(".golf-admin-field-members a")).toHaveCount(19);
      await editor.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(field).toContainText("19 of 48");

      await main.getByRole("tab", { name: "Live", exact: true }).click();
      await main.getByRole("button", { name: "Open event", exact: true }).click();
      const live = page.getByRole("dialog", { name: "Club Stableford League", exact: true });
      await expect(live.getByRole("switch", { name: "Taking entries" })).not.toBeChecked();
      await expect(live.locator(".golf-admin-field-members a")).toHaveCount(28);
      await live.getByRole("button", { name: "Add member", exact: true }).click();
      await expect(live.locator(".golf-admin-field-members a")).toHaveCount(29);
    });

    test(`Golf ${foundation} ${style} ${width} shows a full event consistently before and after the last registration`, async ({
      page,
    }) => {
      const main = await openUpcoming(page);
      const fieldLink = main.getByRole("link", { name: "Open field for Junior Skills Clinic" });
      await expect(fieldLink).toContainText("8 of 12");
      await main.getByRole("button", { name: "Edit Junior Skills Clinic", exact: true }).click();
      const editor = page.getByRole("dialog", { name: "Junior Skills Clinic", exact: true });
      const places = editor.getByRole("textbox", { name: "Places", exact: true });
      await expect(editor.getByRole("switch", { name: "Taking entries" })).toBeChecked();
      await places.fill("8");
      await places.press("Tab");
      await editor.getByRole("button", { name: "Save changes" }).click();
      await expect(fieldLink).toContainText("Full");
      await fieldLink.click();
      const field = main.getByRole("region", { name: "Field", exact: true });
      await expect(field).toContainText("8 of 8 places");
      const detailsTab = main.getByRole("tab", { name: "Details", exact: true });
      await detailsTab.click();
      const details = main.getByRole("region", { name: "Details", exact: true });
      const state = details
        .locator("dl > div")
        .filter({ has: page.getByText("Entries", { exact: true }) })
        .locator("dd");
      await expect(state).toHaveText("Full");
      const edit = details.getByRole("button", { name: "Edit event", exact: true });
      const add = editor.getByRole("button", { name: "Add member", exact: true });
      await edit.click();
      await expect(add).toBeDisabled();
      await places.fill("9");
      await places.press("Tab");
      await expect(add).toBeDisabled();
      await editor.getByRole("button", { name: "Save changes" }).click();
      await expect(state).toHaveText("Open");
      await edit.click();
      await add.click();
      await expect(editor.locator(".golf-admin-field-members a")).toHaveCount(9);
      await expect(add).toBeDisabled();
      await expect(editor.getByRole("combobox", { name: "Find a member to add" })).toBeDisabled();
      await editor.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(state).toHaveText("Full");
      await main.getByRole("tab", { name: "Field", exact: true }).click();
      await expect(field).toContainText("9 of 9 places");
      await main.getByRole("tab", { name: "Tee times", exact: true }).click();
      await expect(
        main.getByRole("region", { name: "Tee times", exact: true }).locator("tbody tr"),
      ).toHaveCount(3);
      await main.getByRole("link", { name: "Back to events", exact: true }).click();
      await expect(fieldLink).toContainText("9 of 9");
      await expect(fieldLink).toContainText("Full");
    });
  }
}
