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
      "solution-crm-3 " +
        primitive +
        " " +
        width +
        "px contact details, owner assignment, lists and activity",
      async ({ page, context }) => {
        await openSolution(page, primitive, width, "crm", 3);
        const root = await directory(page, "CRM contacts directory", 11, width);
        await expect(root).toContainText("11 contacts");
        await expect(root).toContainText("11 accounts");
        const first = record(root, "Amina Bell");
        const second = record(root, "Beau Trent");
        await expect(first).toContainText("Sana Quinn");
        await expect(first).toContainText("$38K");
        const view = button(first, "View Amina Bell");
        await view.press("Enter");
        const details = await sheet(page, "Amina Bell");
        await expect(details.getByRole("region", { name: "Contact" })).toContainText(
          "Alpine Freight",
        );
        await expect(details).toContainText("Customer");
        await closeSheet(details, view);

        if (width === 320) {
          await textFilter(root, true, "Clara");
          await pick(root, "Amina Bell");
          await pick(root, "Beau Trent");
          const group = root.getByRole("group", { name: "Selection actions" });
          await expect(group).toContainText("2 selected");
          await choose(group, "Assign owner", "Noah Vale");
          await button(group, "Assign owner").click();
          await expect(group).toHaveCount(0);
          await expect(first).toContainText("Noah Vale");
          await expect(second).toContainText("Noah Vale");
          await button(root, "Name").click();
          await expect(root.locator("tbody tr").first()).toContainText("Tom Wallace");
          await expect(root.getByRole("columnheader", { name: "Name" })).toHaveAttribute(
            "aria-sort",
            "descending",
          );
        } else if (width === 390) {
          const add = button(root, "Add Contact");
          await add.press("Enter");
          const form = await dialog(page, "Add Contact");
          await form.getByRole("textbox", { name: "Full name" }).fill("Lee Glass");
          await form.getByRole("textbox", { name: "Account" }).fill("Alpine Freight");
          const email = form.getByRole("textbox", { name: "Email" });
          await email.fill("AMINA.BELL@alpine.example");
          await button(form, "Add Contact").click();
          await expect(form.getByRole("alert")).toContainText("already");
          await email.fill("lee.glass@alpine.example");
          await choose(form, "Lifecycle", "SQL");
          await button(form, "Add Contact").click();
          await expect(add).toBeFocused();
          await expect(root).toContainText("12 contacts");
          await expect(root).toContainText("11 accounts");
          const row = record(root, "Lee Glass");
          await expect(row).toContainText("SQL");
          const trigger = await rowAction(root, "Lee Glass", "View Details");
          await button(await sheet(page, "Lee Glass"), "Log Email").click();
          const log = await dialog(page, "Log Email");
          await button(log, "Log Email").click();
          await expect(log.getByRole("alert")).toContainText("subject");
          await log.getByRole("textbox", { name: "Subject" }).fill("Roadmap review");
          await log.getByRole("textbox", { name: "Notes" }).fill("Set a time for Friday.");
          await button(log, "Log Email").click();
          await expect(trigger).toBeFocused();
          await button(row, "View Lee Glass").click();
          const saved = await sheet(page, "Lee Glass");
          await expect(saved).toContainText("Roadmap review");
          await expect(saved).toContainText("Set a time for Friday.");
          await closeSheet(saved, button(row, "View Lee Glass"));
        } else {
          await context.grantPermissions(["clipboard-read", "clipboard-write"]);
          await rowAction(root, "Amina Bell", "Copy Email");
          await expect
            .poll(() => page.evaluate(() => navigator.clipboard.readText()))
            .toBe("amina.bell@alpine.example");
          await pick(root, "Amina Bell");
          await pick(root, "Beau Trent");
          await button(root, "Add to list").click();
          const form = await dialog(page, "Add to list");
          await form.getByRole("textbox", { name: "List name" }).fill("Field trip");
          await button(form, "Add to list").click();
          await expect(form).toBeHidden();
          await view.press("Enter");
          await expect(details).toContainText("Field trip");
          await closeSheet(details, view);
          await button(root, "Filters").click();
          for (const name of ["List", "has any of", "Field trip"])
            await page.getByRole("option", { name, exact: true }).click();
          const done = button(page, "Done");
          if (await done.isVisible()) await done.click();
          await page.keyboard.press("Escape");
          await expect(root.locator("tbody tr[data-row-id]")).toHaveCount(2);
          await button(root, "Clear").click();
          const trigger = await rowAction(root, "Amina Bell", "Delete");
          const confirm = page.getByRole("alertdialog", { name: "Delete contact" });
          await button(confirm, "Cancel").click();
          await expect(trigger).toBeFocused();
          await rowAction(root, "Amina Bell", "Delete");
          await button(confirm, "Delete").click();
          await expect(first).toHaveCount(0);
          await expect(root).toContainText("10 contacts");
          await expect(root).toContainText("10 accounts");
        }
      },
    );
  }
}
