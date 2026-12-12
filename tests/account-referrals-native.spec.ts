import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const activityRows = [
  ["Northwind Labs", "18 seats active", "Qualified", "4 days ago", "Qualified"],
  ["Relay Grid", "6 seats live", "Invoice pending", "Today", "Pending"],
  ["Studio Harbor", "Enterprise review", "Security review", "Open", "In Review"],
] as const;

async function openReferrals(page: Page, primitive: "radix" | "base", width: number) {
  const style = width === 390 ? "sera" : "nova";
  const query = new URLSearchParams({ preset: JSON.stringify({ primitive, style }) });
  const entry = primitive === "base" ? "./base/" : "./";
  await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
  await page.goto(`${entry}#/preview/application/profile/profile-6?${query}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  return page.getByRole("region", { name: "Partner Rewards", exact: true });
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`Account referrals ${primitive} ${width}px shows earned tiers, terms and the exported activity`, async ({
      page,
    }) => {
      const panel = await openReferrals(page, primitive, width);
      await expect(
        panel.getByRole("heading", { name: "Partner Rewards", exact: true }),
      ).toBeVisible();
      await expect(panel.getByText("Active Program", { exact: true })).toBeVisible();
      const overview = panel.getByRole("group", { name: "Referral overview" });
      const metrics = [
        ["Offer", "15%", "100"],
        ["Qualified Teams", "14", "70"],
        ["Credits Applied", "$620", "62"],
      ] as const;
      for (const [label, value, progress] of metrics) {
        await expect(overview.getByText(value, { exact: true })).toBeVisible();
        await expect(
          overview.getByRole("progressbar", { name: `${label} progress` }),
        ).toHaveAttribute("aria-valuenow", progress);
      }
      await expect(panel.getByText("14 active days", { exact: true })).toBeVisible();
      await expect(panel.getByText("First invoice cleared", { exact: true })).toBeVisible();
      const tiers = panel.getByRole("list", { name: "Reward tiers" }).getByRole("listitem");
      await expect(tiers).toHaveCount(3);
      await expect(tiers.nth(0)).toContainText(/Workspace Credit.*Unlocked/s);
      await expect(tiers.nth(1)).toContainText(/Advisory Sprint.*Next/s);
      await expect(tiers.nth(2)).toContainText(/Migration Concierge.*Locked/s);
      const nextBadge = tiers.nth(1).getByText("Next", { exact: true });
      const lockedBadge = tiers.nth(2).getByText("Locked", { exact: true });
      const lockedColor = await lockedBadge.evaluate((node) => getComputedStyle(node).color);
      await expect(nextBadge).not.toHaveCSS("color", lockedColor);
      const nextProgress = panel.getByRole("progressbar", { name: "Next unlock progress" });
      await expect(nextProgress).toHaveAttribute("aria-valuenow", "58");
      await expect(nextProgress.locator('[data-slot="progress-track"]')).toHaveCSS("height", "8px");
      for (const [name, count] of [
        ["Qualification rules", 1],
        ["Reward tiers", 2],
        ["Recent referrals", 2],
      ] as const) {
        const list = panel.getByRole("list", { name });
        const separators = list.locator('[data-slot="item-separator"]');
        await expect(separators).toHaveCount(count);
        await expect(separators.first()).toHaveCSS("height", "1px");
        await expect(list).toHaveCSS("row-gap", "0px");
      }
      const terms = panel.getByRole("button", { name: "Terms", exact: true });
      await terms.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Partner rewards terms" });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText(/14 active days/i);
      await expect(dialog).toContainText(/first paid invoice/i);
      await expect(dialog).toContainText("15%");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(terms).toBeFocused();

      const activity = panel.getByRole("list", { name: "Recent referrals" }).getByRole("listitem");
      await expect(activity).toHaveCount(activityRows.length);
      for (const [index, cells] of activityRows.entries()) {
        const row = activity.nth(index);
        for (const cell of cells) await expect(row).toContainText(cell);
      }
      const download = page.waitForEvent("download");
      await panel.getByRole("button", { name: "Export Activity" }).click();
      const csv = await download;
      expect(csv.suggestedFilename()).toBe("referral-activity.csv");
      const lines = (await readFile((await csv.path())!, "utf8")).trimEnd().split(/\r?\n/);
      expect(lines).toEqual([
        "Workspace,Team,Qualification,Updated,Status",
        ...activityRows.map((row) => row.map((cell) => `"${cell}"`).join(",")),
      ]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
      const back = panel.getByRole("button", { name: "Back to Profile" });
      await back.click();
      await expect(panel).toBeHidden();
    });

    test(`Account referrals ${primitive} ${width}px copies the link and note and handles clipboard failures`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const panel = await openReferrals(page, primitive, width);
      const url = await panel.getByRole("textbox", { name: "Personal link" }).inputValue();
      expect(new URL(url).hostname).toBe("bricklane.example");
      const copyLink = panel.getByRole("button", { name: "Copy referral link" });
      const copyNote = panel.getByRole("button", { name: "Copy Note" });
      const feedback = panel.getByRole("status");
      await copyLink.click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(url);
      await expect(feedback).toHaveText("Referral link copied.");
      await copyNote.press("Enter");
      await expect(feedback).toHaveText("Share note copied.");
      const note = await page.evaluate(() => navigator.clipboard.readText());
      expect(note).toContain(url);
      expect(note).toContain("15%");
      expect(note).toContain("Bricklane");

      await page.evaluate(() => {
        Object.defineProperty(navigator.clipboard, "writeText", {
          configurable: true,
          value: () => Promise.reject(new DOMException("Permission denied", "NotAllowedError")),
        });
      });
      await copyLink.click();
      await expect(feedback).toHaveText(
        "Couldn’t copy the referral link. Select the link to copy it manually.",
      );
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(note);
      await page.evaluate(() => {
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
      });
      await copyNote.click();
      await expect(feedback).toHaveText(
        "Couldn’t copy the share note. Select the note to copy it manually.",
      );
      await expect(panel.getByRole("textbox", { name: "Share note" })).toHaveValue(note);
      for (const button of await panel.getByRole("button").all()) {
        await expect(button).toHaveAttribute("type", "button");
      }
    });
  }
}
