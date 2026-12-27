import { expect, test } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { button } from "./invite-helpers";
import { completeRequest } from "./callout-helpers";
test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "cta-13 " +
        primitive +
        " " +
        width +
        "px projected services keep local choices across filters and cancel",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openMarketing(page, primitive, width, "cta", 13);
        const root = page.locator('[data-marketing="cta-13"]');

        const tiles = root.locator("[data-tool]");
        await expect(tiles).toHaveCount(11);
        // Ten imported SVG masks plus the inline GitHub mark. A bare URL
        // containing quotes or parentheses silently drops the CSS mask.
        const marks = tiles.locator(".invite-cap span[aria-hidden]");
        await expect(marks).toHaveCount(10);
        const masks = await marks.evaluateAll((nodes) =>
          nodes.map((node) => getComputedStyle(node).maskImage),
        );
        expect(masks.every((mask) => mask.startsWith("url("))).toBe(true);
        expect(new Set(masks).size).toBe(10);
        await expect(
          root.getByRole("list", { name: "Example tools" }).getByRole("listitem"),
        ).toHaveText(["Vercel", "OpenAI", "Resend", "Clerk"]);
        await expect(tiles.first()).toHaveCSS("animation-duration", "0.8s");
        await expect(tiles.last().locator(".invite-piece")).toHaveCSS("animation-duration", "6s");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await expect(tiles.first()).toHaveCSS("animation-name", "none");
        await expect(tiles.last().locator(".invite-piece")).toHaveCSS("animation-name", "none");
        // The center of the cap must sit above the middle of the vertical base.
        const offsets = await tiles.evaluateAll((items) =>
          items.map((tile) => {
            const box = tile.getBoundingClientRect();
            const cap = tile.querySelector(".invite-cap")!.getBoundingClientRect();
            return Math.hypot(
              cap.left + cap.width / 2 - box.left - box.width / 2,
              cap.top + cap.height / 2 - box.top - box.height * 0.3,
            );
          }),
        );
        expect(Math.max(...offsets)).toBeLessThan(1);
        const positions = await tiles.evaluateAll((items) =>
          items.map((el) => el.getBoundingClientRect().y),
        );
        expect(positions).toEqual([...positions].sort((a, b) => a - b));
        const writes: string[] = [];
        page.on("request", (request) => {
          if (request.method() !== "GET") writes.push(request.url());
        });
        const connect = button(root, "Connect MCP");
        const browse = button(root, "Browse Integrations");
        await connect.press("Enter");
        const setup = page.getByRole("dialog", { name: "Connect MCP" });
        const search = setup.getByRole("textbox", { name: "Find integrations" });
        await expect(setup.getByRole("checkbox")).toHaveCount(11);
        await expect(button(setup, "Save connections")).toBeDisabled();
        const github = setup.getByRole("checkbox", { name: "GitHub" });
        await github.press("Space");
        await expect(github).toBeChecked();
        await search.fill("not-found");
        await expect(setup.getByRole("status")).toHaveText("No integrations found.");
        await button(setup, "Clear search").click();
        await expect(github).toBeChecked();
        await search.fill(" cache ");
        await setup.getByRole("checkbox", { name: "Redis" }).click();
        await expect(setup.getByText("2 selected · 1 shown")).toBeVisible();
        await button(setup, "Save connections").click();
        await expect(connect).toBeFocused();
        await expect(root.getByRole("status")).toHaveText(
          "Connected in this preview · GitHub, Redis",
        );
        await expect(root.locator('[data-connected="true"]')).toHaveCount(2);
        await browse.click();
        const browser = page.getByRole("dialog", { name: "Browse Integrations" });
        await expect(browser.getByRole("checkbox", { name: "Redis" })).toBeChecked();
        await browser.getByRole("checkbox", { name: "Slack" }).click();
        await button(browser, "Cancel").click();
        await expect(browse).toBeFocused();
        await browse.press("Enter");
        await expect(browser.getByRole("checkbox", { name: "Slack" })).not.toBeChecked();
        await completeRequest(button(browser, "Get Started"), "Your next chapter starts here");
        for (const name of ["GitHub", "Redis"])
          await browser.getByRole("checkbox", { name }).click();
        await button(browser, "Disconnect all").click();
        await expect(root.getByRole("status")).toHaveText("All example tools disconnected.");
        await expect(root.locator('[data-connected="true"]')).toHaveCount(0);
        expect(writes).toEqual([]);

        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
