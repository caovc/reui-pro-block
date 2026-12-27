import { expect, test } from "@playwright/test";
import { openEditor } from "./application-editor-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [390, 1440]) {
    test(`Role invite ${primitive} ${width}px preserves hidden role choices and workspace changes`, async ({
      page,
    }) => {
      await openEditor(page, primitive, width, 9);
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      const field = (name: string) => page.getByRole("combobox", { name, exact: true });
      const check = (name: string) => page.getByRole("checkbox", { name, exact: true });
      const row = (name: string) => page.getByRole("treeitem", { name, exact: true });
      const search = page.getByRole("textbox", { name: "Find Roles" });
      const note = page.getByRole("textbox", { name: "Internal Note" });
      await expect(page.getByText("3 selected roles")).toBeVisible();
      await field("Recipients").fill("nia");
      await page.getByRole("option", { name: "nia@bricklane.example" }).click();
      await expect(button("Remove nia@bricklane.example")).toBeVisible();
      const recipients = field("Recipients");
      await recipients.press("Escape");
      await expect(recipients).toHaveAttribute("aria-expanded", "false");
      await expect(page.getByRole("listbox")).toBeHidden();
      await recipients.press("Escape");
      await expect(button("Remove ira@bricklane.example")).toBeVisible();
      await expect(button("Remove nia@bricklane.example")).toBeVisible();
      await field("Workspace").click();
      await page.getByRole("option", { name: "Finance Ledger" }).click();
      await field("Invite Expires").click();
      await page.getByRole("option", { name: "7 days", exact: true }).click();
      await page.getByRole("radio", { name: "Contractor", exact: true }).press("Space");
      await page.getByRole("switch", { name: "Notify Manager" }).press("Space");
      await expect(check("Finance analyst")).toBeChecked();
      await row("Admin roles").press("ArrowRight");
      await expect(check("Organization owner")).toBeVisible();
      await check("Organization owner").click();
      await expect(check("Organization owner")).toBeChecked();
      await search.fill("mfa");
      await expect(check("Finance analyst")).toHaveCount(0);
      await expect(page.getByRole("checkbox")).toHaveCount(2);
      await row("Secret manager").press("Space");
      await expect(check("Secret manager")).toBeChecked();
      await search.fill("no matching roles");
      await expect(page.getByText("No roles found")).toBeVisible();
      await expect(page.getByText("5 selected roles")).toBeVisible();
      await search.clear();
      await expect(check("Organization owner")).toBeChecked();
      await expect(check("Secret manager")).toBeChecked();
      await note.fill("For the local review");
      await button("Send Invite").click();
      const receipt = page.getByText(/Preview only\. No email sent\./);
      await expect(receipt).toContainText("2 recipients · 5 roles · Finance Ledger · 7 days");
      await expect(receipt).toContainText("Contractor · SSO required · Manager copied");
      if (width === 1440) {
        await button("Feedback").click();
        const feedback = page.getByRole("textbox", { name: "Feedback note" });
        await feedback.fill("Keep the search");
        await button("Save note").click();
        await expect(button("Feedback")).toBeFocused();
        await button("Feedback").click();
        await expect(feedback).toHaveValue("Keep the search");
        await page.keyboard.press("Escape");
        await button("Save Draft").click();
        await expect(page.getByText("Draft saved in this preview.")).toBeVisible();
        await note.fill("Other");
      }
      await button("Close member invite form").click();
      await expect(button("Resume invitation")).toBeFocused();
      await button(width === 1440 ? "Open saved draft" : "Resume invitation").click();
      await expect(button("Close member invite form")).toBeFocused();
      await expect(note).toHaveValue("For the local review");
      await expect(page.getByText("5 selected roles")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
  test(`Role invite ${primitive} 320px validates recipients and permissions independently`, async ({
    page,
  }) => {
    await openEditor(page, primitive, 320, 9);
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const recipients = page.getByRole("combobox", { name: "Recipients" });
    const send = button("Send Invite");
    await button("Remove ira@bricklane.example").click();
    await send.click();
    await expect(recipients).toBeFocused();
    await expect(page.getByText("Choose at least one directory address.")).toBeVisible();
    await recipients.fill("sam");
    await page.getByRole("option", { name: "sam@bricklane.example" }).click();
    await recipients.press("Escape");
    await expect(button("Remove sam@bricklane.example")).toBeVisible();
    await page.getByRole("treeitem", { name: "View only roles" }).click();
    for (const name of ["Developer", "Finance analyst", "Workspace viewer"]) {
      const row = page.getByRole("treeitem", { name, exact: true });
      await row.press("Enter");
      await expect(row).toHaveAttribute("aria-checked", "false");
    }
    await send.click();
    await expect(page.getByRole("textbox", { name: "Find Roles" })).toBeFocused();
    await expect(page.getByText("Select at least one available role.")).toBeVisible();
    await page.getByRole("checkbox", { name: "Audit viewer" }).click();
    await send.click();
    await expect(page.getByText(/Preview only\. No email sent\./)).toContainText(
      "1 recipient · 1 role · Global Operations",
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  });
}
