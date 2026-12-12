import { expect, test } from "@playwright/test";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, style] of [
    [390, "sera"],
    [1440, "nova"],
  ] as const) {
    test(`Golf ${foundation} ${style} ${width} opens an upcoming event with its field and tee times`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
      });
      const events = "#/template-preview/golf-robot-fleet/events";
      await page.goto(`${mount}${events}?${preset}`);
      const main = page.locator('[data-golf-admin="events"]');
      await expect(main.getByRole("heading", { name: "Events", exact: true })).toBeVisible();
      await main.getByRole("tab", { name: "Upcoming", exact: true }).click();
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
  }
}
