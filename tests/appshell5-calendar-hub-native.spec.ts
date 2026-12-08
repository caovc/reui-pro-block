import { expect, test, type Locator, type Page } from "@playwright/test";

async function openHub(page: Page, primitive: string, width: number) {
  await page.setViewportSize({ width, height: 844 });
  const preset = JSON.stringify({ primitive, style: "nova", mode: "light" });
  const query = new URLSearchParams({ preset });
  const entry = primitive === "base" ? "/base/" : "/";
  await page.goto(`${entry}#/preview/application/app-shell/app-shell-5?${query}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  const hub = page.locator('[data-shell-variant="5"]');
  await expect(
    hub.locator(".shell-secondary").getByRole("heading", { name: "Calendars" }),
  ).toBeVisible();
  return hub;
}

async function createEvent(page: Page, trigger: Locator, name: string, date?: string) {
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "New event", exact: true });
  await dialog.getByRole("textbox", { name: "Event title", exact: true }).fill(name);
  if (date) await dialog.getByLabel("Date", { exact: true }).fill(date);
  await dialog.getByLabel("Time", { exact: true }).fill("10:30");
  await dialog.getByRole("button", { name: "Create event", exact: true }).click();
  await expect(dialog).toBeHidden();
}

for (const primitive of ["radix", "base"]) {
  for (const width of [390, 1440]) {
    test(`Calendar Hub ${primitive} ${width} search opens the real panel and returns focus`, async ({
      page,
    }) => {
      const hub = await openHub(page, primitive, width);
      const rail = hub.locator(".shell-icon-rail");
      const panel = hub.locator(".shell-secondary");
      const search = rail.getByRole("button", { name: "Search workspace", exact: true });
      if (width === 1440) {
        await panel.getByRole("button", { name: "Collapse sidebar", exact: true }).click();
        await expect(hub).toHaveAttribute("data-panel-hidden", "true");
      }

      for (const name of ["Contacts", "Schedule", "Notifications", "Calendars"]) {
        if (width === 1440) await search.press("Control+k");
        else await search.click();
        const dialog = page.getByRole("dialog", { name: "Search", exact: true });
        const input = dialog.getByRole("combobox", { name: "Search workspace routes" });
        await expect(input).toBeFocused();
        await input.fill(name);
        await expect(dialog.getByRole("option", { name, exact: true })).toBeVisible();
        await input.press("Enter");
        await expect(dialog).toBeHidden();
        await expect(search).toBeFocused();
        await expect(hub).toHaveAttribute("data-panel-hidden", "false");
        if (name === "Notifications") {
          await expect(panel.getByRole("button", { name: "Mark all as read" })).toBeVisible();
        } else {
          await expect(panel.getByRole("heading", { name, exact: true })).toBeVisible();
        }
      }
    });

    test(`Calendar Hub ${primitive} ${width} keeps contacts and events after switching panes`, async ({
      page,
    }) => {
      const hub = await openHub(page, primitive, width);
      const rail = hub.locator(".shell-icon-rail");
      const panel = hub.locator(".shell-secondary");
      const switchTo = (name: string) => rail.getByRole("button", { name, exact: true }).click();
      const newEvent = panel.getByRole("button", { name: "New Event", exact: true });

      await switchTo("Schedule");
      await createEvent(page, newEvent, "Team prep");
      await expect(panel.getByRole("button", { name: /Team prep.*10:30/ })).toBeVisible();

      await switchTo("Contacts");
      await panel.getByRole("button", { name: "Add contact", exact: true }).click();
      const contactDialog = page.getByRole("dialog", { name: "Add contact", exact: true });
      await contactDialog.getByRole("textbox", { name: "Name", exact: true }).fill("Morgan Hale");
      await contactDialog.getByRole("button", { name: "Create", exact: true }).click();
      await expect(contactDialog).toBeHidden();
      await expect(panel.getByText("Morgan Hale", { exact: true })).toBeVisible();

      await switchTo("Schedule");
      await expect(panel.getByRole("button", { name: /Team prep.*10:30/ })).toBeVisible();

      await switchTo("Calendars");
      await createEvent(page, newEvent, "Planning workshop", "2026-06-18");
      await switchTo("Contacts");
      await expect(panel.getByText("Morgan Hale", { exact: true })).toBeVisible();
      await expect(panel.getByText("9 contacts", { exact: true })).toBeVisible();
      await switchTo("Calendars");
      await expect(panel.getByRole("button", { name: /Planning workshop.*10:30/ })).toBeVisible();

      if (width === 1440) {
        const headerEvent = hub
          .locator(".shell-header")
          .getByRole("button", { name: "New Event", exact: true });
        await createEvent(page, headerEvent, "Release review");
      }
      await switchTo("Schedule");
      const workshopDate = panel.locator("section").filter({ hasText: "June 18, 2026" });
      await expect(
        workshopDate.getByRole("button", { name: /Planning workshop.*10:30/ }),
      ).toBeVisible();
      if (width === 1440) {
        await expect(panel.getByRole("button", { name: /Release review.*10:30/ })).toBeVisible();
      }
    });
  }
}
