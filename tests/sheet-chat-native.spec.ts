import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

async function checkLayout(sheet: Locator) {
  const viewport = sheet.locator('[data-slot="message-scroller-viewport"]');
  const composer = sheet.getByRole("form", { name: "Message composer" });
  await expect(composer).toBeInViewport({ ratio: 1 });
  await expect(viewport).toBeVisible();
  const history = await viewport.boundingBox();
  const footer = await composer.boundingBox();
  expect(history!.y + history!.height).toBeLessThanOrEqual(footer!.y + 1);
  expect(await sheet.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(await viewport.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

async function openChat(page: Page, primitive: "base" | "radix", width: number, item: 4 | 10) {
  const style = width === 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  const mount = primitive === "base" ? "./base/" : "./";
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(`${mount}#/preview/application/sheet/sheet-${item}?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const title = item === 4 ? "AI Model Chat" : "Copilot Chat";
  const sheet = page.getByRole("dialog", { name: title, exact: true });
  await expect(sheet.getByRole("heading", { name: title, exact: true })).toBeVisible();
  const button = (name: string) => sheet.getByRole("button", { name, exact: true });
  const prompt = sheet.getByRole("textbox", {
    name: item === 4 ? "Prompt" : "Ask Bricklane prompt",
    exact: true,
  });
  const history = sheet.locator('[data-slot="message-scroller-content"]');
  const answers = history.locator('[data-slot="message"][data-align="start"]');
  const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
  await checkLayout(sheet);
  return { sheet, button, prompt, history, answers, menu };
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Model chat ${primitive} ${width}px preserves context, notes and retry actions`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const { sheet, button, prompt, history, answers, menu } = await openChat(
        page,
        primitive,
        width,
        4,
      );
      await expect(answers).toHaveCount(1);
      await button("Copy answer").click();
      await expect
        .poll(() => page.evaluate(() => navigator.clipboard.readText()))
        .toContain("Three reviews are open");
      await button("Good response").click();
      await expect(button("Good response")).toHaveAttribute("aria-pressed", "true");
      await button("Needs improvement").click();
      await expect(button("Good response")).toHaveAttribute("aria-pressed", "false");
      await button("Create note").click();
      const notes = page.getByRole("dialog", { name: "Assistant notes" });
      await expect(notes).toContainText("Three reviews are open");
      await notes.getByRole("button", { name: "Remove note 1" }).click();
      await expect(notes).toContainText("No saved notes.");
      await notes.getByRole("button", { name: "Close", exact: true }).click();
      await button("Start new assistant thread").click();
      await expect(answers).toHaveCount(0);
      await sheet.getByRole("combobox", { name: "Select assistant model" }).click();
      await page.getByRole("option", { name: "Claude Sonnet" }).click();
      await button("Refresh assistant context").click();
      await expect(sheet).toContainText("workspace snapshot 2");
      await button("Add workspace context").click();
      await menu("workspace-roadmap.md").click();
      const chooser = page.waitForEvent("filechooser");
      await button("Add image").click();
      await (await chooser).setFiles("public/favicon.svg");
      await expect(button("Remove favicon.svg")).toBeVisible();
      await button("Remove favicon.svg").click();
      await button("Use web context").click();
      await expect(button("Use web context")).toHaveAttribute("aria-pressed", "true");
      await expect(button("Send prompt")).toBeDisabled();
      await prompt.fill("Show overdue reviews");
      await prompt.press("Shift+Enter");
      await expect(prompt).toHaveValue("Show overdue reviews\n");
      await prompt.press("Enter");
      await button("Stop response").click();
      await expect(history).toContainText("Reply stopped");
      await button("Try again").click();
      await expect(history).toHaveAttribute("aria-busy", "false");
      await expect(answers).toHaveCount(1);
      await expect(answers).toContainText("One review is overdue");
      await expect(answers).toContainText("Local Claude Sonnet preview");
      await expect(answers).toContainText("Sample web context");
      await expect(answers).toContainText("workspace-roadmap.md");
      await expect(answers).not.toContainText("favicon.svg");
      await expect(answers).toContainText("second pass");
      await button("Open assistant actions").click();
      await menu("Side panel reviews").click();
      await expect(answers).toContainText("Three reviews are open");
      await checkLayout(sheet);
    });

    test(`Copilot chat ${primitive} ${width}px supports suggestions, summary and a pinned composer`, async ({
      page,
    }) => {
      const { sheet, button, prompt, history, answers, menu } = await openChat(
        page,
        primitive,
        width,
        10,
      );
      await expect(answers).toHaveCount(2);
      await expect(sheet.getByRole("combobox")).toHaveCount(0);
      await button("Show overdue review tasks").click();
      await expect(answers).toHaveCount(3);
      await expect(answers.last()).toContainText("Two reviews are overdue");
      await expect(history).toHaveAttribute("aria-busy", "false");
      await button("Refresh Ask Bricklane context").click();
      await expect(sheet).toContainText("workspace snapshot 2");
      await button("Use docs context").click();
      await button("Use voice input").click();
      await menu("Show my overdue items").click();
      await expect(prompt).toHaveValue("Show my overdue items");
      await button("Send Ask Bricklane prompt").click();
      await expect(answers.last()).toContainText("One review is overdue");
      await expect(answers.last()).toContainText("Local docs");
      await expect(history).toHaveAttribute("aria-busy", "false");
      await button("Open Ask Bricklane actions").click();
      await menu("Summarize thread").click();
      await expect(answers.last()).toContainText("The latest questions covered");
      await expect(answers.last()).toContainText("Show my overdue items");
      await expect(history).toHaveAttribute("aria-busy", "false");
      await checkLayout(sheet);
      await button("Start new Ask Bricklane chat").click();
      await expect(answers).toHaveCount(0);
      await button("Open Ask Bricklane actions").click();
      await expect(menu("Summarize thread")).toBeDisabled();
      await menu("Draft QA checklist").click();
      await expect(answers).toHaveCount(1);
      await expect(answers).toContainText("Close the panel and check focus");
      await expect(history).toHaveAttribute("aria-busy", "false");
      await checkLayout(sheet);
      await button("Close").click();
      await expect(sheet).toBeHidden();
      await expect(page.getByRole("button", { name: "Open Copilot Chat" })).toBeVisible();
    });
  }
}
