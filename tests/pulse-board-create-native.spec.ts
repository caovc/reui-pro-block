import { expect, test, type Locator, type Page } from "@playwright/test";

async function submitTicket(page: Page, editor: Locator, subject: string) {
  await expect(editor).toBeVisible();
  await editor.getByRole("textbox", { name: "What happened", exact: true }).fill(subject);
  await editor.getByRole("textbox", { name: "Reported by", exact: true }).fill("QA Reporter");
  await editor.getByRole("textbox", { name: "Account", exact: true }).fill("Bricklane Studio");
  await expect(editor.getByRole("combobox", { name: "Priority", exact: true })).toHaveText(
    "Normal",
  );
  await editor.getByRole("combobox", { name: "Queue", exact: true }).click();
  await page.getByRole("option", { name: "Billing", exact: true }).click();
  await editor.getByRole("combobox", { name: "Assign to", exact: true }).click();
  await page.getByRole("option", { name: "Priya Patel", exact: true }).click();
  await editor.getByRole("button", { name: "Create ticket", exact: true }).click();
  await expect(editor).toBeHidden();
}

for (const primitive of ["radix", "base"] as const) {
  for (const [width, stage, sla] of [
    [1440, "Needs Reply", "On Time"],
    [390, "SLA Risk", "At Risk"],
  ] as const) {
    test(`Pulse ${primitive} ${width} creates tickets in the initiating Board lane`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const root = primitive === "base" ? "./base/" : "./";
      const preset = encodeURIComponent(
        JSON.stringify({ primitive, style: "nova", mode: "light" }),
      );
      await page.goto(`${root}#/template-preview/pulse?preset=${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      if (width === 390) {
        const trigger = page.getByRole("button", { name: "Toggle Sidebar", exact: true });
        await trigger.click();
        const drawer = page.getByRole("dialog", { name: "Sidebar", exact: true });
        await drawer.getByRole("button", { name: "Tickets", exact: true }).click();
        await page.keyboard.press("Escape");
        await expect(drawer).toBeHidden();
        await expect(trigger).toBeFocused();
      } else {
        await page.getByRole("button", { name: "Tickets", exact: true }).click();
      }

      const board = page.locator(".ct-pulse-board");
      const columns = board.locator('[data-slot="kanban-column"]');
      const lane = board.locator(`[data-slot="kanban-column"][data-value="${stage}"]`);
      const addToLane = lane.getByRole("button", { name: /^Add ticket/ });
      const editor = page.getByRole("dialog", { name: "New ticket", exact: true });
      const subject = `Local ticket created in ${stage}`;

      await addToLane.press("Enter");
      await submitTicket(page, editor, subject);
      const card = page.locator(".ct-ticket-card").filter({ hasText: subject });
      await expect(card).toHaveCount(1);
      await expect(columns.filter({ has: card })).toHaveAttribute("data-value", stage);
      await expect(addToLane).toHaveAccessibleName(`Add ticket to ${stage}`);
      await expect(addToLane).toBeFocused();

      await page.getByRole("button", { name: "List view", exact: true }).click();
      const row = page.getByRole("row").filter({ hasText: "TCK-5039" });
      await expect(row.getByRole("cell", { name: new RegExp(`^${stage}`) })).toBeVisible();
      await row.getByRole("button", { name: "Open TCK-5039", exact: true }).click();
      const detail = page.getByRole("dialog", { name: subject, exact: true });
      await expect(detail.getByText(sla, { exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(detail).toBeHidden();

      await page.getByRole("button", { name: "Board view", exact: true }).click();
      const startNew = page.getByRole("button", { name: "New ticket", exact: true });
      const newSubject = "Local ticket created from the global action";
      await startNew.click();
      await submitTicket(page, editor, newSubject);
      const newCard = page.locator(".ct-ticket-card").filter({ hasText: newSubject });
      await expect(newCard).toHaveCount(1);
      await expect(columns.filter({ has: newCard })).toHaveAttribute("data-value", "New");
      await expect(startNew).toBeFocused();
    });
  }
}
