import { expect, test, type Page } from "@playwright/test";
import { button, dialog, fitsPage, items, openHistory } from "./application-history-helpers";

test.use({ actionTimeout: 5000 });

async function action(page: Page, title: string, command: string) {
  await button(page, "Open actions for " + title).click();
  await page.getByRole("menuitem", { name: command, exact: true }).click();
}

async function checkScrollArea(page: Page) {
  const viewport = page.locator("[data-slot=scroll-area-viewport]");
  await expect(viewport).toBeVisible();
  const size = await viewport.evaluate((node) => ({
    overflow: node.scrollWidth - node.clientWidth,
    height: node.scrollHeight - node.clientHeight,
  }));
  expect(size.overflow).toBe(0);
  expect(size.height).toBeGreaterThan(0);
  await fitsPage(page);
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 1440] as const) {
    test(
      "Finance timeline " +
        primitive +
        " " +
        width +
        "px" +
        " opens records, reviews and reverses a risk decision",
      async ({ page }) => {
        await openHistory(page, primitive, width, 3, 5);
        const record = button(page, "ACH-4182");
        await record.press("Enter");
        await expect(dialog(page, "Payout · ACH-4182")).toContainText("38 accounts");
        await page.keyboard.press("Escape");
        await expect(record).toBeFocused();
        await button(page, "Review").click();
        await button(page, "Mark reviewed").click();
        await expect(items(page).nth(1)).toContainText("Reviewed");
        await button(page, "Clear").click();
        await button(page, "Cancel").click();
        await expect(items(page).nth(1)).toContainText("Reviewed");
        await button(page, "Clear").click();
        await button(page, "Clear flag").click();
        await expect(items(page).nth(1)).toContainText("Cleared");
        await button(page, "Reopen").click();
        await button(page, "Reopen flag").click();
        await expect(items(page).nth(1)).toContainText("Reviewed");
        const more = button(page, "2 more: Ivy Cruz, Rory Silva");
        await more.click();
        await expect(dialog(page, "Other participants")).toContainText("Rory Silva");
        await page.keyboard.press("Escape");
        await expect(more).toBeFocused();
        await fitsPage(page);
      },
    );
  }

  for (const width of [1440, 390] as const) {
    test(
      "Team timeline " +
        primitive +
        " " +
        width +
        "px" +
        " follows up, archives, restores and opens the copied link",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openHistory(page, primitive, width, 4, 5);
        const menu = button(page, "Open actions for Launch Timeline");
        await expect(
          page.getByRole("progressbar", { name: "Backend Optimization progress" }),
        ).toHaveAttribute("aria-valuenow", "68");
        await action(page, "Launch Timeline", "Add Follow-Up");
        const note = page.getByRole("textbox", { name: "Follow-up note" });
        await expect(note).toBeFocused();
        await note.fill("   ");
        await expect(button(page, "Save follow-up")).toBeDisabled();
        await note.fill("Confirm the launch date");
        await button(page, "Save follow-up").click();
        await expect(menu).toBeFocused();
        await expect(items(page).first()).toContainText("Confirm the launch date");
        await action(page, "Launch Timeline", "Archive Update");
        await expect(items(page)).toHaveCount(4);
        await expect(button(page, "Undo")).toBeFocused();
        await button(page, "Undo").press("Enter");
        await expect(items(page)).toHaveCount(5);
        await expect(menu).toBeFocused();
        await action(page, "Launch Timeline", "Open");
        await expect(dialog(page, "Launch Timeline")).toContainText("Confirm the launch date");
        await page.keyboard.press("Escape");
        await expect(menu).toBeFocused();
        await action(page, "Roadmap Review", "Copy Activity Link");
        const value = await page.getByRole("textbox", { name: "Activity link" }).inputValue();
        expect(new URL(value).searchParams.get("activity")).toBe("roadmap");
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(value);
        await page.goto(value);
        await expect(dialog(page, "Roadmap Review")).toContainText("10:00 - 11:00 AM");
        await page.keyboard.press("Escape");
        await expect(button(page, "Open actions for Roadmap Review")).toBeFocused();
        await fitsPage(page);
      },
    );
  }

  for (const width of [390, 1440] as const) {
    test(
      "Rollout dropdown " +
        primitive +
        " " +
        width +
        "px" +
        " previews a file, tracks read state and reopens from the trigger",
      async ({ page }) => {
        await openHistory(page, primitive, width, 7, 10);
        await checkScrollArea(page);
        const dropdown = dialog(page, "Account Rollout");
        await expect(dropdown).toBeVisible();
        const first = page.getByRole("button", { name: /^Handoff.pdf/ });
        await first.press("Enter");
        const preview = dialog(page, "Handoff.pdf");
        await expect(preview).toContainText("Renewal workspace");
        // The file dialog needs to own Escape before the parent popover does.
        await expect(preview.locator(":focus")).toHaveCount(1);
        await page.keyboard.press("Escape");
        await expect(preview).toBeHidden();
        await expect(first).toBeFocused();
        await expect(dropdown).toContainText("9 unread");
        const all = button(page, "Mark all as read");
        await all.click();
        await expect(all).toHaveAttribute("aria-disabled", "true");
        await expect(dropdown).toContainText("All read");
        await expect(page.locator('[data-slot="tooltip-content"]')).toHaveCount(0);
        await page.keyboard.press("Escape");
        await expect(dropdown).toBeHidden();
        await expect(button(page, "Open timeline")).toBeFocused();
        await button(page, "Open timeline").press("Enter");
        await expect(dropdown).toContainText("All read");
        const last = button(page, "Download Legacy-notes.pdf");
        const saved = page.waitForEvent("download");
        await last.click();
        expect((await saved).suggestedFilename()).toBe("Legacy-notes.pdf");
        await checkScrollArea(page);
      },
    );
  }

  for (const width of [320, 1440] as const) {
    test(
      "Team sheet " +
        primitive +
        " " +
        width +
        "px" +
        " preserves follow-ups and archive state after dismissal",
      async ({ page }) => {
        await openHistory(page, primitive, width, 8, 12);
        await checkScrollArea(page);
        await expect(dialog(page, "Team Activity")).toBeVisible();
        const message = button(page, "Capture retro blockers Note");
        await message.click();
        await page
          .getByRole("textbox", { name: "Follow-up note" })
          .fill("Confirm the backup owner");
        await button(page, "Save follow-up").click();
        await expect(message).toBeFocused();
        await action(page, "Launch Timeline", "Archive Update");
        await expect(items(page)).toHaveCount(11);
        await button(page, "Dismiss activity timeline").click();
        await expect(button(page, "Open timeline")).toBeFocused();
        await button(page, "Open timeline").press("Space");
        await expect(button(page, "Dismiss activity timeline")).toBeFocused();
        await expect(items(page)).toHaveCount(11);
        await expect(items(page).last()).toContainText("Confirm the backup owner");
        await button(page, "Undo").click();
        await expect(items(page)).toHaveCount(12);
        await expect(button(page, "Open actions for Launch Timeline")).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(button(page, "Open timeline")).toBeFocused();
        await fitsPage(page);
      },
    );
  }

  for (const width of [390, 1440] as const) {
    test(
      "Finance sheet " +
        primitive +
        " " +
        width +
        "px" +
        " validates local evidence and persists assignment and attachment",
      async ({ page }) => {
        await openHistory(page, primitive, width, 9, 12);
        await checkScrollArea(page);
        await button(page, "Upload").click();
        const picker = page.getByLabel("Case evidence");
        await picker.setInputFiles({
          name: "invalid.html",
          mimeType: "text/html",
          buffer: Buffer.from("sample"),
        });
        await expect(page.getByRole("alert")).toContainText("not an accepted file type");
        await expect(button(page, "Attach evidence")).toBeDisabled();
        await picker.setInputFiles({
          name: "empty.txt",
          mimeType: "text/plain",
          buffer: Buffer.from(""),
        });
        await expect(page.getByRole("alert")).toContainText("nonempty");
        await picker.setInputFiles({
          name: "receipt.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("Sample evidence"),
        });
        await button(page, "Attach evidence").click();
        await expect(button(page, "Upload")).toBeFocused();
        await button(page, "Assign").click();
        await expect(button(page, "Assign owner")).toBeDisabled();
        await page.getByRole("radio", { name: "Theo Rivera" }).click();
        await button(page, "Assign owner").click();
        await expect(items(page).nth(6)).toContainText("Assigned to Theo Rivera");
        await button(page, "Dismiss finance activity timeline").click();
        await expect(button(page, "Open timeline")).toBeFocused();
        await button(page, "Open timeline").click();
        await expect(items(page).nth(6)).toContainText("Assigned to Theo Rivera");
        const saved = page.waitForEvent("download");
        await button(page, "Download receipt.txt").click();
        expect((await saved).suggestedFilename()).toBe("receipt.txt");
        await button(page, "View Hold").click();
        const hold = dialog(page, "View Hold · MCH-8824");
        await expect(hold).toContainText("Monday at 09:00 UTC");
        await expect(hold.getByRole("button", { name: "Done", exact: true })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(hold).toBeHidden();
        await expect(button(page, "View Hold")).toBeFocused();
        await expect(dialog(page, "Finance Activity")).toBeVisible();
        await checkScrollArea(page);
      },
    );
  }
}
