import { expect, test, type Page } from "@playwright/test";

async function openBlock(page: Page, primitive: "radix" | "base", width: number, path: string) {
  const style = width <= 390 ? "sera" : "nova";
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive, style, mode: "light" }),
  });
  await page.setViewportSize({ width, height: width <= 390 ? 844 : 1000 });
  await page.goto(
    `${primitive === "base" ? "./base/" : "./"}#/preview/application/${path}?${preset}`,
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(`${primitive} ${width}px Account controls edit, save and reset meeting capture settings`, async ({
      page,
    }) => {
      await openBlock(page, primitive, width, "profile/profile-7");
      const region = page.getByRole("region", { name: "Meeting capture settings" });
      const recording = region.getByRole("combobox", { name: "Capture Mode" });
      await expect(recording).toHaveText("External Meetings");
      await expect(
        region.getByRole("heading", { name: "Meeting Capture", exact: true }),
      ).toBeVisible();
      await expect(region.getByText("Review Ready", { exact: true })).toBeVisible();
      const form = region.locator("form");
      await form.evaluate((element) => {
        element.dataset.submissions = "0";
        element.addEventListener("submit", () => {
          element.dataset.submissions = String(Number(element.dataset.submissions) + 1);
        });
      });
      const choose = async (field: string, option: string) => {
        const trigger = region.getByRole("combobox", { name: field, exact: true });
        await trigger.click();
        await page.getByRole("option", { name: option, exact: true }).click();
        await expect(trigger).toHaveText(option);
      };
      await choose("Capture Mode", "Priority Calls");
      await choose("Consent Notice", "Always Notify");
      await choose("Notes Template", "Support Note");
      const crm = region.getByRole("checkbox", { name: "CRM Note", exact: true });
      await expect(crm).toBeChecked();
      await crm.click();
      await expect(crm).not.toBeChecked();
      if (width === 1440) {
        await expect(
          region.getByText("Priority Calls / Support Note / 2 outputs", { exact: true }),
        ).toBeVisible();
      }
      const prompt = region.getByRole("textbox", { name: "Prompt" });
      if (width === 390) await expect(prompt).toHaveCSS("font-size", "16px");
      const initialPrompt = await prompt.inputValue();
      await prompt.fill("List each decision with its owner.");
      const share = region.getByRole("switch", { name: "Auto Share" });
      const transcript = region.getByRole("switch", { name: "Transcript" });
      await expect(share).toBeChecked();
      await expect(transcript).not.toBeChecked();
      await share.click();
      await transcript.click();
      await expect(share).not.toBeChecked();
      await expect(transcript).toBeChecked();
      await expect(form).toHaveAttribute("data-submissions", "0");
      await region.getByRole("button", { name: "Save Settings", exact: true }).click();
      await expect(region.getByRole("button", { name: "Saving", exact: true })).toBeDisabled();
      await expect(region.getByRole("status")).toHaveText("Saved");
      const notification = page.getByText("Meeting capture settings saved", { exact: true });
      const reset = region.getByRole("button", { name: "Reset", exact: true });
      await expect(notification).toBeVisible();
      if (width === 390) {
        const message = (await notification.boundingBox())!;
        const button = (await reset.boundingBox())!;
        expect(message.y + message.height).toBeLessThan(button.y);
      }
      await expect(form).toHaveAttribute("data-submissions", "1");
      await expect(prompt).toHaveValue("List each decision with its owner.");
      await reset.click();
      await expect(recording).toHaveText("External Meetings");
      await expect(
        region.getByRole("combobox", { name: "Consent Notice", exact: true }),
      ).toHaveText("Host Prompt");
      await expect(region.getByRole("combobox", { name: "Notes Template" })).toHaveText(
        "Customer Summary",
      );
      await expect(crm).toBeChecked();
      await expect(share).toBeChecked();
      await expect(transcript).not.toBeChecked();
      await expect(prompt).toHaveValue(initialPrompt);
      await expect(form).toHaveAttribute("data-submissions", "1");
    });

    test(`${primitive} ${width}px Account controls manage individual Project Manager capabilities`, async ({
      page,
    }) => {
      await openBlock(page, primitive, width, "settings/settings-5");
      const list = page.getByRole("list", { name: "Project Manager capabilities" });
      await expect(
        page.getByRole("heading", { name: "Role Permissions for Project Manager" }),
      ).toBeVisible();
      const cards = list.getByRole("listitem");
      await expect(list.getByRole("switch")).toHaveCount(10);
      const first = (await cards.nth(0).boundingBox())!;
      const second = (await cards.nth(1).boundingBox())!;
      if (width === 390) {
        expect(second.x).toBeCloseTo(first.x, 0);
        expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
      } else {
        expect(second.y).toBeCloseTo(first.y, 0);
        expect(second.x).toBeGreaterThanOrEqual(first.x + first.width);
      }
      const billing = list.getByRole("switch", { name: "Billing Management", exact: true });
      const workspace = list.getByRole("switch", { name: "Workspace Settings", exact: true });
      await expect(billing).not.toBeChecked();
      await billing.press("Space");
      await expect(billing).toBeChecked();
      await expect(workspace).toBeChecked();
      const open = page.getByRole("button", { name: "New permission", exact: true });
      const dialog = page.getByRole("dialog", { name: "New permission", exact: true });
      await open.click();
      const name = dialog.getByRole("textbox", { name: "Permission name" });
      await expect(name).toBeFocused();
      await name.fill("   ");
      const add = dialog.getByRole("button", { name: "Add permission" });
      await expect(add).toBeDisabled();
      await name.fill(" bILLing Management ");
      await add.click();
      await expect(dialog.getByRole("alert")).toContainText("already exists");
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(open).toBeFocused();
      await expect(cards).toHaveCount(10);
      await open.press("Enter");
      await expect(name).toBeFocused();
      await expect(name).toHaveValue("");
      await name.fill("Review releases");
      await dialog
        .getByRole("textbox", { name: "Description" })
        .fill("Approve a release checklist.");
      await add.click();
      await expect(dialog).toBeHidden();
      await expect(open).toBeFocused();
      await expect(cards).toHaveCount(11);
      const custom = list.getByRole("switch", { name: "Review releases" });
      await expect(custom).not.toBeChecked();
      await custom.click();
      await expect(custom).toBeChecked();
      await expect(billing).toBeChecked();
    });
  }

  test(`${primitive} 320px Account controls keep permission names and descriptions readable`, async ({
    page,
  }) => {
    await openBlock(page, primitive, 320, "settings/settings-5");
    const role = page.getByRole("heading", { name: "Role Permissions for Project Manager" });
    const create = page.getByRole("button", { name: "New permission" });
    const list = page.getByRole("list", { name: "Project Manager capabilities" });
    await expect(list.getByRole("switch")).toHaveCount(10);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const heading = (await role.boundingBox())!;
    const action = (await create.boundingBox())!;
    expect(action.y).toBeGreaterThanOrEqual(heading.y + heading.height);
    const clipped = await list
      .locator("[data-slot=item-description]")
      .evaluateAll((descriptions) =>
        descriptions
          .filter((description) => description.scrollHeight > description.clientHeight + 1)
          .map((description) => description.textContent),
      );
    expect(clipped).toEqual([]);
    const billing = list.getByRole("switch", { name: "Billing Management" });
    await billing.click();
    await expect(billing).toBeChecked();
  });
}
