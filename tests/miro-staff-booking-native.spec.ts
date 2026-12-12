import { expect, test } from "@playwright/test";

for (const [primitive, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  test(`Miro ${primitive} carries booked rooms, durations and notes into Staff`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
    });
    await page.goto(`${mount}#/template-preview/miro?${preset}`);
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
    const panel = page.locator(".miro-dashboard-sidebar:visible");
    const chair = panel.locator(".miro-open-chair").filter({ hasText: "Dr. Felix Bennett" });
    await chair.click();
    const form = page.getByRole("dialog", { name: "New Booking", exact: true });
    await form.getByRole("combobox", { name: "Patient", exact: true }).click();
    await page.getByRole("option", { name: "Katherine Chen", exact: true }).click();
    await form.getByRole("combobox", { name: "End", exact: true }).click();
    await page.getByRole("option", { name: "09:30 AM", exact: true }).click();
    await form.getByRole("textbox", { name: "Room", exact: true }).fill("Op 4");
    const note = "Confirm follow-up.\nShare visit summary.";
    await form.getByRole("textbox", { name: "Note", exact: true }).fill(note);
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form).toBeHidden();

    const staff = page.getByRole("button", { name: "Staff", exact: true }).first();
    await staff.click();
    const column = page
      .locator('[data-slot="kanban-column"]')
      .filter({ hasText: "Dr. Felix Bennett" });
    const card = column.locator('[data-slot="kanban-item"]').filter({ hasText: "Katherine Chen" });
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("08:45 AM");
    await expect(card).toContainText("Op 4 · 45m");
    await expect(card).not.toContainText("Confirm follow-up");
    await card.getByRole("button", { name: /Katherine Chen/ }).click();
    const details = page.getByRole("dialog", { name: "Katherine Chen", exact: true });
    await expect(details).toContainText("08:45 AM · Op 4 · 45m");
    await expect(details.getByText(note, { exact: true })).toBeVisible();
    await details.getByRole("combobox", { name: "Visit status" }).click();
    await page.getByRole("option", { name: "Arrived", exact: true }).click();
    await details.getByRole("button", { name: "Save visit" }).click();
    await expect(details).toBeHidden();
    await page.getByRole("button", { name: "Dashboard", exact: true }).first().click();
    await staff.click();
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("Arrived");
    await expect(card).toContainText("Op 4 · 45m");
  });
}
