import { expect, test } from "@playwright/test";
import { openPreference } from "./application-preferences-helpers";

test.use({ actionTimeout: 5000 });
for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440] as const) {
    test(
      "Webhook Endpoints " +
        primitive +
        " " +
        width +
        "px health, local replay, rotation, edit and restore",
      async ({ page }) => {
        await openPreference(page, primitive, width, "settings", 8);
        const action = (name: string) => page.getByRole("button", { name, exact: true });
        const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
        const row = (name: string) => page.getByRole("listitem", { name, exact: true });
        const toggle = (name: string) =>
          page.getByRole("switch", { name: "Enable " + name, exact: true });
        const menu = async (name: string, choice: string) => {
          await action("Open actions for " + name).click();
          await item(choice).click();
        };
        await expect(page.getByRole("switch")).toHaveCount(5);
        const billing = "Billing Pipeline",
          sub = "Subscription Orchestrator";
        await page.getByRole("button", { name: /Healthy.*Billing Pipeline/ }).hover();
        await expect(page.getByRole("tooltip")).toContainText("subscribed events");
        await action("Copy endpoint URL for " + billing).click();
        await expect(page.getByRole("status")).toContainText(/Copied|Copy manually/);
        await expect(row(sub).getByRole("button", { name: /^Warning/ })).toBeVisible();
        await expect(row(sub)).toContainText("Retrying");
        await toggle(sub).press("Space");
        await expect(row(sub)).toContainText("Paused");
        await toggle(sub).click();
        await expect(row(sub)).toContainText("Retrying");
        const label = await row(sub).getByText("Retrying", { exact: true }).boundingBox();
        const control = await toggle(sub).boundingBox();
        expect(label!.x + label!.width).toBeLessThanOrEqual(control!.x);
        await menu(sub, "Rotate secret");
        await expect(page.getByRole("alertdialog", { name: "Rotate secret?" })).toBeVisible();
        await action("Rotate secret").click();
        await expect(row(sub).getByRole("button", { name: /^Warning/ })).toHaveCount(0);
        await menu(sub, "View deliveries");
        const dialog = page.getByRole("dialog", { name: "View deliveries" });
        await expect(dialog).toContainText("Revision 2");
        await action("Retry locally").click();
        await expect(dialog).toContainText("Just now");
        await action("Done").click();
        await expect(row(sub)).toContainText("Delivering");
        await action("Add Endpoint").click();
        const name = page.getByRole("textbox", { name: "Endpoint name" });
        const url = page.getByRole("textbox", { name: "Endpoint URL" });
        await name.fill("Workspace");
        await url.fill("http://example.org/event");
        await action("Create endpoint").click();
        await expect(page.getByRole("alert")).toContainText("HTTPS");
        await url.fill("https://example.org/event");
        await action("Create endpoint").click();
        await expect(row("Workspace")).toContainText("https://example.org/event");
        await menu("Workspace", "Manage endpoint");
        await name.fill("Workspace activity");
        await action("Save changes").click();
        await menu("Workspace activity", "Remove endpoint");
        await action("Cancel").click();
        await expect(row("Workspace activity")).toBeVisible();
        await menu("Workspace activity", "Remove endpoint");
        await action("Remove endpoint").click();
        await expect(row("Workspace activity")).toHaveCount(0);
        await action("Restore Workspace activity").click();
        await expect(toggle("Workspace activity")).toBeChecked();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(
          0,
        );
      },
    );
  }
}
