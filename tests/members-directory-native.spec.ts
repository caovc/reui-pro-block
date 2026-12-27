import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import {
  checkStockPage as checkLocal,
  chooseStock as choose,
  sheet,
  closeSheet,
} from "./stock-helpers";
import { button, directory, dialog, record, rowAction, pick, textFilter } from "./members-helpers";

checkLocal();
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "solution-users-1 " +
        primitive +
        " " +
        width +
        "px member roles, directory filters and local invitations",
      async ({ page }) => {
        await openSolution(page, primitive, width, "users", 1);
        const root = await directory(page, "Members directory data grid", 12, width);
        await expect(root).toContainText("68 of 80 seats");
        await expect(root).toContainText("5 pending invites");
        await expect(record(root, "Devon Keir")).toContainText("Microsoft Entra ID");
        const view = button(root, "View Ada Jordan");
        await view.press("Enter");
        const profile = await sheet(page, "Member Profile");
        await expect(profile).toContainText("QA Engineer");
        await expect(profile).toContainText("Seat released");
        await closeSheet(profile, view);

        if (width === 320) {
          await textFilter(root, false, "Eliza");
          await rowAction(root, "Eliza Walton", "Resend Invite");
          await expect(record(root, "Eliza Walton")).toContainText("Invite resent");
          const trigger = await rowAction(root, "Eliza Walton", "View Profile");
          await sheet(page, "Member Profile");
          await expect(profile).toContainText("Invites resent");
          await button(profile, "Edit role").click();
          const edit = await dialog(page, "Edit role");
          await choose(edit, "Workspace role", "Billing");
          await button(edit, "Save role").click();
          await expect(trigger).toBeFocused();
          await expect(record(root, "Eliza Walton")).toContainText("Billing");
        } else if (width === 390) {
          const open = button(root, "Invite people");
          await open.click();
          const form = await dialog(page, "Invite people");
          const emails = form.getByRole("textbox", { name: "Emails" });
          await emails.fill("ADA.JORDAN@birch.example");
          await button(form, "Invite people").click();
          await expect(form.getByRole("alert")).toContainText("already");
          await emails.fill("cameron.kent@birch.example");
          await form.getByRole("checkbox", { name: "Design", exact: true }).click();
          await button(form, "Invite people").click();
          await expect(open).toBeFocused();
          await expect(record(root, "Cameron Kent")).toContainText("Design");
          await expect(root).toContainText("69 of 80 seats");
          await expect(root).toContainText("6 pending invites");
          const remove = await rowAction(root, "Cameron Kent", "Remove");
          const confirm = page.getByRole("alertdialog", { name: "Remove access" });
          await button(confirm, "Cancel").click();
          await expect(remove).toBeFocused();
          await rowAction(root, "Cameron Kent", "Remove");
          await button(confirm, "Remove").click();
          await expect(record(root, "Cameron Kent")).toHaveCount(0);
          await expect(root).toContainText("68 of 80 seats");
        } else {
          await button(root, "View settings").click();
          await page.getByRole("menuitemcheckbox", { name: "Seat", exact: true }).click();
          await page.keyboard.press("Escape");
          await expect(root.getByRole("columnheader", { name: "Seat", exact: true })).toBeVisible();
          await button(root, "Member").click();
          await page.getByRole("menuitem", { name: "Desc", exact: true }).click();
          await expect(root.locator("tbody tr").first()).toContainText("Zara Taylor");
          await button(root, "Member").click();
          await page.getByRole("menuitem", { name: "Asc", exact: true }).click();
          await pick(root, "Devon Keir");
          await pick(root, "Milo Rivera");
          const bulk = root.getByRole("group", { name: "Selection actions" });
          await expect(bulk).toContainText("2 members selected");
          await choose(bulk, "Bulk role", "Admin");
          await button(bulk, "Change role").click();
          await expect(bulk).toHaveCount(0);
          await expect(record(root, "Devon Keir")).toContainText("Admin");
          await expect(record(root, "Milo Rivera")).toContainText("Admin");
          await pick(root, "Devon Keir");
          await pick(root, "Milo Rivera");
          await button(bulk, "Deactivate").click();
          await button(page.getByRole("alertdialog"), "Deactivate").click();
          await expect(record(root, "Devon Keir")).toContainText("Deactivated");
          await expect(root).toContainText("66 of 80 seats");
          await rowAction(root, "Devon Keir", "Restore access");
          await expect(record(root, "Devon Keir")).toContainText("Active");
        }
      },
    );
  }
}
