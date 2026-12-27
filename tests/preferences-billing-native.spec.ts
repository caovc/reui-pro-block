import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Billing Settings " +
        primitive +
        " " +
        width +
        "px demo card, seats, contact validation and invoice CSVs",
      async ({ page }) => {
        await openPreference(page, primitive, width, "profile", 8);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const csv = async (name: string, filename: string) => {
          const ready = page.waitForEvent("download");
          await action(name).click();
          const file = await ready;
          expect(file.suggestedFilename()).toBe(filename);
          return readFile(await file.path(), "utf8");
        };
        await expect(page.getByText("Renewal is blocked.", { exact: true })).toBeVisible();
        await action("Add company card").click();
        await expect(page.getByRole("dialog").getByRole("textbox")).toHaveCount(0);
        await action("Use demo card").click();
        await expect(page.getByText("Company card added.", { exact: true })).toBeVisible();
        await expect(page.getByText("Juniper · •• 9142", { exact: true })).toBeVisible();
        await action("Manage plan").click();
        await action("Increase seats").click();
        await expect(page.getByRole("dialog")).toContainText("$144.00");
        await action("Save plan").click();
        await expect(page.getByText("3 of 6", { exact: true })).toBeVisible();
        await action("View usage").click();
        await expect(
          page.getByRole("dialog").getByRole("progressbar", { name: "Seats" }),
        ).toHaveAttribute("aria-valuenow", "50");
        await action("Done").click();
        await action("Billing contact details").hover();
        await expect(page.getByRole("tooltip")).toContainText("shared finance inbox");
        await action("Edit details").click();
        const contact = page.getByRole("textbox", { name: "Billing contact" });
        await contact.fill("incomplete");
        await action("Save changes").click();
        await expect(contact).toBeFocused();
        await expect(contact).toHaveAttribute("aria-invalid", "true");
        await contact.fill("desk@bricklane.example");
        await action("Save changes").click();
        await expect(page.getByText("desk@bricklane.example", { exact: true })).toBeVisible();
        const table = page.getByRole("table", { name: "Invoice History" });
        await expect(table.getByRole("row")).toHaveCount(7);
        await action("INV-4208").press("Enter");
        const preview = page.getByRole("dialog", { name: "INV-4208" });
        await expect(preview).toContainText("Credited");
        await expect(preview).toContainText("$0.00");
        await action("Done").click();
        const one = await csv("Download INV-4079", "INV-4079.csv");
        expect(one).toContain("$96.00");
        expect(one).not.toContain("INV-4208");
        const all = await csv("Download all", "billing-invoices.csv");
        expect(all.match(/INV-/g)).toHaveLength(6);
        expect(all).toContain("Credited");
        await action("Back to profile").click();
        await action("Return to billing").click();
        await expect(action("Back to profile")).toBeFocused();
        await expect(page.getByText("3 of 6", { exact: true })).toBeVisible();
        await action("Remove company card").click();
        await action("Remove demo card").click();
        await expect(page.getByText("Renewal is blocked.", { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
