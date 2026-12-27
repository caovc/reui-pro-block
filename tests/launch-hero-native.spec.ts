import { expect, test, type Page } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function start(page: Page, name = "Get All-access") {
  const trigger = button(page, name);
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Start your next chapter" });
  await expect(dialog).toHaveAccessibleDescription(/No email will be sent/);
  await dialog.getByLabel("Your name").fill("Morgan Example");
  await dialog.getByLabel("Work email").fill("morgan@example.test");
  await dialog.getByRole("button", { name: "Continue" }).click();
  await expect(dialog).toHaveCount(0);
  await page
    .getByRole("dialog", { name: "You’re ready to get started." })
    .getByRole("button", { name: "Keep exploring" })
    .click();
  await expect(trigger).toBeFocused();
}

async function plan(page: Page, name: string) {
  const trigger = button(page, name);
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Compare plans" });
  const studio = dialog.getByRole("radio", { name: /Studio/ });
  await studio.click();
  await expect(studio).toBeChecked();
  await dialog.getByRole("button", { name: "Select plan" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Studio selected for this preview.");
  await dialog.getByRole("button", { name: "Undo selection" }).click();
  await expect(dialog.getByRole("status")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
}

async function explore(page: Page, name: string) {
  const trigger = button(page, name);
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Bricklane registry" });
  await dialog.getByRole("tab", { name: "Switch" }).click();
  const toggle = dialog.getByRole("switch", { name: "Show previews" });
  await toggle.press("Space");
  await expect(toggle).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
}

async function consolePreview(page: Page, description: string) {
  await expect(page.getByRole("img", { name: description })).toBeVisible();
  const zoom = button(page, "Open interactive console");
  await zoom.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Interactive console" });
  await dialog
    .locator("button:visible")
    .filter({ hasText: /^Security$/ })
    .click();
  await expect(dialog.getByRole("heading", { name: "Security", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Search console" }).click();
  await expect(dialog.getByRole("status")).toContainText("Search projects");
  await dialog.getByRole("button", { name: "Dismiss console message" }).click();
  await expect(dialog.getByRole("status")).toHaveCount(0);
  await dialog.getByRole("button", { name: /^Period 1,/ }).click();
  await expect(dialog.getByRole("status")).toContainText("Period 1");
  await fits(page);
  await page.keyboard.press("Escape");
  await expect(zoom).toBeFocused();
}

async function signup(page: Page) {
  const email = page.getByRole("textbox", { name: "Work email address" });
  await email.fill("invalid");
  await button(page, "Join").click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Enter a valid example email address.")).toBeVisible();
  await email.fill("trial@example.test");
  await email.press("Enter");
  await expect(page.getByRole("status")).toContainText("You’re on the list in this demo.");
  await expect(email).toHaveCount(0);
  await button(page, "Undo").press("Enter");
  await expect(email).toBeFocused();
  await expect(email).toHaveValue("");
  await fits(page);
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440, 320]) {
    test("hero-1 usage bars and plans " + primitive + " " + width + "px", async ({ page }) => {
      await openMarketing(page, primitive, width, "hero", 1);
      const bars = page.getByRole("group", { name: "Token usage by period" }).getByRole("button");
      await expect(bars).toHaveCount(7);
      await bars.nth(2).click();
      await expect(page.getByRole("status")).toContainText("90k tokens · period 3");
      await bars.last().press("Enter");
      await expect(bars.nth(2)).toHaveAttribute("aria-pressed", "false");
      await expect(page.getByRole("status")).toContainText("62k tokens · period 7");
      await bars.last().press("Space");
      await expect(page.getByRole("status")).toContainText("Usage velocity elevated");
      await plan(page, "View Plans");
      await start(page);
      await fits(page);
    });
    test("hero-2 revenue and reviews " + primitive + " " + width + "px", async ({ page }) => {
      await openMarketing(page, primitive, width, "hero", 2);
      await expect(page.getByRole("img", { name: "4.5 out of 5 stars" })).toBeVisible();
      const reviews = button(page, "4 reviews");
      await reviews.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Sample reviews" });
      await expect(dialog.getByRole("listitem")).toHaveCount(4);
      await page.keyboard.press("Escape");
      await expect(reviews).toBeFocused();
      await start(page);
      await consolePreview(page, "Sales analytics and orders");
    });
    test(
      "hero-3 component previews and setup " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 3);
        const scene = page.getByRole("group", { name: "Component previews" });
        await expect(scene.getByRole("button")).toHaveCount(9);
        const access = button(page, "Open Access request example");
        await access.click();
        const dialog = page.getByRole("dialog", { name: "Access request" });
        await dialog.getByRole("button", { name: "Allow" }).click();
        await expect(dialog.getByText("Access allowed.")).toBeVisible();
        await dialog.getByRole("button", { name: "Connect example" }).click();
        await expect(dialog.getByText("Access request connected in this preview.")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(access).toBeFocused();
        await expect(scene.getByRole("status")).toHaveText("1 of 8 examples connected.");
        await button(page, "Open Task summary example").press("Enter");
        const period = page.getByRole("combobox", { name: "Summary period" });
        await period.click();
        await page.getByRole("option", { name: "Week" }).click();
        await expect(period).toContainText("Week");
        await page.keyboard.press("Escape");
        await expect(button(page, "Open Task summary example")).toBeFocused();
        const all = button(page, "Connect all examples");
        await all.click();
        await expect(scene.getByRole("status")).toHaveText("8 of 8 examples connected.");
        await all.press("Space");
        await expect(scene.getByRole("status")).toHaveText("0 of 8 examples connected.");
        await button(page, "Read Docs").click();
        await expect(page.getByRole("dialog")).toHaveAccessibleName("Bricklane quick start");
        await page.keyboard.press("Escape");
        await start(page, "Start Building");
        await fits(page);
      },
    );
    test("hero-4 people and block browser " + primitive + " " + width + "px", async ({ page }) => {
      await openMarketing(page, primitive, width, "hero", 4);
      await expect(
        page
          .getByRole("img", { name: "People dashboard and calendar" })
          .locator("[data-slot=calendar]"),
      ).toBeVisible();
      await explore(page, "Browse Blocks");
      await start(page);
      await consolePreview(page, "People dashboard and calendar");
    });
    test(
      "hero-5 integration tiles and local sources " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 5);
        const tiles = page.getByRole("group", { name: "Integration tiles" });
        await expect(tiles.getByRole("button")).toHaveCount(11);
        const registry = tiles.getByRole("button", { name: "Registry", exact: true });
        await registry.focus();
        await expect(page.getByRole("tooltip")).toContainText("Two sample blocks");
        await page.keyboard.press("Escape");
        await registry.click();
        await expect(registry).toHaveAttribute("aria-pressed", "true");
        const browse = button(page, "Browse integrations");
        await browse.click();
        const catalog = page.getByRole("dialog", { name: "Integrations" });
        const search = catalog.getByRole("textbox", { name: "Search integrations" });
        await search.fill("nothing-matches");
        await catalog.getByRole("button", { name: "Clear search" }).click();
        await expect(catalog.getByRole("switch")).toHaveCount(11);
        await search.fill("registry");
        const toggle = catalog.getByRole("switch", { name: "Registry" });
        await expect(toggle).toBeChecked();
        await toggle.press("Space");
        await expect(toggle).not.toBeChecked();
        await page.keyboard.press("Escape");
        await expect(browse).toBeFocused();
        await expect(registry).toHaveAttribute("aria-pressed", "false");
        await button(page, "Connect MCP").click();
        const source = page.getByRole("dialog", { name: "Connect MCP" });
        await source.getByRole("radio", { name: /Docs/ }).click();
        await source.getByRole("button", { name: "Connect demo" }).click();
        await expect(source.getByRole("status")).toHaveText("Docs connected in this preview.");
        await source.getByRole("button", { name: "Disconnect" }).click();
        await expect(source.getByRole("status")).toHaveCount(0);
        await page.keyboard.press("Escape");
        await fits(page);
      },
    );
    test(
      "hero-6 security preview and local plans " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 6);
        await plan(page, "Buy Now");
        await explore(page, "Explore");
        await consolePreview(page, "Security operations report");
      },
    );
    test(
      "hero-7 tilted crew frame and local waitlist " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 7);
        const frame = page.locator(".launch-midnight");
        const tilt = frame.locator("[data-tilt]");
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await frame.hover({ position: { x: 24, y: 32 } });
        await expect
          .poll(() => tilt.evaluate((element) => getComputedStyle(element).transform))
          .not.toBe("none");
        expect(
          await frame.evaluate((element) => parseFloat(element.style.getPropertyValue("--turn-y"))),
        ).toBeLessThan(0);
        await page.mouse.move(1, 1);
        await expect
          .poll(() => frame.evaluate((element) => element.style.getPropertyValue("--turn-y")))
          .toBe("");
        await page.emulateMedia({ reducedMotion: "reduce" });
        await frame.hover({ position: { x: 24, y: 32 } });
        await expect(tilt).toHaveCSS("transform", "none");
        await signup(page);
        await consolePreview(page, "Crew coverage and demand");
      },
    );
    test(
      "hero-8 signup and analytics preview " + primitive + " " + width + "px",
      async ({ page }) => {
        await openMarketing(page, primitive, width, "hero", 8);
        await signup(page);
        await consolePreview(page, "Sales analytics and orders");
      },
    );
  }
}
