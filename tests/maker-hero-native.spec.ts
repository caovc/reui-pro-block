import { expect, test, type Locator } from "@playwright/test";
import { openMarketing } from "./application-marketing-helpers";
import { completeRequest } from "./callout-helpers";
import { closeAndRestore, openDemo, useRegistry as checkRegistry } from "./spotlight-helpers";

function button(root: Locator, name: string) {
  return root.getByRole("button", { name, exact: true });
}

async function trySelection(trigger: Locator, connect: boolean) {
  await trigger.press("Enter");
  const title = connect ? "Connect MCP" : "Compare plans";
  const dialog = trigger.page().getByRole("dialog", { name: title, exact: true });
  const option = dialog.getByRole("radio", { name: connect ? /Docs/ : /Studio/ });
  await option.click();
  await expect(option).toBeChecked();
  const apply = button(dialog, connect ? "Connect demo" : "Select plan");
  await apply.click();
  await expect(dialog.getByRole("status")).toHaveText(
    connect ? "Docs connected in this preview." : "Studio selected for this preview.",
  );
  await expect(apply).toBeDisabled();
  await button(dialog, connect ? "Disconnect" : "Undo selection").click();
  await expect(dialog.getByRole("status")).toHaveCount(0);
  await expect(apply).toBeEnabled();
  await closeAndRestore(trigger, title);
}

async function community(root: Locator) {
  await expect(root.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    /First-class shadcn for AI agents/,
  );
  await checkRegistry(root, "Preview in Figma");
  await completeRequest(button(root, "Start with Cursor"));
  const down = button(root, "Scroll Down");
  const preview = root.getByRole("region", { name: "Registry preview" });
  await expect(down).toHaveAttribute("aria-expanded", "false");
  await down.press("Space");
  await expect(preview).toBeFocused();
  await expect(down).toHaveAttribute("aria-expanded", "true");
  await expect(preview.getByRole("img", { name: "Registry overview" })).toBeVisible();
  await openDemo(preview);
  await button(preview, "Back to top").press("Enter");
  await expect(preview).toHaveCount(0);
  await expect(down).toBeFocused();
  await expect(down).toHaveAttribute("aria-expanded", "false");
}

async function staffing(root: Locator, width: number) {
  const title = root.getByRole("heading", { level: 1 });
  await expect(title).toHaveAccessibleName("Design-ready shadcn MCP native");
  const heading = await title.boundingBox();
  const action = await button(root, "Buy Now").boundingBox();
  if (!heading || !action) throw new Error("Missing staffing hero text or actions");
  if (width >= 1024) expect(action.x).toBeGreaterThan(heading.x + heading.width);
  else expect(action.y).toBeGreaterThan(heading.y + heading.height);
  await expect(root.getByRole("img", { name: "Crew coverage and demand" })).toBeVisible();
  await trySelection(button(root, "Buy Now"), false);
  await checkRegistry(root, "Explore");
  await openDemo(root, true);
}

async function features(root: Locator) {
  const group = root.getByRole("group", { name: "Product features" });
  const selected = group.locator('[data-highlighted="true"]');
  await expect(group.getByRole("button")).toHaveCount(3);
  await expect(selected).toHaveCount(1);
  await button(root, "Pause feature rotation").click();
  await expect(button(root, "Play feature rotation")).toBeVisible();
  const design = button(group, "Design with ready-made blocks");
  await design.focus();
  await expect(selected).toContainText("Design with ready-made blocks");
  await root.page().keyboard.press("Tab");
  const build = button(group, "Build directly with MCP");
  await expect(build).toBeFocused();
  await expect(selected).toContainText("Build directly with MCP");
  await trySelection(build, true);
  await checkRegistry(group, "Ship from one registry");
  await expect(button(group, "Ship from one registry")).toBeFocused();
  await expect(selected).toContainText("Ship from one registry");
  await build.hover();
  await expect(selected).toContainText("Build directly with MCP");
  await design.hover();
  await expect(selected).toContainText("Design with ready-made blocks");
  await button(root, "Play feature rotation").click();
  await expect(button(root, "Pause feature rotation")).toBeVisible();
  await root.page().emulateMedia({ reducedMotion: "reduce" });
  await expect(button(root, "Pause feature rotation")).toHaveCount(0);
  await design.press("Enter");
  await expect(root.page().getByRole("dialog", { name: "Interactive console" })).toBeVisible();
  await closeAndRestore(design, "Interactive console");
}

async function shipping(root: Locator) {
  const page = root.page();
  const rail = root.getByRole("region", { name: "Application examples" });
  await expect(rail.getByRole("group")).toHaveCount(5);
  await expect(root.getByRole("listitem").filter({ hasText: "MCP access" })).toHaveCount(1);
  await expect(rail).toHaveAttribute("data-rotating", "true");
  await button(rail, "Pause application carousel").click();
  await expect(rail).toHaveAttribute("data-rotating", "false");
  await expect(button(rail, "Play application carousel")).toBeVisible();
  const from = Number(await rail.getAttribute("data-slide"));
  expect(from).toBeGreaterThanOrEqual(1);
  await rail.press("ArrowRight");
  const to = (from % 5) + 1;
  await expect(rail).toHaveAttribute("data-slide", String(to));
  const zoom = rail
    .getByRole("group", { name: new RegExp(", " + to + " of 5$") })
    .getByRole("button", { name: /^Open .* demo$/ });
  await expect(zoom).toHaveAttribute("tabindex", "0");
  await zoom.press("Enter");
  const modal = page.getByRole("dialog", { name: "Interactive console" });
  await expect(modal.getByRole("button", { name: "Search console" })).toBeVisible();
  await closeAndRestore(zoom, "Interactive console");
  await rail.press("ArrowLeft");
  await expect(rail).toHaveAttribute("data-slide", String(from));
  await button(rail, "Play application carousel").click();
  await button(root, "Connect MCP").focus();
  await page.mouse.move(0, 0);
  await expect(rail).toHaveAttribute("data-rotating", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(rail).toHaveAttribute("data-rotating", "false");
  await expect(button(rail, "Pause application carousel")).toHaveCount(0);
  await checkRegistry(root, "Browse Registry");
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    for (const [id, verify] of [
      [13, community],
      [14, staffing],
      [15, features],
      [16, shipping],
    ] as const) {
      test("Maker hero " + id + " " + primitive + " " + width + "px", async ({ page }) => {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await openMarketing(page, primitive, width, "hero", id);
        const root = page.locator('[data-marketing="hero-' + id + '"]');
        await verify(root, width);
        await expect(root.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      });
    }
  }
}
