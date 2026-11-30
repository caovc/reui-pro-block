import { expect, test } from "@playwright/test";
import type { Editor } from "@tiptap/core";

const endDocument = process.platform === "darwin" ? "Meta+ArrowDown" : "Control+End";
const startLine = process.platform === "darwin" ? "Meta+ArrowLeft" : "Home";
const selectLine = process.platform === "darwin" ? "Meta+Shift+ArrowRight" : "Shift+End";
const navigationKeys = new Set(["Home", "End", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]);

for (const primitive of ["radix", "base"] as const) {
  test(`${primitive} native caret navigation commits its visible range before editing and formatting`, async ({
    page,
    baseURL,
  }, info) => {
    if (!baseURL) throw new Error("A production editor preview is required");
    const root = new URL("./", baseURL);
    if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
    const entry = new URL(primitive === "base" ? "base/" : "./", root);
    entry.hash = "/preview/application/rich-text-editor/rich-text-editor-2";
    await page.goto(entry.toString());
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
    const editor = page.getByRole("textbox", { name: "Rich text document", exact: true });
    await expect(editor).toHaveClass(/tiptap/);
    const observation = await editor.evaluateHandle(
      (element, keys) => {
        const root = element as HTMLElement & { editor: Editor };
        const samples: {
          key: string;
          trusted: boolean;
          dom: { anchor: number; head: number };
          state: { anchor: number; head: number; type: string };
        }[] = [];
        const listener = (event: KeyboardEvent) => {
          if (
            !keys.includes(event.key) ||
            !(event.target instanceof Node) ||
            !root.contains(event.target)
          )
            return;
          const current = root.ownerDocument.getSelection();
          if (
            !current?.anchorNode ||
            !current.focusNode ||
            !root.contains(current.anchorNode) ||
            !root.contains(current.focusNode)
          )
            return;
          const view = root.editor.view;
          samples.push({
            key: event.key,
            trusted: event.isTrusted,
            dom: {
              anchor: view.posAtDOM(current.anchorNode, current.anchorOffset),
              head: view.posAtDOM(current.focusNode, current.focusOffset),
            },
            state: {
              anchor: view.state.selection.anchor,
              head: view.state.selection.head,
              type: view.state.selection.toJSON().type,
            },
          });
        };
        root.ownerDocument.addEventListener("keyup", listener);
        return {
          stop() {
            root.ownerDocument.removeEventListener("keyup", listener);
            return samples;
          },
        };
      },
      [...navigationKeys],
    );
    let samples: unknown;
    try {
      // Keep the same native input, history and formatting order as the CI regression.
      // The observer reads the public editor state inside keyup, before another
      // selectionchange task can hide a stale state range; it never changes it.
      await editor.click();
      await editor.press(endDocument);
      await editor.press("Enter");
      await page.keyboard.type("A verified editor paragraph");
      await expect(editor).toContainText("A verified editor paragraph");
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await expect(editor).not.toContainText("A verified editor paragraph");
      await page.getByRole("button", { name: "Redo", exact: true }).click();
      await expect(editor).toContainText("A verified editor paragraph");
      await editor.click();
      await editor.press(endDocument);
      await editor.press(startLine);
      await editor.press(selectLine);
      await page.getByRole("button", { name: "Bold selection", exact: true }).click();
      await expect(editor.locator("strong").last()).toHaveText("A verified editor paragraph");
      await expect(page.getByText("All changes saved", { exact: true })).toBeVisible();
      const captured = await observation.evaluate((observer) => observer.stop());
      samples = captured;
      expect(captured).toHaveLength(4);
      for (const sample of captured) {
        expect(sample.trusted).toBe(true);
        expect(sample.state.type).toBe("text");
        expect(sample.state.anchor).toBe(sample.dom.anchor);
        expect(sample.state.head).toBe(sample.dom.head);
      }
      await page.reload();
      await expect(editor.locator("strong").last()).toHaveText("A verified editor paragraph");
    } finally {
      if (samples === undefined)
        samples = await observation.evaluate((observer) => observer.stop());
      await info.attach("native-navigation-ranges.json", {
        body: Buffer.from(JSON.stringify(samples, null, 2)),
        contentType: "application/json",
      });
      await observation.dispose();
    }
  });
}
