import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const customersPath = "#/template-preview/manifest/customers";
const query = "?qa=manifest-groups&raw=a%20b&raw=a+b";

for (const [foundation, mount] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [390, 1440]) {
    test(`Manifest customer groups ${foundation} ${width} connects the directory, local segments and member export`, async ({
      page,
    }) => {
      const groupsHash = customersPath + "/groups" + query;
      const directoryHash = customersPath + query;
      const localGroup = "Winter preview list";
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(mount + groupsHash);
      await page.locator(".bt-auth").getByRole("button", { name: "Log in", exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      await expect(
        page.getByRole("heading", { name: "Customer groups", exact: true }),
      ).toBeVisible();

      const groups = page.getByRole("region", { name: "Customer groups", exact: true });
      const newsletter = groups.getByRole("row").filter({ hasText: "Newsletter" });
      await expect(newsletter.getByRole("cell").nth(2)).toHaveText("4");
      const create = page.getByRole("button", { name: "New group", exact: true });
      await create.click();
      const sheet = page.getByRole("dialog", { name: "New group", exact: true });
      const name = sheet.getByRole("textbox", { name: "Name", exact: true });
      await expect(name).toBeFocused();
      await name.fill(localGroup);
      await sheet.getByRole("textbox", { name: "Description", exact: true }).fill("Winter season");
      await sheet.getByRole("button", { name: "Create group", exact: true }).click();
      await expect(sheet).toBeHidden();
      await expect(create).toBeFocused();
      await expect(groups.getByRole("row").filter({ hasText: localGroup })).toContainText(
        "Winter season",
      );

      const parent = page
        .getByRole("navigation", { name: "breadcrumb", exact: true })
        .getByRole("link", { name: "Customers", exact: true });
      await expect(parent).toHaveAttribute("href", directoryHash);
      await parent.click();
      const addCustomer = page.getByRole("button", { name: "Add customer", exact: true });
      await addCustomer.click();
      const dialog = page.getByRole("dialog", { name: "Add customer", exact: true });
      await dialog.getByRole("textbox", { name: "Customer name" }).fill("Robin Vale");
      await dialog.getByRole("textbox", { name: "Email address" }).fill("robin@example.com");
      await dialog.getByRole("button", { name: "Save", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("row").filter({ hasText: "robin@example.com" })).toBeVisible();

      if (width === 390) await page.getByRole("button", { name: "Open menu", exact: true }).click();
      const nav = page.locator(".surge-native-navigation:visible");
      await expect(nav.getByRole("button", { name: "Customers", exact: true })).toHaveAttribute(
        "aria-expanded",
        "true",
      );
      const directory = nav.getByRole("link", { name: "All customers", exact: true });
      await expect(directory).toHaveAttribute("aria-current", "page");
      await expect(directory).toHaveAttribute("href", directoryHash);
      const groupsLink = nav.getByRole("link", { name: "Groups", exact: true });
      await expect(groupsLink).toHaveAttribute("href", groupsHash);
      await groupsLink.click();
      if (width === 390) {
        await page.keyboard.press("Escape");
        await expect(nav).toBeHidden();
      }
      await expect(groups.getByRole("row").filter({ hasText: localGroup })).toBeVisible();
      await expect(newsletter.getByRole("cell").nth(2)).toHaveText("5");
      await expect(newsletter).toContainText("$4,697.00");
      await newsletter.getByRole("button", { name: "Actions for Newsletter" }).click();
      const downloaded = page.waitForEvent("download");
      await page.getByRole("menuitem", { name: "Export members", exact: true }).click();
      const download = await downloaded;
      expect(download.suggestedFilename()).toBe("Newsletter-members.csv");
      const csv = await readFile((await download.path())!, "utf8");
      expect(csv.split("\n")).toHaveLength(6);
      expect(csv).toContain('"Robin Vale","robin@example.com","0","$0.00"');
      await page.goBack();
      await expect(addCustomer).toBeVisible();
      await page.goForward();
      await expect(newsletter.getByRole("cell").nth(2)).toHaveText("5");
      await expect(groups.getByRole("row").filter({ hasText: localGroup })).toBeVisible();
    });
  }
}
