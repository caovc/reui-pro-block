import { expect, test, type Page } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

const library = [
  ["Set Up Bricklane", "Registry overview and popular blocks", "Overview", "Popular blocks"],
  ["Pick Your UI", "Component category grid", "Components", "Data grids"],
  ["Add with CLI", "Example CLI installation list", "Application", "shadcn add table"],
  ["Fit and Ship", "Sample integration connections", "Settings", "Connected"],
];

const workspaces = [
  ["Design with ready-made blocks", "Analytics and order queue", "Overview", "Order queue"],
  [
    "Build with MCP workflows",
    "Crew coverage, action queue and shift demand",
    "Planning",
    "Coverage review",
  ],
  ["Ship with agent skills", "People dashboard and team calendar", "People", "Team sync"],
];

async function activeTab(page: Page, [title, name, current, detail]: string[]) {
  const tab = page.getByRole("tab", { name: title, exact: true });
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const panel = page.getByRole("tabpanel");
  await expect(panel).toHaveCount(1);
  const figure = panel.getByRole("img", { name, exact: true });
  await expect(figure).toBeVisible();
  await expect(figure).toContainText(detail);
  await expect(figure.locator("[data-current=true]")).toHaveText(current);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

async function demo(page: Page, steps: string[][], dwell: number, horizontal: boolean) {
  const root = page.locator(".explainer-player");
  const list = page.getByRole("tablist", { name: "Product tour" });
  const tabs = list.getByRole("tab");
  await expect(tabs).toHaveCount(steps.length);
  await expect(root).toHaveAttribute("data-orientation", horizontal ? "horizontal" : "vertical");
  await expect(root).toHaveAttribute("data-motion", "reduce");
  await expect(root).toHaveAttribute("data-playing", "false");
  await page.clock.install();
  await page.clock.fastForward(dwell * 2);
  await activeTab(page, steps[0]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(root).toHaveAttribute("data-playing", "true");
  await page.clock.fastForward(dwell + 1);
  await activeTab(page, steps[1]);

  await page.getByRole("tabpanel").hover();
  await expect(root).toHaveAttribute("data-playing", "false");
  await page.clock.fastForward(dwell * 2);
  await activeTab(page, steps[1]);
  await page.mouse.move(1, 1);
  await expect(root).toHaveAttribute("data-playing", "true");
  await page.clock.fastForward(dwell + 1);
  await activeTab(page, steps[2]);

  await tabs.first().focus();
  await expect(root).toHaveAttribute("data-playing", "false");
  await tabs.first().press("Enter");
  await activeTab(page, steps[0]);
  for (let index = 1; index < steps.length; index++) {
    await page.keyboard.press(horizontal ? "ArrowRight" : "ArrowDown");
    await expect(tabs.nth(index)).toBeFocused();
    await activeTab(page, steps[index]);
  }
  await page.clock.fastForward(dwell * 2);
  await activeTab(page, steps[steps.length - 1]);

  const pause = page.getByRole("button", { name: "Pause tour" });
  await pause.click();
  await expect(root).toHaveAttribute("data-playing", "false");
  await tabs.first().click();
  await activeTab(page, steps[0]);
  const explore = page.getByRole("button", { name: "Try interactive console" });
  await explore.click();
  const consoleDialog = page.getByRole("dialog", { name: "Interactive console" });
  await consoleDialog.getByRole("button", { name: "Console notifications" }).click();
  await expect(consoleDialog.getByRole("status")).toContainText("You’re all caught up");
  await consoleDialog.getByRole("button", { name: "Dismiss console message" }).click();
  await expect(consoleDialog.getByRole("status")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(explore).toBeFocused();
  await page.clock.fastForward(dwell * 2);
  await activeTab(page, steps[0]);
  await page.getByRole("button", { name: "Resume tour" }).click();
  await expect(root).toHaveAttribute("data-playing", "true");

  const start = page.getByRole("button", { name: "Start building" });
  await start.click();
  await expect(page.getByRole("dialog")).toHaveAccessibleName("Start your next chapter");
  await expect(root).toHaveAttribute("data-playing", "false");
  await page.clock.fastForward(dwell * 2);
  await page.keyboard.press("Escape");
  await expect(start).toBeFocused();
  await activeTab(page, steps[0]);
  await expect(root).toHaveAttribute("data-playing", "true");
  await page.clock.fastForward(dwell + 1);
  await activeTab(page, steps[1]);
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test(
      "how-it-works-4 library console and six second tour " + primitive + " " + width + "px",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openMarketing(page, primitive, width, "how-it-works", 4);
        await demo(page, library, 6000, width === 1440);
      },
    );
    test(
      "how-it-works-5 project console and five second tour " + primitive + " " + width + "px",
      async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        await openMarketing(page, primitive, width, "how-it-works", 5);
        await demo(page, workspaces, 5000, false);
      },
    );
  }
}
