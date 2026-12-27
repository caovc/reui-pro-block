import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { quickStart, readRatings } from "./spotlight-helpers";

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320] as const) {
    test(
      "hero-10 " +
        primitive +
        " " +
        width +
        "px script editor keeps copy exact, supports reset and previews literals locally",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 10);
        const root = page.locator('[data-marketing="hero-10"]');
        await expect(
          root.getByRole("heading", { name: "Give AI agents the context to build shadcn/ui." }),
        ).toBeVisible();
        const editor = root.getByRole("textbox", { name: "Editable example script" });
        const run = root.getByRole("button", { name: "Run", exact: true });
        const picker = root.getByRole("button", { name: "AI model" });
        const copy = root.getByRole("button", { name: "Copy code" });
        await expect(editor).toHaveValue("console.log('Hello, world!');");
        await expect(root.locator('[data-slot="avatar-group"] img')).toHaveCount(7);
        await run.click();
        await expect(root.getByRole("alert")).toHaveText("Choose an AI model for the preview.");
        await expect(picker).toBeFocused();
        await picker.press("Enter");
        const options = page.getByRole("menuitemradio");
        await expect(options).toHaveText([
          "Claude Sonnet 4.5",
          "Claude Opus 4.1",
          "GPT-5",
          "Gemini 2.5 Pro",
          "Llama 4",
        ]);
        await page.getByRole("menuitemradio", { name: "GPT-5" }).click();
        await expect(picker).toHaveText("GPT-5");
        await editor.fill(" ");
        await run.click();
        await expect(root.getByRole("alert")).toHaveText("Enter some code first.");
        await expect(editor).toBeFocused();
        await editor.fill("");
        await expect(copy).toBeDisabled();
        const example = "// [!code focus]\nconsole.log('Build');\nconsole.log('Ship');";
        await editor.fill(example);
        if (width === 320) {
          await page.evaluate(() =>
            Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
          );
          await copy.click();
          await expect(root.getByRole("status")).toContainText("Ctrl+C");
          await expect(editor).toBeFocused();
          expect(
            await editor.evaluate((element) => {
              const field = element as HTMLTextAreaElement;
              return field.value.slice(field.selectionStart, field.selectionEnd);
            }),
          ).toBe(example);
        } else {
          await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
          await copy.click();
          await expect(root.getByRole("status")).toHaveText("Code copied.");
          expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(example);
        }
        await editor.press("Control+Enter");
        await expect(root.getByRole("status")).toContainText("GPT-5 · 3 lines");
        await expect(root.locator("pre")).toHaveText("Build\nShip");
        await editor.fill("document.title = 'This should not run'");
        const before = await page.title();
        await run.click();
        await expect(root.getByRole("status")).toContainText("No script ran");
        expect(await page.title()).toBe(before);
        await root.getByRole("button", { name: "Reset code" }).click();
        await expect(editor).toHaveValue("console.log('Hello, world!');");
        await expect(picker).toHaveText("GPT-5");
        await expect(editor).toBeFocused();
        await quickStart(root, "Agent Skills Ready");
        await readRatings(root);
      },
    );
  }
}
