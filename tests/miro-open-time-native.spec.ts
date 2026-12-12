import { expect, test, type Locator, type Page } from "@playwright/test";

async function expectSlot(form: Locator, doctor: string, start: string, end: string) {
  await expect(form.getByRole("combobox", { name: "Practitioner", exact: true })).toHaveText(
    doctor,
  );
  await expect(form.getByRole("textbox", { name: "Date", exact: true })).toHaveValue("2026-10-22");
  await expect(form.getByRole("combobox", { name: "Start", exact: true })).toHaveText(start);
  await expect(form.getByRole("combobox", { name: "End", exact: true })).toHaveText(end);
}

for (const [primitive, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const [width, style] of [
    [390, "sera"],
    [1440, "nova"],
  ] as const) {
    async function openTime(page: Page) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      await page.goto(`${mount}#/template-preview/miro?${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      if (width === 390)
        await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
      const panel = page.locator(".miro-dashboard-sidebar:visible");
      const slots = panel.locator(".miro-open-slot");
      await expect(slots).toHaveCount(5);
      const form = page.getByRole("dialog", { name: "New Booking", exact: true });
      return { panel, slots, form };
    }

    test(`Miro ${primitive} ${width} expands open time without leaving the dashboard`, async ({
      page,
    }) => {
      const { panel, slots, form } = await openTime(page);
      const url = page.url();
      const more = panel.getByRole("button", { name: "Show all 18", exact: true });
      await more.focus();
      await page.keyboard.press("Enter");
      await expect(slots).toHaveCount(18);
      expect(page.url()).toBe(url);
      const fewer = panel.getByRole("button", { name: "Show fewer", exact: true });
      await expect(fewer).toBeFocused();
      await slots.last().click();
      const end = form.getByRole("combobox", { name: "End", exact: true });
      await expect(end).toContainText("PM");
      await page.keyboard.press("Escape");
      await expect(slots.last()).toBeFocused();
      await fewer.click();
      await expect(slots).toHaveCount(5);
      await expect(more).toBeFocused();
      const first = panel
        .locator(".miro-secondary-header")
        .getByRole("button", { name: /Book the first open slot/ });
      await first.click();
      await expectSlot(form, "Dr. Leila Hart", "08:00 AM", "08:30 AM");
      await form.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(first).toBeFocused();
      expect(page.url()).toBe(url);
    });

    test(`Miro ${primitive} ${width} starts with the selected chair's earliest opening`, async ({
      page,
    }) => {
      const { panel, form } = await openTime(page);
      const chair = panel.locator(".miro-open-chair").filter({ hasText: "Dr. Felix Bennett" });
      await expect(chair).toHaveRole("button");
      await chair.focus();
      await page.keyboard.press("Enter");
      await expectSlot(form, "Dr. Felix Bennett", "08:45 AM", "09:15 AM");
      const start = form.getByRole("combobox", { name: "Start", exact: true });
      const end = form.getByRole("combobox", { name: "End", exact: true });
      await start.click();
      await page.getByRole("option", { name: "01:15 PM", exact: true }).click();
      await expect(end).toHaveText("01:30 PM");
      await end.click();
      await expect(page.getByRole("option", { name: "01:15 PM", exact: true })).toHaveCount(0);
      await page.getByRole("option", { name: "03:00 PM", exact: true }).click();
      await expect(end).toHaveText("03:00 PM");
      await form.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(chair).toBeFocused();
      await chair.click();
      await expectSlot(form, "Dr. Felix Bennett", "08:45 AM", "09:15 AM");
      await page.keyboard.press("Escape");
      await expect(chair).toBeFocused();
      await expect(panel.getByText("18 slots", { exact: true })).toBeVisible();
    });

    test(`Miro ${primitive} ${width} books the selected chair and removes only its used time`, async ({
      page,
    }) => {
      const { panel, slots, form } = await openTime(page);
      const slot = slots.filter({ hasText: "8:45 AM" });
      const room = form.getByRole("textbox", { name: "Room", exact: true });
      const note = form.getByRole("textbox", { name: "Note", exact: true });
      const instructions = "Prepare the room.\nConfirm the follow-up date.";
      await expect(slot).toContainText("Dr. Felix Bennett");
      await slot.click();
      await expectSlot(form, "Dr. Felix Bennett", "08:45 AM", "09:15 AM");
      await room.fill("Discarded room");
      await note.fill("Discarded note");
      await page.keyboard.press("Escape");
      await expect(slot).toBeFocused();
      const longer = slots.filter({ hasText: "10:15 AM" });
      await longer.click();
      await expectSlot(form, "Dr. Sofia Marin", "08:00 AM", "08:30 AM");
      await form.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(longer).toBeFocused();
      await slot.click();
      await expect(room).toHaveValue("");
      await expect(note).toHaveValue("");
      await form.getByRole("combobox", { name: "Patient", exact: true }).click();
      await page.getByRole("option", { name: "Katherine Chen", exact: true }).click();
      await room.fill(" Op 4 ");
      await note.fill(instructions);
      await form.getByRole("button", { name: "Save", exact: true }).click();
      await expect(form).toBeHidden();
      await expect(slot).toHaveCount(0);
      await expect(panel.getByText("17 slots", { exact: true })).toBeVisible();
      await expect(panel.locator(".miro-open-time-summary")).toContainText("27h");
      await expect(
        panel
          .locator(".miro-secondary-header")
          .getByRole("button", { name: /Book the first open slot/ }),
      ).toBeFocused();
      await panel.getByRole("button", { name: "Book the first open slot", exact: true }).click();
      await expectSlot(form, "Dr. Leila Hart", "08:00 AM", "08:30 AM");
      await expect(room).toHaveValue("");
      await expect(note).toHaveValue("");
      await expect(form.getByRole("combobox", { name: "Patient", exact: true })).toHaveText(
        "Search patients...",
      );
      await page.keyboard.press("Escape");
      await expect(form).toBeHidden();
      if (width === 390) {
        await page.keyboard.press("Escape");
        await expect(page.locator(".bt-layout-mobile")).toBeHidden();
      }
      const card = page.locator(".bt-grid-4").filter({ hasText: "Still Sellable" });
      await expect(card).toContainText("27h");
      await expect(card).toContainText("49% (17 slots)");
      if (width === 390) {
        await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
      }
      await panel.getByRole("button", { name: "Open the board on this day" }).click();
      if (width === 390) await expect(page.locator(".bt-layout-mobile")).toBeHidden();
      const saved = page
        .locator('.miro-chair-calendar [data-slot="event-calendar-event"]')
        .filter({ hasText: "Katherine Chen" });
      await expect(saved).toHaveCount(1);
      await saved.click();
      const details = page.getByRole("dialog", { name: "Katherine Chen", exact: true });
      await expect(details).toContainText("8:45 AM – 9:15 AM");
      await expect(details).toContainText("Dr. Felix Bennett");
      await expect(details.getByText("Op 4", { exact: true })).toBeVisible();
      const savedNote = details.getByText(instructions, { exact: true });
      await expect(savedNote).toBeVisible();
      expect(await savedNote.textContent()).toBe(instructions);
    });
  }
}
