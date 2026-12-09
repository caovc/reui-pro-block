import { expect, test, type Locator, type Page } from "@playwright/test";

async function openHub(page: Page, primitive: string, width: number, style = "nova") {
  await page.setViewportSize({ width, height: 844 });
  const preset = JSON.stringify({ primitive, style, mode: "light" });
  const query = new URLSearchParams({ preset });
  const entry = primitive === "base" ? "/base/" : "/";
  await page.goto(`${entry}#/preview/application/app-shell/app-shell-5?${query}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const hub = page.locator('[data-shell-variant="5"]');
  await expect(
    hub.locator(".shell-secondary").getByRole("heading", { name: "Calendars" }),
  ).toBeVisible();
  return hub;
}

for (const primitive of ["radix", "base"]) {
  for (const width of [320, 390]) {
    test(`Calendar Hub ${primitive} ${width} keeps New Event tappable during confirmation`, async ({
      page,
    }) => {
      const hub = await openHub(page, primitive, width, "sera");
      const panel = hub.locator(".shell-secondary");
      await hub.getByRole("button", { name: "Schedule", exact: true }).click();
      const newEvent = panel.getByRole("button", { name: "New Event", exact: true });
      await createEvent(page, newEvent, "First session");
      await expect(newEvent).toBeFocused();

      const confirmation = page.locator("[data-sonner-toast]").filter({ hasText: "Event created" });
      await expect(confirmation).toHaveCSS("opacity", "1");
      const confirmationBox = await confirmation.boundingBox();
      const triggerBox = await newEvent.boundingBox();
      const center = await newEvent.evaluate((button) => {
        const rect = button.getBoundingClientRect();
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        const hit = document.elementFromPoint(x, y);
        return { x, y, toastIntercepts: Boolean(hit?.closest("[data-sonner-toast]")) };
      });
      await page.mouse.click(center.x, center.y);

      const dialog = page.getByRole("dialog", { name: "New event", exact: true });
      await expect(
        dialog,
        `The visible toast received the click: ${center.toastIntercepts}`,
      ).toBeVisible();
      await expect(confirmation).toBeVisible();
      expect(confirmationBox!.y + confirmationBox!.height).toBeLessThanOrEqual(triggerBox!.y);
      await dialog.getByLabel("Event title", { exact: true }).fill("Second session");
      await dialog.getByRole("button", { name: "Create event", exact: true }).click();
      await expect(panel.getByRole("button", { name: /First session/ })).toBeVisible();
      await expect(panel.getByRole("button", { name: /Second session/ })).toBeVisible();
      await expect(newEvent).toBeFocused();
    });
  }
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
    test(`Calendar Hub ${primitive} ${width} keeps calendar selection through panel and period changes`, async ({
      page,
    }) => {
      const hub = await openHub(page, primitive, width, width === 390 ? "sera" : "nova");
      const rail = hub.locator(".shell-icon-rail");
      const panel = hub.locator(".shell-secondary");
      const work = panel.getByRole("checkbox", { name: "Toggle Work", exact: true });
      const dots = hub.locator(".shell-header > div:first-child > span > span");
      const calendarColors = () =>
        dots.evaluateAll((items) => items.map((dot) => getComputedStyle(dot).backgroundColor));
      const initialColors = await calendarColors();
      expect(initialColors).toHaveLength(5);

      await expect(work).toBeChecked();
      await work.click();
      await expect(work).not.toBeChecked();
      await expect(dots).toHaveCount(4);

      await rail.getByRole("button", { name: "Schedule", exact: true }).click();
      await expect(panel.getByRole("heading", { name: "Schedule", exact: true })).toBeVisible();
      await rail.getByRole("button", { name: "Calendars", exact: true }).click();
      await expect(work).not.toBeChecked();

      if (width === 1440) {
        await hub.getByRole("button", { name: "Next period", exact: true }).click();
        await expect(hub.getByRole("heading", { name: "July 2026", exact: true })).toBeVisible();
        await expect(work).not.toBeChecked();
        await expect(
          hub.getByRole("img", { name: "Personal, Meetings, Family, Birthdays enabled" }),
        ).toBeVisible();
        expect(await calendarColors()).toEqual(initialColors.slice(1));
      }

      await work.click();
      await expect(work).toBeChecked();
      await expect(dots).toHaveCount(5);
      if (width === 1440) expect(await calendarColors()).toEqual(initialColors);
    });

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
