import { expect, test, type Locator, type Page } from "@playwright/test";
import { openAssistant } from "./application-assistant-helpers";

function button(scope: Page | Locator, name: string) {
  return scope.getByRole("button", { name, exact: true });
}
function editor(scope: Locator) {
  return scope.getByRole("textbox", { name: "Message the assistant", exact: true });
}
async function checkWidth(scope: Locator) {
  await expect.poll(() => scope.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  expect(await scope.page().evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
    0,
  );
}
async function checkAssistant(page: Page, width: number) {
  const mobile = width < 768;
  const scope = page.locator(
    mobile ? '[data-sidebar="sidebar"][data-mobile="true"]' : '[data-slot="sidebar-inner"]',
  );
  await expect(scope).toBeVisible();
  await expect(button(scope, "Recent chats, Thursday reshuffle")).toHaveText("Thursday reshuffle");
  await expect(button(scope, "Recent chats, Thursday reshuffle")).toBeVisible();
  await expect(button(scope, "Widen the panel")).toHaveCount(mobile ? 0 : 1);
  await expect(button(scope, "Approve")).toBeInViewport();
  await expect(editor(scope)).toBeInViewport();
  await expect(scope.getByRole("log")).toHaveAttribute("aria-busy", "false");
  await checkWidth(scope);
  await checkWidth(scope.getByRole("region", { name: "Messages" }));
  return scope;
}

async function selectThread(scope: Locator, title: string, next: string) {
  const page = scope.page();
  const header = scope.locator('[data-slot="sidebar-header"]');
  await button(header, "Recent chats, " + title).click();
  const recent = page.getByRole("dialog", { name: "Recent chats" });
  await expect(recent).toBeVisible();
  await recent.getByRole("button", { name: new RegExp("^" + next) }).click();
  await expect(recent).toBeHidden();
  await expect(button(header, "Recent chats, " + next)).toHaveText(next);
  await expect(button(header, "Recent chats, " + next)).toBeVisible();
}

async function chooseModel(scope: Locator, label: string, option: RegExp) {
  await button(scope, label).click();
  const item = scope.page().getByRole("menuitemradio", { name: option });
  await item.click();
  await expect(item).toBeHidden();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "ai-chat-8 " +
        primitive +
        " " +
        width +
        "px transport, transcript editing, duplicate proposals and calendar",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openAssistant(page, primitive, width, 8);
        const scope = await checkAssistant(page, width);
        if (width === 1440) {
          const outer = page.locator('[data-slot="sidebar-container"]');
          const expand = button(scope, "Widen the panel");
          await expect(outer).toHaveCSS("width", "448px");
          await expand.press("Enter");
          await expect(expand).toHaveAttribute("aria-pressed", "true");
          await expect(outer).toHaveCSS("width", "640px");
          await expand.click();
          await expect(outer).toHaveCSS("width", "448px");
        }
        const progress = scope.getByRole("slider", { name: "Voice note position" });
        await expect(progress).toHaveAttribute("aria-valuetext", "0:00 of 0:18");
        await button(scope, "Play voice note").press("Enter");
        await expect(progress).not.toHaveAttribute("aria-valuenow", "0");
        await button(scope, "Pause voice note").press("Space");
        await progress.press("Home");
        await progress.press("ArrowRight");
        await expect(progress).toHaveAttribute("aria-valuenow", "1");
        await expect(progress).toHaveAttribute("aria-valuetext", "0:01 of 0:18");
        const note = scope.getByText(/^I'm meeting Sarah for lunch/);
        const original = await note.innerText();
        await button(scope, "Copy transcript").press("Enter");
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(original);
        await button(scope, "Edit transcript").press("Enter");
        await expect(editor(scope)).toBeFocused();
        await expect(editor(scope)).toHaveValue(original);
        await editor(scope).fill("How many hours");
        await editor(scope).press("Shift+Enter");
        await page.keyboard.insertText("are booked on Thursday?");
        await expect(editor(scope)).toHaveValue("How many hours\nare booked on Thursday?");
        await button(scope, "Send message").click();
        await expect(scope.getByText("Lunch clashes", { exact: true })).toBeVisible();
        await expect(scope.getByText("4h 15m", { exact: true })).toBeVisible();
        await expect(note).toHaveText(original);
        const sourceTurn = scope.locator('[data-slot="message"]').filter({ hasText: original });
        await button(sourceTurn, "Send again").press("Enter");
        await expect(button(scope, "Approve")).toHaveCount(2);
        await expect(scope.getByRole("group", { name: "Voice note", exact: true })).toHaveCount(2);
        // Approving the first request must also settle the identical re-send.
        await button(scope, "Approve").first().click();
        await expect(button(scope, "Approve")).toHaveCount(0);
        await expect(scope.getByText("Approved", { exact: true })).toHaveCount(2);
        await expect(scope.getByText(/No invitations were sent/)).toBeVisible();
        await button(scope, "Hide assistant").click();
        await expect(scope).toBeHidden();
        const launcher = button(page, "Assistant");
        await expect(launcher).toBeFocused();
        await expect(launcher).toHaveAttribute("aria-pressed", "false");
        await button(page, "Calendar").click();
        const calendar = page.getByRole("dialog", { name: "Local calendar" });
        const thursday = calendar.getByRole("region", { name: "Thursday" });
        await expect(
          thursday.getByRole("listitem").filter({ hasText: "Lunch With Sarah" }),
        ).toHaveCount(1);
        await expect(
          thursday.getByRole("listitem").filter({ hasText: "Sync With Maya" }),
        ).toContainText("1:30 PM");
        await expect(calendar.getByRole("region", { name: "Friday" })).toContainText(
          "Strategy Session",
        );
        await page.keyboard.press("Escape");
        await expect(calendar).toBeHidden();
        await launcher.press("Enter");
        await expect(scope.getByText("Approved", { exact: true })).toHaveCount(2);
        await checkWidth(scope);
      },
    );

    test(
      "ai-chat-8 " +
        primitive +
        " " +
        width +
        "px local dictation, mode, shortcuts, approval and attachments",
      async ({ page }) => {
        await page.addInitScript(() => {
          if (!navigator.mediaDevices) return;
          Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
            value: () => {
              document.documentElement.dataset.micRequested = "true";
              throw new Error("The voice preview must not request a microphone.");
            },
          });
        });
        await openAssistant(page, primitive, width, 8);
        const scope = await checkAssistant(page, width);
        await button(scope, "Keyboard shortcuts").press("Enter");
        const help = page.getByRole("dialog", { name: "Keyboard shortcuts" });
        await expect(help).toContainText("Cancel recording");
        await page.keyboard.press("Escape");
        await expect(button(scope, "Keyboard shortcuts")).toBeFocused();
        await chooseModel(scope, "Model Swift 2.4, mode Act", /^Ask/);
        await expect(button(scope, "Approve")).toBeDisabled();
        await button(scope, "Not Now").click();
        await expect(scope.getByText("I left the calendar unchanged.")).toBeVisible();
        await chooseModel(scope, "Model Swift 2.4, mode Ask", /^Studio 2\.4/);
        await chooseModel(scope, "Model Studio 2.4, mode Ask", /^Act/);
        await expect(button(scope, "Model Studio 2.4, mode Act")).toBeVisible();

        const record = button(scope, "Record a voice note");
        await record.press("Enter");
        const timer = scope.getByRole("timer", { name: "Recording time" });
        await expect(timer).toBeVisible();
        await expect(button(scope, "Stop")).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(timer).toHaveCount(0);
        await expect(editor(scope)).toBeFocused();
        await record.click();
        await button(scope, "Cancel").press("Enter");
        await expect(timer).toHaveCount(0);
        await expect(scope.getByRole("group", { name: "Voice note", exact: true })).toHaveCount(1);
        await record.click();
        await expect(timer).toHaveText(/^0:0[1-9]$/);
        await checkWidth(scope);
        await button(scope, "Stop").press("Enter");
        await expect(scope.getByText(/^Move the roadmap draft/)).toBeVisible();
        await expect(scope.getByRole("group", { name: "Voice note", exact: true })).toHaveCount(2);
        await expect(button(scope, "Ask about Roadmap Draft")).toBeVisible();
        await button(scope, "Approve").click();
        await expect(
          scope.getByText("Roadmap Draft moved to 4:30 PM in this demo calendar."),
        ).toBeVisible();
        await button(scope, "Attach a meeting").click();
        const entry = page.getByRole("menuitem", { name: /^Roadmap Draft/ });
        await expect(entry).toContainText("4:30 PM");
        await entry.click();
        await button(scope, "Remove Roadmap Draft").click();
        await expect(scope.getByRole("group", { name: "Attached meetings" })).toHaveCount(0);
        await button(scope, "Ask about Roadmap Draft").press("Enter");
        await expect(button(scope, "Remove Roadmap Draft")).toBeVisible();
        await expect(editor(scope)).toHaveValue("Tell me about Roadmap Draft.");
        await editor(scope).press("Enter");
        await expect(scope.getByText(/Roadmap Draft · 4:30 PM · 60 min/)).toBeVisible();
        await expect(scope.getByRole("log")).toHaveAttribute("aria-busy", "false");
        await expect(scope.getByText(/4h 15m booked on Thursday/)).toBeVisible();
        await expect(page.locator("html")).not.toHaveAttribute("data-mic-requested", "true");
      },
    );

    test(
      "ai-chat-8 " +
        primitive +
        " " +
        width +
        "px threads, sources, retry, local callout, slots and clear",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await openAssistant(page, primitive, width, 8);
        const scope = await checkAssistant(page, width);
        await selectThread(scope, "Thursday reshuffle", "Design review recap");
        await button(scope, "Open Design review notes").click();
        const source = page.getByRole("dialog", { name: "Design review notes" });
        await expect(source).toContainText("keyboard pass");
        await page.keyboard.press("Escape");
        await expect(source).toBeHidden();
        await button(scope, "Chat settings").click();
        const citations = page.getByRole("menuitemcheckbox", { name: /^Show sources/ });
        await expect(citations).toBeChecked();
        await citations.click();
        await expect(scope.getByRole("group", { name: "Sources" })).toHaveCount(0);
        await button(scope, "Answer again").press("Enter");
        await expect(scope.getByText(/^In brief, /)).toBeVisible();
        await expect(scope.getByRole("log")).toHaveAttribute("aria-busy", "false");
        await button(scope, "Chat settings").click();
        await page.getByRole("menuitem", { name: "Copy transcript", exact: true }).click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toContain("In brief, ");
        expect(await page.evaluate(() => navigator.clipboard.readText())).not.toContain(
          "Q3 roadmap draft",
        );
        await button(scope, "Who owns the open thread").click();
        await expect(scope.getByRole("alert")).toContainText("keyboard review");
        await button(scope, "Draft a note").click();
        await expect(editor(scope)).toHaveValue("Draft a volunteer request.");
        await selectThread(scope, "Design review recap", "Hiring loop times");
        await expect(editor(scope)).toHaveValue("");
        await expect(scope.getByText("Maya Chen", { exact: true })).toBeVisible();
        await expect(scope.getByText("Free", { exact: true })).toHaveCount(2);
        await expect(scope.getByText("Busy", { exact: true })).toBeVisible();
        await checkWidth(scope);
        await button(scope, "New chat").click();
        await button(scope, "Find interview times").press("Enter");
        await button(scope, "Friday, 11:00 AM").press("Enter");
        await expect(scope.getByText(/your preferred slot. No event was booked/)).toBeVisible();
        await expect(button(scope, "Friday, 2:00 PM")).toBeDisabled();
        await button(scope, "Chat settings").click();
        await page.getByRole("menuitem", { name: "Clear chat", exact: true }).click();
        await expect(scope.getByRole("log")).toHaveCount(0);
        await expect(button(scope, "Find interview times")).toBeVisible();
        await selectThread(scope, "Find interview times", "Thursday reshuffle");
        await expect(button(scope, "Approve")).toBeVisible();
        await checkWidth(scope);
      },
    );
  }
}
