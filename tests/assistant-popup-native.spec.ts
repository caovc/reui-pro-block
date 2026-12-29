import { expect, test, type Page, type Locator } from "@playwright/test";
import { openAssistant } from "./application-assistant-helpers";

const button = (scope: Locator | Page, name: string) =>
  scope.getByRole("button", { name, exact: true });
const question = (dialog: Locator) => dialog.getByRole("textbox", { name: "Ask a question" });
const minimized = (page: Page) => page.getByRole("region", { name: "Bricklane Chat", exact: true });
const history = (page: Page) => page.getByRole("dialog", { name: "Chat history", exact: true });
const tab = (page: Page, name: string) => history(page).getByRole("tab", { name, exact: true });

async function checkFit(scope: Locator) {
  await expect.poll(() => scope.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  expect(await scope.page().evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
    0,
  );
}
async function checkPopup(page: Page, width: number) {
  const dialog = page.getByRole("dialog", { name: "Bricklane Chat", exact: true });
  await expect(dialog).toBeInViewport();
  await expect(dialog).not.toHaveAttribute("aria-modal", "true");
  await expect(dialog.getByRole("heading", { name: "Bricklane Chat" })).toBeVisible();
  await expect(button(dialog, "New chat")).toBeDisabled();
  await expect(button(dialog, "Expand chat")).toHaveCount(width >= 640 ? 1 : 0);
  await expect(dialog.getByRole("group", { name: "Try Asking" }).getByRole("button")).toHaveCount(
    5,
  );
  await expect(question(dialog)).toBeInViewport();
  await expect(button(dialog, "Send question")).toBeDisabled();
  await expect(dialog).toHaveCSS("width", Math.min(416, width - 32) + "px");
  await expect(dialog).toHaveCSS(
    "height",
    width === 320 ? "648px" : width === 390 ? "812px" : "640px",
  );
  await checkFit(dialog);
  return dialog;
}
async function attach(dialog: Locator, incident: boolean) {
  const page = dialog.page();
  await button(dialog, "Attach context").press("Enter");
  const menu = page.getByRole("menu", { name: "Attach context" });
  const api = menu.getByRole("menuitemcheckbox", { name: /^API Health/ });
  const issue = menu.getByRole("menuitemcheckbox", { name: /^INC-2291/ });
  await expect(menu.getByRole("menuitemcheckbox")).toHaveCount(4);
  await expect(api).toBeChecked();
  await expect(issue).not.toBeChecked();
  if (incident) {
    await issue.press("Space");
    await expect(issue).toBeChecked();
  }
  await api.press("Space");
  await expect(api).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(button(dialog, "Attach context")).toBeFocused();
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "ai-chat-13 " +
        primitive +
        " " +
        width +
        "px attached context, unread answer, regional table, votes and follow-up",
      async ({ page, context }) => {
        await context.grantPermissions(["clipboard-read", "clipboard-write"]);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openAssistant(page, primitive, width, 13);
        const dialog = await checkPopup(page, width);
        if (width === 1440) {
          const expand = button(dialog, "Expand chat");
          await expand.press("Enter");
          await expect(expand).toHaveAttribute("aria-pressed", "true");
          await expect(dialog).toHaveCSS("height", "968px");
          await expect(dialog).toHaveCSS("width", "416px");
        }
        await attach(dialog, true);
        await button(dialog, "Why did p95 double on eu-west?").press("Enter");
        await button(dialog, "Minimize chat").press("Enter");
        const bar = minimized(page);
        await expect(bar).toHaveCSS("height", "48px");
        await expect(bar.getByRole("status")).toHaveText("New Reply");
        await expect(button(bar, "Restore chat")).toBeFocused();
        await checkFit(bar);
        await button(bar, "Restore chat").press("Space");
        await expect(question(dialog)).toBeFocused();
        if (width === 1440) {
          await expect(dialog).toHaveCSS("height", "968px");
          await button(dialog, "Expand chat").press("Space");
          await expect(dialog).toHaveCSS("height", "640px");
        }
        await expect(dialog.getByRole("group", { name: "Question context" })).toHaveText(
          "INC-2291",
        );
        const latency = dialog.getByRole("table", {
          name: "p95 latency by region, 13:50 and 14:10",
        });
        await expect(latency.getByRole("row")).toHaveCount(3);
        await expect(
          latency.getByRole("row", { name: /eu-west 190 ms 405 ms Missing/ }),
        ).toBeVisible();
        await expect(
          latency.getByRole("row", { name: /us-east 186 ms 188 ms Built/ }),
        ).toBeVisible();
        await button(dialog, "Helpful").press("Enter");
        await expect(button(dialog, "Helpful")).toHaveAttribute("aria-pressed", "true");
        await button(dialog, "Not helpful").click();
        await expect(button(dialog, "Helpful")).toHaveAttribute("aria-pressed", "false");
        await expect(button(dialog, "Not helpful")).toHaveAttribute("aria-pressed", "true");
        await button(dialog, "Copy answer").click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toContain("eu-west\t190 ms\t405 ms\tMissing");
        await button(dialog, "How do we fix the slowdown?").click();
        await expect(button(dialog, "Copy code")).toBeVisible();
        await button(dialog, "Copy code").click();
        await expect
          .poll(() => page.evaluate(() => navigator.clipboard.readText()))
          .toContain("FROM replica_indexes");
        await expect(dialog.getByRole("log")).toHaveAttribute("aria-busy", "false");
        await checkFit(dialog.getByRole("region", { name: "Messages" }));
        await button(dialog, "End chat").click();
        await expect(button(page, "Ask AI")).toBeFocused();
        await button(page, "Ask AI").press("Enter");
        await expect(question(dialog)).toBeFocused();
        await expect(button(dialog, "New chat")).toBeDisabled();
      },
    );
    test(
      "ai-chat-13 " +
        primitive +
        " " +
        width +
        "px compact history, pin, delete, undo and non-modal workspace",
      async ({ page }) => {
        await openAssistant(page, primitive, width, 13);
        const dialog = await checkPopup(page, width);
        const picker = history(page);
        await button(dialog, "Chat history").press("Enter");
        await expect(picker.getByRole("tab")).toHaveCount(4);
        await expect(picker.getByRole("region", { name: "Yesterday" })).toBeVisible();
        await expect(picker.getByRole("textbox")).toHaveCount(0);
        await checkFit(picker);
        const cap = "How close are we to the monthly request cap?";
        await tab(page, "Pinned").click();
        await expect(button(picker, "Unpin " + cap)).toHaveAttribute("aria-pressed", "true");
        await button(picker, "Unpin " + cap).press("Enter");
        await expect(picker.getByText("No matching chats")).toBeVisible();
        await tab(page, "Earlier").click();
        await button(picker, "Pin " + cap).press("Enter");
        await tab(page, "Pinned").click();
        await expect(button(picker, "Unpin " + cap)).toHaveAttribute("aria-pressed", "true");
        await tab(page, "Today").click();
        await picker
          .getByRole("button", { name: /^Which endpoints fail most this week/ })
          .press("Enter");
        const report = dialog.getByRole("table", { name: "Failed requests this week" });
        await expect(report.getByRole("row", { name: /\/audit\/exports 126 3\.0%/ })).toBeVisible();
        await button(dialog, "Chat history").click();
        await button(picker, "Delete Which endpoints fail most this week?").press("Enter");
        await expect(picker.getByText("Chat deleted.")).toBeVisible();
        await expect(report).toHaveCount(0);
        await button(picker, "Undo").press("Enter");
        await expect(
          picker.getByRole("button", { name: /^Which endpoints fail most/ }),
        ).toHaveAttribute("aria-current", "true");
        await tab(page, "All").press("Escape");
        await expect(button(dialog, "Chat history")).toBeFocused();
        await expect(report).toBeVisible();
        await button(dialog, "New chat").click();
        await expect(question(dialog)).toBeFocused();
        await question(dialog).press("Escape");
        const bar = minimized(page);
        await expect(bar.getByRole("status")).toBeEmpty();
        await button(page, "Open user menu").click();
        const menu = page.getByRole("menu", { name: "Open user menu" });
        await expect(menu.getByRole("menuitemradio", { name: /Bricklane Labs/ })).toBeChecked();
        await menu.getByRole("menuitemradio", { name: /Bricklane Research/ }).click();
        await expect(page.getByRole("banner")).toContainText("Bricklane Research");
        await expect(bar).toBeVisible();
        await button(page, "Open user menu").click();
        const target = width === 320 ? "Light" : "Dark";
        await menu.locator('[data-slot="toggle-group-item"][aria-label="' + target + '"]').click();
        await expect
          .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")))
          .toBe(width !== 320);
        await page.keyboard.press("Escape");
        await expect(menu).toBeHidden();
        await button(bar, "Restore chat").press("Enter");
        await expect(question(dialog)).toBeFocused();
        await checkFit(dialog);
      },
    );
    test(
      "ai-chat-13 " +
        primitive +
        " " +
        width +
        "px draft preservation, end confirmation, source limits, stop and retry",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openAssistant(page, primitive, width, 13);
        const dialog = await checkPopup(page, width);
        const input = question(dialog);
        await input.fill("Check");
        await input.press("Shift+Enter");
        await input.pressSequentially("releases");
        await input.press("Escape");
        const bar = minimized(page);
        await expect(button(bar, "Restore chat")).toBeFocused();
        await button(bar, "Restore chat").press("Enter");
        await expect(input).toHaveValue("Check\nreleases");
        await button(dialog, "End chat").press("Enter");
        const confirm = page.getByRole("alertdialog", { name: "End this chat?" });
        await expect(button(confirm, "Cancel")).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(button(dialog, "End chat")).toBeFocused();
        await expect(input).toHaveValue("Check\nreleases");
        await button(dialog, "End chat").click();
        await button(confirm, "End chat").click();
        await expect(button(page, "Ask AI")).toBeFocused();
        await button(page, "Ask AI").click();
        await expect(input).toHaveValue("");
        await attach(dialog, false);
        await input.fill("What changed in release 3.4?");
        await input.press("Enter");
        await expect(dialog.getByRole("alert")).toContainText("Attach API Health");
        await expect(dialog.getByRole("group", { name: "Question context" })).toHaveCount(0);
        await button(dialog, "New chat").press("Enter");
        await button(dialog, "What changed in release 3.4?").press("Enter");
        await button(dialog, "Stop reply").press("Enter");
        await expect(dialog.getByText("Reply stopped")).toBeVisible();
        await button(dialog, "Try again").press("Space");
        await expect(dialog.getByText("Use delivery IDs to spot webhook retries.")).toBeVisible();
        await expect(dialog.getByRole("group", { name: "Question context" })).toHaveText(
          "API Health",
        );
        await expect(dialog.getByText("Reply stopped")).toHaveCount(0);
        await checkFit(dialog);
      },
    );
  }
}
