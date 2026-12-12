import { expect, test, type Page } from "@playwright/test";

async function openAdmin(page: Page, primitive: "radix" | "base", width: number) {
  const style = width === 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 980 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/profile/profile-2?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  const admin = page.getByRole("region", { name: "Account admin", exact: true });
  await expect(admin.getByRole("heading", { name: "Admin Settings", exact: true })).toBeVisible();
  return admin;
}

for (const primitive of ["radix", "base"] as const) {
  test(`${primitive} 320px Account admin reveals scrolling tabs and workspace domain guidance`, async ({
    page,
  }) => {
    const admin = await openAdmin(page, primitive, 320);
    const navigation = admin.getByRole("region", { name: "Admin settings navigation" });
    const thumb = navigation.locator(
      '[data-slot="scroll-area-scrollbar"][data-orientation="horizontal"] [data-slot="scroll-area-thumb"]',
    );
    const first = admin.getByRole("tab", { name: "General", exact: true });
    const last = admin.getByRole("tab", { name: "Integrations", exact: true });
    await expect(thumb).toBeVisible();
    await first.focus();
    await first.press("End");
    await expect(last).toBeFocused();
    await expect(admin.getByRole("heading", { name: "Connected Tools" })).toBeVisible();
    const viewport = navigation.locator('[data-slot="scroll-area-viewport"]');
    await expect.poll(() => viewport.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    const lastBounds = (await last.boundingBox())!;
    const areaBounds = (await viewport.boundingBox())!;
    expect(lastBounds.x + lastBounds.width).toBeLessThanOrEqual(
      areaBounds.x + areaBounds.width + 1,
    );
    await last.press("Home");
    await expect(first).toBeFocused();
    await expect(admin.getByRole("heading", { name: "Workspace Basics" })).toBeVisible();
    const help = admin.getByRole("button", { name: "About the workspace domain" });
    await help.focus();
    await expect(page.getByRole("tooltip")).toContainText("workspace address");
    await help.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
  for (const width of [390, 1440]) {
    test(`${primitive} ${width}px Account admin saves independent role permissions and profile drafts`, async ({
      page,
    }) => {
      const admin = await openAdmin(page, primitive, width);
      const tab = (name: string) => admin.getByRole("tab", { name, exact: true });
      await expect(admin.getByRole("tab")).toHaveText([
        "General",
        "Profile",
        "Members",
        "Permissions",
        "Notifications",
        "Integrations",
      ]);
      await expect(tab("General")).toHaveAttribute("aria-selected", "true");
      await expect(admin.getByRole("heading", { name: "Workspace Basics" })).toBeVisible();
      await expect(admin.getByRole("heading", { name: "Regional Preferences" })).toBeVisible();
      await expect(admin.getByRole("heading", { name: "Editor Behavior" })).toBeVisible();
      await tab("Profile").click();
      const name = admin.getByRole("textbox", { name: "Full name" });
      const initialName = await name.inputValue();
      await name.fill("Eden Walsh");
      await tab("Profile").focus();
      await tab("Profile").press("ArrowRight");
      await expect(tab("Members")).toBeFocused();
      await tab("Permissions").click();
      const permission = (role: string) =>
        admin.getByRole("checkbox", { name: `${role} can edit workspace settings` });
      await expect(admin.getByRole("heading", { name: "Role Permissions" })).toBeVisible();
      await expect(admin.getByRole("checkbox")).toHaveCount(18);
      const billing = admin
        .getByRole("table", { name: "Approval controls" })
        .getByRole("row", { name: /Review billing changes/ });
      await expect(
        billing.getByRole("checkbox", { name: "Owner can review billing changes" }),
      ).toBeChecked();
      await expect(
        billing.getByRole("checkbox", { name: "Admin can review billing changes" }),
      ).not.toBeChecked();
      await expect(
        admin.getByRole("checkbox", { name: "Editor can approve routing changes" }),
      ).toBeChecked();
      await expect(permission("Owner")).toBeChecked();
      await expect(permission("Admin")).toBeChecked();
      await expect(permission("Editor")).not.toBeChecked();
      await permission("Admin").click();
      await permission("Editor").click();
      await tab("Profile").click();
      await expect(name).toHaveValue("Eden Walsh");
      await tab("Permissions").click();
      await expect(permission("Admin")).not.toBeChecked();
      await expect(permission("Editor")).toBeChecked();
      await expect(permission("Owner")).toBeChecked();
      await expect(
        billing.getByRole("checkbox", { name: "Admin can review billing changes" }),
      ).not.toBeChecked();
      await admin.getByRole("button", { name: "Update", exact: true }).click();
      await permission("Admin").click();
      await admin.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(permission("Admin")).not.toBeChecked();
      await expect(permission("Editor")).toBeChecked();
      await tab("Profile").click();
      await admin.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(name).toHaveValue(initialName);
      await name.fill("Eden Walsh");
      await admin.getByRole("button", { name: "Update", exact: true }).click();
      await page.reload();
      await tab("Profile").click();
      await expect(name).toHaveValue("Eden Walsh");
      await tab("Permissions").click();
      await expect(permission("Admin")).not.toBeChecked();
      await expect(permission("Editor")).toBeChecked();
      await expect(permission("Owner")).toBeChecked();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });

    test(`${primitive} ${width}px Account admin updates members, integrations and notification preferences`, async ({
      page,
    }) => {
      const admin = await openAdmin(page, primitive, width);
      const tab = (name: string) => admin.getByRole("tab", { name, exact: true });
      await tab("Members").click();
      const ivy = admin.getByRole("row").filter({ hasText: "Ivy Chen" });
      await expect(ivy.getByText("Editor", { exact: true })).toBeVisible();
      await ivy.getByRole("button", { name: "Actions for Ivy Chen" }).click();
      await page.getByRole("menuitem", { name: "Make admin" }).click();
      await expect(ivy.getByText("Admin", { exact: true })).toBeVisible();
      await admin.getByRole("button", { name: "Update", exact: true }).click();
      await tab("Notifications").click();
      const digest = admin.getByRole("switch", { name: "Mobile", exact: true });
      await expect(digest).not.toBeChecked();
      await digest.click();
      await tab("Integrations").click();
      const slack = admin.getByRole("group", { name: "Slack", exact: true });
      await expect(slack.getByText("Connected", { exact: true })).toBeVisible();
      await slack.getByRole("button", { name: "Actions for Slack" }).click();
      await page.getByRole("menuitem", { name: "Disconnect" }).click();
      await expect(slack.getByText("Disconnected", { exact: true })).toBeVisible();
      await slack.getByRole("button", { name: "Connect", exact: true }).click();
      await expect(slack.getByText("Connected", { exact: true })).toBeVisible();
      const recap = admin.getByRole("switch", { name: "Daily Recap Post" });
      await expect(recap).not.toBeChecked();
      await recap.click();
      await admin.getByRole("button", { name: "Update", exact: true }).click();
      await tab("Notifications").click();
      await expect(digest).toBeChecked();
      await admin.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(digest).not.toBeChecked();
      await digest.click();
      await admin.getByRole("button", { name: "Update", exact: true }).click();
      await expect(admin.getByRole("status")).toContainText("Notification preferences saved.");
      await page.reload();
      await tab("Notifications").click();
      await expect(digest).toBeChecked();
      await tab("Integrations").click();
      await expect(recap).toBeChecked();
      await tab("Members").click();
      await expect(ivy.getByText("Admin", { exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });

    test(`${primitive} ${width}px Account admin scopes workspace drafts and save actions`, async ({
      page,
    }) => {
      const admin = await openAdmin(page, primitive, width);
      const workspace = admin.getByRole("textbox", { name: "Workspace Name", exact: true });
      const initialWorkspace = await workspace.inputValue();
      await workspace.fill("North Loop Studio");
      await admin.getByRole("button", { name: "Add domain", exact: true }).click();
      await page
        .getByRole("textbox", { name: "Invite domain", exact: true })
        .fill("northloop.example");
      await page.getByRole("button", { name: "Add", exact: true }).click();
      await expect(admin.getByRole("button", { name: "Remove northloop.example" })).toBeVisible();
      await admin.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(workspace).toHaveValue(initialWorkspace);
      await expect(admin.getByRole("button", { name: "Remove northloop.example" })).toHaveCount(0);
      await workspace.fill("North Loop Studio");
      const shortcuts = admin.getByRole("switch", { name: "Markdown Shortcuts" });
      await expect(shortcuts).toBeChecked();
      await shortcuts.click();
      await admin.getByRole("button", { name: "Update", exact: true }).click();
      await page.reload();
      await expect(workspace).toHaveValue("North Loop Studio");
      await expect(shortcuts).not.toBeChecked();
    });
  }
}
