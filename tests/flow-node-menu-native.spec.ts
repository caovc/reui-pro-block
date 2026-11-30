import { expect as baseExpect, test } from "@playwright/test";
import { flowPreviewUrl } from "./flow-native-entry";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ actionTimeout: 5000, trace: "on", colorScheme: "light" });

for (const primitive of ["radix", "base"] as const) {
  for (const width of [1440, 390]) {
    test(`${primitive} Flow node menu keeps pointer and keyboard actions separate from its parent at ${width}`, async ({
      page,
      baseURL,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: 900 });
      await page.goto(flowPreviewUrl(baseURL, primitive, "flow-2"));
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await page.evaluate(() => document.fonts.ready);
      const node = page.locator('[data-flow-node="query"]');
      const trigger = node.getByRole("button", {
        name: "Actions for Neon",
        exact: true,
        // Radix correctly hides background accessibility while its modal menu is open.
        includeHidden: true,
      });
      await expect(trigger).toBeVisible();
      const menu = page.getByRole("menu");
      const title = page.getByRole("textbox", { name: "Title", exact: true });
      const nodes = page.locator(".react-flow__node");
      const edges = page.locator(".react-flow__edge");
      const originalNodes = await nodes.count();
      const originalEdges = await edges.count();

      // Use real pointer and keyboard dispatch through the free menu trigger.
      // A child Enter must not also activate the enclosing graph node.
      for (const action of ["pointer", "Enter", "ArrowDown"] as const) {
        if (action === "pointer") await trigger.click();
        else await trigger.press(action);
        await expect(menu).toBeVisible();
        await expect(trigger).toHaveAttribute("aria-expanded", "true");
        await expect(trigger).toHaveAttribute("aria-controls", (await menu.getAttribute("id"))!);
        await expect(menu.getByRole("menuitem", { name: "Delete", exact: true })).toBeVisible();
        await expect(title).toHaveCount(0);
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(nodes).toHaveCount(originalNodes);
        await expect(edges).toHaveCount(originalEdges);
        await page.screenshot({ path: info.outputPath(`flow-menu-${action}.png`) });
        await page.keyboard.press("Escape");
        await expect(menu).toHaveCount(0);
        await expect(trigger).toBeFocused();
      }

      // Finish the native popup's exit before tabbing to its preceding parent node.
      await expect(page.locator('[data-slot="dropdown-menu-content"]')).toHaveCount(0);
      await trigger.press("Shift+Tab");
      await expect(node).toBeFocused();
      // The parent retains keyboard activation when the user actually focuses it.
      await page.keyboard.press("Enter");
      await expect(title).toHaveValue("Neon");
      await expect(menu).toHaveCount(0);
      await page.screenshot({ path: info.outputPath("flow-parent-enter.png") });
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(title).toHaveCount(0);
      await expect(nodes).toHaveCount(originalNodes);
      await expect(edges).toHaveCount(originalEdges);
      expect(errors).toEqual([]);
    });
  }
}
