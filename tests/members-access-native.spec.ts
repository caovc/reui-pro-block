import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";
import { checkStockPage as checkLocal, chooseStock as choose } from "./stock-helpers";
import { button, dialog } from "./members-helpers";

checkLocal();
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "solution-users-8 " +
        primitive +
        " " +
        width +
        "px seat usage, guest expiry and protected admin alerts",
      async ({ page }) => {
        await openSolution(page, primitive, width, "users", 8);
        const root = page.getByRole("main", { name: "Team access settings" });
        const people = root.getByRole("tab", { name: /^People/ });
        const alerts = root.getByRole("tab", { name: "Alerts" });
        const members = root.getByRole("list", { name: "Members" });
        const guests = root.getByRole("list", { name: "Guests" });
        const invites = root.getByRole("list", { name: "Invites" });
        const usage = root.getByRole("progressbar");
        const search = root.getByRole("searchbox", { name: "Search people" });
        await expect(people).toContainText("17");
        await expect(usage).toHaveAccessibleName("12 of 15 seats used, 3 held by invites");
        await expect(members.getByRole("listitem")).toHaveCount(9);
        await expect(guests.getByRole("listitem")).toHaveCount(4);
        await expect(invites.getByRole("listitem")).toHaveCount(4);
        await expect(button(root, "Remove Sara Choi")).toHaveCount(0);
        await expect(members).toContainText("No 2FA");
        await search.fill("linden");
        await expect(guests.getByRole("listitem")).toHaveCount(1);
        await expect(invites.getByRole("listitem")).toHaveCount(1);
        await expect(root).toContainText("No matching members.");
        await search.clear();
        if (width === 320) {
          const create = button(root, "Invite People");
          await create.press("Enter");
          const form = await dialog(page, "Invite People");
          const send = button(form, "Send Invite");
          const emails = form.getByRole("textbox", { name: "Emails" });
          await expect(send).toBeDisabled();
          await emails.fill(
            "one@test.example,two@test.example\nthree@test.example,four@test.example",
          );
          await send.click();
          await expect(form.getByRole("alert")).toContainText("Not enough seats");
          await emails.fill("memo@partner.example");
          await form.getByText("Guest", { exact: true }).click();
          await expect(
            form.getByRole("combobox", { name: "Role for these invites" }),
          ).toContainText("Viewer");
          await send.click();
          await expect(create).toBeFocused();
          await expect(people).toContainText("18");
          await expect(
            invites.getByRole("listitem").filter({ hasText: "memo@partner.example" }),
          ).toContainText("Guest Viewer");
          await expect(usage).toHaveAccessibleName("12 of 15 seats used, 3 held by invites");
          await button(root, "Revoke invite to memo@partner.example").click();
          await button(page.getByRole("alertdialog"), "Revoke invite").click();
          await expect(people).toContainText("17");
          await expect(invites).not.toContainText("memo@partner.example");
        } else if (width === 390) {
          const guest = guests.getByRole("listitem").filter({ hasText: "Hana Larson" });
          const role = guest.getByRole("combobox");
          await role.click();
          await page.getByRole("option", { name: /^Editor/ }).click();
          await expect(role).toContainText("Editor");
          await expect(guest).toContainText("Ends in 4d");
          await button(guest, "Extend Hana Larson by 90 days").click();
          await expect(guest).toContainText("Until Jan 19");
          const expired = invites.getByRole("listitem").filter({ hasText: "r.ito@linden.example" });
          await expect(expired).toContainText("Lapsed");
          await button(root, "Resend Lapsed").click();
          await expect(expired).toContainText("7 days left");
          await expect(button(root, "Resend Lapsed")).toBeDisabled();
          const remove = button(guest, "End access for Hana Larson");
          await remove.click();
          await button(page.getByRole("alertdialog"), "Cancel").click();
          await expect(remove).toBeFocused();
          await remove.click();
          await button(page.getByRole("alertdialog"), "End access").click();
          await expect(guest).toHaveCount(0);
        } else {
          const role = members.getByRole("combobox", { name: "Role for Leo Garner" });
          await role.press("Enter");
          await page.getByRole("option", { name: /^Billing/ }).click();
          await expect(role).toContainText("Billing");
          await search.fill("Garner");
          const download = page.waitForEvent("download");
          await button(root, "Export CSV").first().click();
          const csv = await download;
          expect(csv.suggestedFilename()).toBe("team-members.csv");
          const text = await readFile(await csv.path(), "utf8");
          expect(text).toContain('"Leo Garner","garner@birch.example","Billing"');
          expect(text).not.toContain("Milo Rivera");
          await search.clear();
          await button(root, "Remove Leo Garner").click();
          await button(page.getByRole("alertdialog"), "Remove member").click();
          await expect(usage).toHaveAccessibleName("11 of 15 seats used, 3 held by invites");
        }

        await alerts.click();
        const routine = root.getByRole("checkbox", { name: "Member joined by Email" });
        const pause = root.getByRole("switch", { name: "Pause routine alerts" });
        const last = root.getByRole("checkbox", { name: /^SCIM sync failed by Email/ });
        const other = root.getByRole("checkbox", { name: /^SCIM sync failed by Slack/ });
        await expect(root.getByRole("table")).toHaveCount(3);
        await expect(root.getByRole("checkbox")).toHaveCount(33);
        await expect(last).toBeDisabled();
        await choose(root, "Alert recipients", "Security team");
        await routine.press("Space");
        await expect(routine).toBeChecked();
        await pause.click();
        await expect(routine).toBeDisabled();
        await other.click();
        await expect(last).toBeEnabled();
        await last.click();
        await expect(other).toBeDisabled();
        await expect(other).toBeChecked();
        await people.click();
        await alerts.click();
        await expect(root.getByRole("combobox", { name: "Alert recipients" })).toContainText(
          "Security team",
        );
        await expect(pause).toBeChecked();
        await pause.click();
        await expect(routine).toBeEnabled();
        await expect(routine).toBeChecked();
      },
    );
  }
}
