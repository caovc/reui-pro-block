import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });

function button(scope: Locator, name: string) {
  return scope.getByRole("button", { name, exact: true });
}
async function fits(sheet: Locator) {
  // The feed lays out text while the selected style and its fonts load.
  // Check the actual scroll extents once the panel has reached its final size.
  await sheet.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect
    .poll(() =>
      sheet.evaluate((node) => ({
        fonts: document.fonts.status,
        moving: node
          .getAnimations()
          .some((animation) => animation.pending || animation.playState === "running"),
        opacity: getComputedStyle(node).opacity,
      })),
    )
    .toEqual({ fonts: "loaded", moving: false, opacity: "1" });
  const width = (node: HTMLElement | SVGElement) => node.scrollWidth - node.clientWidth;
  expect(await sheet.evaluate(width)).toBe(0);
  expect(await sheet.locator('[data-slot="scroll-area-viewport"]').first().evaluate(width)).toBe(0);
  expect(await sheet.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
}
async function open(
  page: Page,
  primitive: "base" | "radix",
  width: number,
  id: "sheet-5" | "sheet-7",
) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: width === 320 ? "dark" : "light" }),
  });
  await page.setViewportSize({ width, height: width === 320 ? 680 : 844 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/sheet/${id}?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const sheet = page.getByRole("dialog", {
    name: id === "sheet-5" ? "Comment Thread" : "Notifications Feed",
    exact: true,
  });
  await expect(sheet).toBeVisible();
  await fits(sheet);
  return sheet;
}
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`Comment Thread ${primitive} ${width}px posts quoted replies and filters resolved comments`, async ({
      page,
    }) => {
      const sheet = await open(page, primitive, width, "sheet-5");
      const rows = sheet.getByRole("list", { name: "Checkout review" }).getByRole("listitem");
      const first = rows.first();
      const draft = sheet.getByRole("textbox", { name: "Add comment" });
      const post = button(sheet, "Post Comment");
      await expect(rows).toHaveCount(6);
      await expect(post).toBeDisabled();
      await button(first, "React").click();
      await expect(button(first, "3 reactions")).toHaveAttribute("aria-pressed", "true");
      await button(first, "3 reactions").click();
      await expect(button(first, "2 reactions")).toBeVisible();
      await button(first, "Reply").click();
      await expect(draft).toBeFocused();
      await draft.fill("I can lead the review.");
      await post.click();
      await expect(rows).toHaveCount(7);
      await expect(first.locator("blockquote")).toContainText("Maya Stone");
      await expect(first).toContainText("I can lead the review.");
      await expect(post).toBeDisabled();
      await button(first, "More comment actions").click();
      await page.getByRole("menuitem", { name: "Delete comment" }).click();
      await expect(rows).toHaveCount(6);
      await button(sheet, "Undo").click();
      await expect(first).toContainText("I can lead the review.");
      await button(first, "Resolve").click();
      await button(sheet, "Show open comments").click();
      await expect(rows).toHaveCount(6);
      await button(sheet, "Open comment actions").click();
      await page.getByRole("menuitem", { name: "Mark all resolved" }).click();
      await expect(sheet.getByText("No open comments")).toBeVisible();
      await button(sheet, "Show all comments").click();
      await expect(rows).toHaveCount(7);
      await button(first, "Reopen").click();
      await button(sheet, "Show open comments").click();
      await expect(rows).toHaveCount(1);
      await expect(first).toContainText("I can lead the review.");
      await fits(sheet);
    });

    test(`Notifications Feed ${primitive} ${width}px reviews local actions, unread counts, ratings and progress`, async ({
      page,
    }) => {
      const sheet = await open(page, primitive, width, "sheet-7");
      const rows = sheet.getByRole("list", { name: "Notification feed" }).getByRole("listitem");
      const filter = button(sheet, "Show unread notifications");
      const all = button(sheet, "Mark all as read");
      await expect(rows).toHaveCount(19);
      await expect(sheet.getByText("3 unread", { exact: true })).toBeVisible();
      await expect(sheet.getByRole("progressbar", { name: "API usage at 80%" })).toHaveAttribute(
        "aria-valuenow",
        "80",
      );
      await expect(sheet.getByLabel("Four out of five stars")).toHaveCount(1);
      await filter.click();
      await expect(rows).toHaveCount(3);
      await filter.click();
      await button(sheet, "Review").click();
      const approval = page.getByRole("dialog", { name: "Review release", exact: true });
      await button(approval, "Approve").click();
      await expect(sheet.getByText("Release approved in this preview.")).toBeVisible();
      await expect(sheet.getByText("2 unread", { exact: true })).toBeVisible();
      await button(sheet, "Join").click();
      await expect(sheet.getByText("Attendance confirmed in this preview.")).toBeVisible();
      await button(sheet, "Accept").click();
      await expect(sheet.getByText(/Accepted locally/)).toBeVisible();
      await button(sheet, "Rate").click();
      const ratings = page.getByRole("dialog", { name: "Rate the dashboard" });
      await expect(button(ratings, "Save rating")).toBeDisabled();
      await button(ratings, "Rate 4 out of 5 stars").press("Enter");
      await button(ratings, "Save rating").click();
      await expect(sheet.getByText("Rated 4 out of 5 in this preview.")).toBeVisible();
      await all.click();
      await expect(all).toBeDisabled();
      await filter.click();
      await expect(sheet.getByText("No unread notifications.")).toBeVisible();
      await filter.click();
      await expect(rows).toHaveCount(19);
      await fits(sheet);
    });
  }

  test(`Comment Thread ${primitive} 320px inserts mentions, retains file bytes and copies a working reference`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const sheet = await open(page, primitive, 320, "sheet-5");
    const draft = sheet.getByRole("textbox", { name: "Add comment" });
    await button(sheet, "Mention teammate").click();
    await page.getByRole("menuitem", { name: "Nora Chen" }).click();
    await expect(draft).toHaveValue(/@Nora Chen/);
    await button(sheet, "Add emoji").click();
    await page.getByRole("menuitem", { name: "🎉" }).click();
    await expect(draft).toHaveValue(/🎉/);
    const file = Buffer.from("Approval checklist\n");
    await sheet
      .locator('input[type="file"]')
      .setInputFiles({ name: "review.txt", mimeType: "text/plain", buffer: file });
    await expect(button(sheet, "Remove attachment")).toBeVisible();
    await fits(sheet);
    await draft.press("Control+Enter");
    const pending = page.waitForEvent("download");
    await button(sheet, "Download review.txt").click();
    const result = await pending;
    expect(result.suggestedFilename()).toBe("review.txt");
    expect(await readFile(await result.path())).toEqual(file);
    const original = sheet.getByRole("listitem").last();
    await button(original, "More comment actions").click();
    await page.getByRole("menuitem", { name: "Copy comment link" }).click();
    const share = page.getByRole("dialog", { name: "Copy comment link" });
    await button(share, "Copy to clipboard").click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain("comment=review-1");
    const url = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(url).hash).toBe(new URL(page.url()).hash);
    await page.goto(url);
    await expect(sheet.locator('[data-current="true"]')).toContainText("Samir Park");
    await fits(sheet);
  });

  test(`Notifications Feed ${primitive} 320px downloads the previewed file and dismisses read items`, async ({
    page,
  }) => {
    const sheet = await open(page, primitive, 320, "sheet-7");
    await sheet.getByRole("button", { name: /^timeline\.txt/ }).click();
    const preview = page.getByRole("dialog", { name: "timeline.txt", exact: true });
    const text = await preview.locator("pre").innerText();
    await expect(preview).toContainText("Bricklane project timeline");
    const pending = page.waitForEvent("download");
    await button(preview, "Download").click();
    const file = await pending;
    expect(file.suggestedFilename()).toBe("timeline.txt");
    expect(await readFile(await file.path(), "utf8")).toBe(text);
    await page.keyboard.press("Escape");
    await expect(preview).toBeHidden();
    await expect(sheet.getByText("2 unread")).toBeVisible();
    await button(sheet, 'Mark "Pending approval" as read').click();
    await expect(sheet.getByText("1 unread")).toBeVisible();
    await button(sheet, 'Dismiss "Pending approval"').click();
    await expect(sheet.getByRole("listitem")).toHaveCount(18);
    await fits(sheet);
  });
}
