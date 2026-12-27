import { readFile } from "node:fs/promises";
import { test, expect, type Page } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

async function switchTo(page: Page, name: string) {
  const tab = page.getByRole("tab", { name, exact: true });
  await tab.click();
  const panel = page.getByRole("tabpanel", { name, exact: true });
  await expect(panel).toBeVisible();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  return panel;
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440] as const) {
    test(
      "Account team " +
        primitive +
        " " +
        width +
        "px shares profile edits and previews validated workspace branding",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 1);
        const tab = page.getByRole("tab", { name: "Profile", exact: true });
        await expect(page.getByRole("tablist", { name: "Account settings" })).toHaveAttribute(
          "aria-orientation",
          width === 390 ? "horizontal" : "vertical",
        );
        const form = page.getByRole("form", { name: "Profile details", exact: true });
        const name = form.getByRole("textbox", { name: "Full Name", exact: true });
        await name.fill("  Robin Hart  ");
        await form.getByRole("button", { name: "Save changes", exact: true }).click();
        await expect(name).toHaveValue("Robin Hart");
        await name.fill("Uncommitted");
        await form.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(name).toHaveValue("Robin Hart");
        const briefing = page.getByRole("switch", { name: "Daily Briefing", exact: true });
        await briefing.click();
        await tab.focus();
        await page.keyboard.press(width === 390 ? "ArrowRight" : "ArrowDown");
        const workspace = page.getByRole("tabpanel", { name: "Workspace" });
        await expect(workspace).toBeVisible();
        const domain = workspace.getByRole("textbox", { name: "Workspace URL" });
        await domain.fill("invalid label");
        const save = workspace.getByRole("button", { name: "Save workspace" });
        await save.click();
        await expect(domain).toBeFocused();
        await expect(domain).toHaveAttribute("aria-invalid", "true");
        await domain.fill("Studio-4");
        await workspace.getByRole("listbox", { name: "Accent Color" }).focus();
        await page.keyboard.press("End");
        await page.keyboard.press("Enter");
        await expect(workspace.getByRole("option", { name: "Rose", exact: true })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        const preview = workspace.getByRole("button", { name: "Preview brand" });
        await preview.click();
        const dialog = page.getByRole("dialog", { name: "Preview brand" });
        await expect(dialog).toContainText("Rose accent");
        await expect(dialog).toContainText("studio-4.brick.test");
        await page.keyboard.press("Escape");
        await expect(preview).toBeFocused();
        await save.click();
        await expect(workspace.getByText("Rose accent", { exact: true })).toBeVisible();
        await expect(domain).toHaveValue("studio-4");
        const team = await switchTo(page, "Team");
        await team.getByRole("textbox", { name: "Search team" }).fill("Robin");
        await expect(team.getByRole("link", { name: "Robin Hart", exact: true })).toBeVisible();
        await switchTo(page, "Profile");
        await expect(briefing).not.toBeChecked();
      },
    );
    test(
      "Account team " +
        primitive +
        " " +
        width +
        "px filters members and records local invites and session resets",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 1);
        const team = await switchTo(page, "Team");
        await expect(team.getByText("1 - 5 of 6", { exact: true })).toBeVisible();
        await team.getByRole("button", { name: "Go to next page", exact: true }).click();
        await expect(team.getByRole("link", { name: "Priya Patel", exact: true })).toBeVisible();
        await team.getByRole("button", { name: "Filter by member status" }).click();
        await page.getByRole("checkbox", { name: /^Suspended/ }).check();
        await page.keyboard.press("Escape");
        await expect(team.getByRole("link", { name: "Elijah Morgan", exact: true })).toBeVisible();
        const search = team.getByRole("textbox", { name: "Search team", exact: true });
        await search.fill("Priya");
        await expect(team.getByText("No members match your filters.")).toBeVisible();
        await team.getByRole("button", { name: "Clear filters", exact: true }).click();
        await team.getByRole("button", { name: "Invite member", exact: true }).click();
        const invite = page.getByRole("dialog", { name: "Invite member", exact: true });
        await invite.getByLabel("Email address").fill("guest@brick.test");
        await invite.getByRole("button", { name: "Send invite" }).click();
        await expect(
          team.getByText(/Invitation added locally for guest@brick\.test/),
        ).toBeVisible();
        await search.fill("guest@brick.test");
        const member = team.getByRole("link", { name: "guest", exact: true });
        await member.click();
        const detail = page.getByRole("dialog", { name: "guest", exact: true });
        await detail.getByRole("button", { name: "Reset session" }).click();
        await expect(detail.getByRole("status")).toHaveText("Local session resets: 1");
        await page.keyboard.press("Escape");
        await expect(member).toBeFocused();
        const actions = team.getByRole("button", { name: "Open guest actions" });
        await actions.click();
        await page.getByRole("menuitem", { name: "Remove member" }).click();
        await page.getByRole("dialog").getByRole("button", { name: "Remove member" }).click();
        await expect(member).toHaveCount(0);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
  test(
    "Account team " +
      primitive +
      " 320px validates invoice email, updates seats and exports the saved PDF",
    async ({ page }) => {
      await openPreference(page, primitive, 320, "profile", 1);
      const billing = await switchTo(page, "Billing");
      await billing.getByRole("button", { name: "Review", exact: true }).click();
      const approvals = page.getByRole("dialog", { name: "Approvals", exact: true });
      await approvals
        .getByRole("article")
        .filter({ hasText: "Admin seat for Priya Patel" })
        .getByRole("button", { name: "Approve" })
        .click();
      await expect(approvals.getByRole("article")).toHaveCount(2);
      await page.keyboard.press("Escape");
      const email = billing.getByRole("textbox", { name: "Invoice Email", exact: true });
      await email.fill("bad");
      await billing.getByRole("button", { name: "Update billing" }).click();
      await expect(email).toBeFocused();
      await expect(billing.getByText("Enter a valid invoice email.")).toBeVisible();
      await email.fill("receipts@brick.test");
      const seats = billing.getByRole("checkbox", { name: "16 seats", exact: true });
      await seats.check();
      await billing.getByRole("checkbox", { name: "40 seats", exact: true }).check();
      await expect(seats).not.toBeChecked();
      await billing.getByRole("button", { name: "Update billing" }).click();
      await expect(billing.getByText("12 of 40 seats", { exact: true })).toBeVisible();
      await expect(
        page.locator("[data-sonner-toast]").filter({ hasText: "Billing updated" }),
      ).toHaveAttribute("data-y-position", "top");
      const download = page.waitForEvent("download");
      await billing.getByRole("button", { name: "Download statement" }).click();
      const item = await download;
      expect(item.suggestedFilename()).toBe("statement.pdf");
      const pdf = await readFile((await item.path())!, "ascii");
      expect(pdf.startsWith("%PDF-1.7")).toBe(true);
      expect(pdf).toContain("Invoice email: receipts@brick.test");
      expect(pdf).toContain("Seat capacity: 40");
      await billing.getByRole("link", { name: "Manage plan", exact: true }).click();
      await page
        .getByRole("dialog", { name: "Workspace plans" })
        .getByRole("button", { name: "Choose Team", exact: true })
        .click();
      await expect(billing.getByText("12 of 16 seats", { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    },
  );
}
