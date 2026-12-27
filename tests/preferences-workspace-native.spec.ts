import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    test(`Workspace settings maintain local publishing and draft access ${primitive} ${width}px`, async ({
      page,
    }) => {
      await openPreference(page, primitive, width, "settings", 15);
      const button = (name: string) => page.getByRole("button", { name, exact: true });
      const panel = page.getByRole("dialog");
      const semantic = page.getByRole("switch", { name: "Enable AI semantic search" });
      await expect(page.getByRole("switch", { checked: true })).toHaveCount(4);
      await semantic.press("Space");
      await expect(semantic).not.toBeChecked();

      const edit = button("Edit subdomain");
      await edit.click();
      const subdomain = panel.getByRole("textbox", { name: "Subdomain" });
      await subdomain.fill("-demo");
      await button("Save changes").click();
      await expect(subdomain).toHaveAttribute("aria-invalid", "true");
      await subdomain.fill(" Studio-5 ");
      await subdomain.press("Enter");
      await expect(edit).toBeFocused();
      const publishing = page.getByRole("region", { name: "Publishing" });
      await expect(publishing.getByText("studio-5", { exact: true })).toBeVisible();

      if (width !== 320) {
        const connect = button("Connect domain");
        await connect.click();
        const host = panel.getByRole("textbox", { name: "Custom domain" });
        await host.fill("https://notes.example");
        await button("Save changes").click();
        await expect(host).toHaveAttribute("aria-invalid", "true");
        await host.fill("Notes.Example");
        await button("Save changes").click();
        await expect(publishing.getByText("notes.example", { exact: true })).toBeVisible();
        await button("Edit domain").click();
        await expect(host).toHaveValue("notes.example");
        await button("Disconnect").click();
        await expect(connect).toBeFocused();
      }

      const defaults = button("Change default");
      await defaults.click();
      const dropdown = panel.getByRole("combobox", { name: "Default content" });
      await dropdown.click();
      await page.getByRole("option", { name: "Documentation" }).click();
      await button("Save changes").click();
      await expect(defaults).toBeFocused();
      await expect(publishing.getByText("Documentation", { exact: true })).toBeVisible();

      const more = page.getByRole("button", { name: /^9 more:/ });
      await more.click();
      await expect(page.getByText("Remy Wood", { exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(more).toBeFocused();

      const team = button("Manage members");
      await team.click();
      const choice = panel.getByRole("combobox", { name: "Nora Vale access" });
      await choice.click();
      await page.getByRole("option", { name: "No access" }).click();
      await button("Save members").click();
      await expect(team).toBeFocused();
      await expect(page.getByText("11 members", { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: /^8 more:/ })).toBeVisible();
      await team.click();
      await expect(choice).toHaveText("No access");
      await button("Reset access").click();
      await expect(choice).toHaveText("Editor");
      await button("Cancel").click();
      await expect(team).toBeFocused();
      await expect(page.getByText("11 members", { exact: true })).toBeVisible();
      await expect(semantic).not.toBeChecked();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    });
  }
}
