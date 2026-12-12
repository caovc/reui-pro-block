import { expect, test, type Page, type TestInfo, type Locator } from "@playwright/test";

const runtimeErrors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  runtimeErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
});
test.afterEach(async ({ page }) => {
  expect(runtimeErrors.get(page)).toEqual([]);
});

const mount = "#/template-preview/golf-robot-fleet";
async function open(
  page: Page,
  root: string,
  route: string,
  foundation: string,
  width: number,
  style: string,
) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive: foundation, style, mode: "light" }),
  });
  await page.goto(`${root}${mount}/${route}?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const main = page.locator(`[data-golf-admin="${route}"]`);
  await expect(
    main.getByRole("heading", { name: route[0].toUpperCase() + route.slice(1), exact: true }),
  ).toBeVisible();
  return main;
}
async function memberHref(link: Locator, foundation: string, style: string) {
  const href = await link.getAttribute("href");
  expect(href).toBeTruthy();
  const url = new URL(href!.replace(/^#/, ""), "https://bricklane.local");
  expect(url.pathname).toMatch(/^\/template-preview\/golf-robot-fleet\/members\/golf-member-\d+$/);
  expect(JSON.parse(url.searchParams.get("preset")!)).toEqual({
    primitive: foundation,
    style,
    mode: "light",
  });
}
async function picture(page: Page, info: TestInfo, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
  await info.attach(name, { body: await page.screenshot(), contentType: "image/png" });
}
for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const style of ["nova", "sera"]) {
    for (const width of [1440, 390]) {
      test(`Golf Admin ${foundation} ${style} ${width} records gross strokes, posts cards and undoes both real changes`, async ({
        page,
      }, info) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const main = await open(page, root, "events", foundation, width, style);
        const table = main.locator(".golf-admin-leaderboard");
        await expect(table.locator("tbody tr")).toHaveCount(28);
        await picture(page, info, "events-initial");
        const record = main.getByRole("button", { name: "Record hole 18", exact: true });
        await record.click();
        const dialog = page.getByRole("dialog", { name: /^Hole 18,/ });
        await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(record).toBeFocused();
        await record.click();
        const inputs = dialog.getByRole("textbox", { name: /^Gross strokes for/ });
        await expect(inputs).toHaveCount(4);
        for (const input of await inputs.all()) await input.fill("5");
        await picture(page, info, "event-score-editor");
        await dialog.getByRole("button", { name: "Save scores", exact: true }).click();
        await expect(dialog).toHaveCount(0);
        await expect(main.getByRole("status")).toHaveText("Hole 18 scores saved.");
        await expect(
          main.locator(".golf-admin-groups article").filter({ hasText: "Cards in" }),
        ).toHaveCount(2);
        await page.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect(
          main.getByRole("button", { name: "Record hole 18", exact: true }),
        ).toBeVisible();
        await expect(
          main.locator(".golf-admin-groups article").filter({ hasText: "Cards in" }),
        ).toHaveCount(1);
        await main.getByRole("button", { name: "Post scores", exact: true }).click();
        await expect(
          main.locator(".golf-admin-groups article").filter({ hasText: "Posted" }),
        ).toHaveCount(1);
        await page.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect(
          main.locator(".golf-admin-groups article").filter({ hasText: "Posted" }),
        ).toHaveCount(0);
        const player = table.getByRole("button", { name: /^Scorecard for/ }).first();
        await player.click();
        const card = page.getByRole("dialog", { name: /^Scorecard/ });
        await expect(card.locator("tbody tr")).toHaveCount(18);
        await memberHref(
          card.getByRole("link", { name: "Open member", exact: true }),
          foundation,
          style,
        );
        await page.keyboard.press("Escape");
        await expect(player).toBeFocused();
        await picture(page, info, "events-restored");
        expect(errors).toEqual([]);
      });

      test(`Golf Admin ${foundation} ${style} ${width} plans a nine-hole event with a real member field and team results`, async ({
        page,
      }, info) => {
        const main = await open(page, root, "events", foundation, width, style);
        await main.getByRole("tab", { name: "Upcoming", exact: true }).click();
        await expect(main.locator(".golf-admin-event-row")).toHaveCount(8);
        const create = main.getByRole("button", { name: "New event", exact: true });
        await create.click();
        const dialog = page.getByRole("dialog", { name: "New event", exact: true });
        await dialog
          .getByRole("textbox", { name: "Name", exact: true })
          .fill("Juniper Back Nine Open");
        await dialog.getByRole("combobox", { name: "Holes", exact: true }).click();
        await page.getByRole("option", { name: "Back nine", exact: true }).click();
        await dialog.getByRole("combobox", { name: "Tee interval", exact: true }).click();
        await page.getByRole("option", { name: "10 minutes", exact: true }).click();
        const fee = dialog.getByRole("textbox", { name: "Entry fee, USD", exact: true });
        await fee.fill("12.34");
        await fee.press("Tab");
        await dialog.getByRole("button", { name: "Create event", exact: true }).click();
        await expect(dialog).toHaveCount(0);
        await expect(create).toBeFocused();
        const event = main.getByRole("link", {
          name: "Open field for Juniper Back Nine Open",
          exact: true,
        });
        await expect(event).toContainText("$12.34");
        const editEvent = main.getByRole("button", {
          name: "Edit Juniper Back Nine Open",
          exact: true,
        });
        await editEvent.click();
        const editor = page.getByRole("dialog", { name: "Juniper Back Nine Open", exact: true });
        await expect(editor.getByRole("combobox", { name: "Holes", exact: true })).toContainText(
          "Back nine",
        );
        await editor.getByRole("button", { name: "Add member", exact: true }).click();
        await expect(editor.locator(".golf-admin-field-members a")).toHaveCount(1);
        await memberHref(editor.locator(".golf-admin-field-members a"), foundation, style);
        await editor.getByRole("button", { name: "Cancel", exact: true }).click();
        await editEvent.click();
        await expect(editor.locator(".golf-admin-field-members a")).toHaveCount(1);
        await editor.getByRole("button", { name: "Cancel", exact: true }).click();
        await main.getByRole("tab", { name: "Results", exact: true }).click();
        await expect(main.locator(".golf-admin-event-row")).toHaveCount(8);
        await main.getByRole("button", { name: "Pairs and teams", exact: true }).click();
        await expect(main.locator(".golf-admin-event-row")).toHaveCount(3);
        expect(
          (await main.locator(".golf-admin-event-row").allTextContents()).every((text) =>
            text.includes(" / "),
          ),
        ).toBe(true);
        await picture(page, info, "events-team-results");
      });

      test(`Golf Admin ${foundation} ${style} ${width} assigns, acknowledges and resolves one alert with shared counts and Undo`, async ({
        page,
      }, info) => {
        const main = await open(page, root, "alerts", foundation, width, style);
        await expect(main.locator(".golf-admin-page-heading p")).toContainText(
          "8 open, 1 critical",
        );
        const alert = main.locator('[data-golf-alert="golf-alert-1"]');
        await expect(alert).toBeVisible();
        await expect(alert.getByText("Critical", { exact: true })).toBeVisible();
        await picture(page, info, "alerts-initial");
        await alert.getByRole("button", { name: /^Assign / }).click();
        const options = page.getByRole("option");
        await expect(options).toHaveCount(20);
        const person = await options.first().locator("strong").innerText();
        await options.first().click();
        await expect(alert.getByRole("button", { name: /^Reassign / })).toContainText(person);
        const actions = alert.getByRole("button", { name: /^Actions for/ });
        await actions.click();
        await expect(
          page.getByRole("menuitem", { name: "Snooze for 30 minutes", exact: true }),
        ).toBeEnabled();
        await page.getByRole("menuitem", { name: "Acknowledge", exact: true }).click();
        await expect(alert).toHaveCount(0);
        await expect(main.locator(".golf-admin-page-heading p")).toContainText(
          "7 open, 0 critical",
        );
        await main.getByRole("tab", { name: "Acknowledged", exact: true }).click();
        await alert.getByRole("button", { name: /^Actions for/ }).click();
        await page.getByRole("menuitem", { name: "Resolve", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "Resolve alert", exact: true });
        await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
        await expect(alert.getByRole("button", { name: /^Actions for/ })).toBeFocused();
        await alert.getByRole("button", { name: /^Actions for/ }).click();
        await page.getByRole("menuitem", { name: "Resolve", exact: true }).click();
        await dialog
          .getByRole("textbox", { name: "How it was handled", exact: true })
          .fill("Duty technician inspected the track and recorded the next repair.");
        await dialog.getByRole("button", { name: "Resolve alert", exact: true }).click();
        await expect(dialog).toHaveCount(0);
        await expect(main.getByRole("tab", { name: "Acknowledged", exact: true })).toBeFocused();
        await main.getByRole("tab", { name: "Resolved", exact: true }).click();
        await expect(alert).toContainText("Duty technician inspected the track");
        if (width === 390) {
          const copy = await alert.locator(".golf-admin-alert-copy").boundingBox();
          expect(copy?.width).toBeGreaterThan(180);
          await expect(alert.locator(".golf-admin-alert-mobile-location")).toContainText(
            "Resolved 3:20 PM",
          );
        }
        await picture(page, info, "alert-resolved");
        await page.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect(alert).toHaveCount(0);
        await main.getByRole("tab", { name: "Acknowledged", exact: true }).click();
        await expect(alert).toContainText(person);
      });

      test(`Golf Admin ${foundation} ${style} ${width} edits a real profile and future course configuration`, async ({
        page,
      }, info) => {
        const main = await open(page, root, "settings", foundation, width, style);
        await picture(page, info, "settings-initial");
        const edit = main.getByRole("button", { name: "Edit club profile", exact: true });
        await edit.click();
        const profile = page.getByRole("dialog", { name: "Edit club profile", exact: true });
        await profile
          .getByRole("textbox", { name: "Club name", exact: true })
          .fill("Juniper Members Club");
        await profile.getByRole("button", { name: "Save profile", exact: true }).click();
        await expect(edit).toBeFocused();
        await expect(main.locator(".golf-admin-profile")).toContainText("Juniper Members Club");
        await page.reload();
        await expect(main.locator(".golf-admin-profile")).toContainText("Juniper Members Club");
        const course = main.getByRole("button", { name: "Edit course setup", exact: true });
        await course.click();
        const dialog = page.getByRole("dialog", { name: "Edit course setup", exact: true });
        await dialog.getByRole("combobox", { name: "Tee interval", exact: true }).click();
        await page.getByRole("option", { name: "10 min", exact: true }).click();
        const fee = dialog.getByRole("textbox", { name: "Guest green fee, USD", exact: true });
        await fee.fill("112.34");
        await fee.press("Tab");
        await dialog.getByRole("button", { name: "Save setup", exact: true }).click();
        await expect(course).toBeFocused();
        await expect(main.locator(".golf-admin-settings-main")).toContainText("$112.34");
        await course.click();
        await expect(
          dialog.getByRole("combobox", { name: "Tee interval", exact: true }),
        ).toContainText("10 min");
        await expect(
          dialog.getByRole("textbox", { name: "Guest green fee, USD", exact: true }),
        ).toHaveValue("112.34");
        await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
        await picture(page, info, "settings-profile-course-saved");
      });

      test(`Golf Admin ${foundation} ${style} ${width} maintains service, staff, connection and notification records`, async ({
        page,
      }, info) => {
        const main = await open(page, root, "settings", foundation, width, style);
        const service = main
          .locator(".golf-admin-service-points article")
          .filter({ hasText: "Club bar" });
        await service.getByRole("button", { name: "Actions for Club bar", exact: true }).click();
        await page.getByRole("menuitem", { name: "Pause orders", exact: true }).click();
        await expect(service).toContainText("Paused");
        await page.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect(service).toContainText("Taking orders");
        await main.getByRole("tab", { name: "Team", exact: true }).click();
        await main.getByRole("button", { name: "Add staff", exact: true }).click();
        const staff = page.getByRole("dialog", { name: "Add staff", exact: true });
        await staff.getByRole("textbox", { name: "Staff name", exact: true }).fill("Casey Juniper");
        await staff
          .getByRole("textbox", { name: "Email", exact: true })
          .fill("casey@juniperdunes.example.com");
        await staff.getByRole("button", { name: "Save staff", exact: true }).click();
        await expect(main.getByText("Casey Juniper", { exact: true }).first()).toBeVisible();
        await main.getByRole("tab", { name: "Integrations", exact: true }).click();
        const settings = main.getByRole("button", { name: /^Settings for/ }).first();
        const title = (await settings.getAttribute("aria-label"))!.replace("Settings for ", "");
        await settings.click();
        const integration = page.getByRole("dialog", { name: title, exact: true });
        const endpoint = integration.getByRole("textbox");
        await endpoint.fill("https://connections.juniperdunes.example.com/local-check");
        await integration.getByRole("button", { name: "Save configuration", exact: true }).click();
        await settings.click();
        await expect(endpoint).toHaveValue(
          "https://connections.juniperdunes.example.com/local-check",
        );
        await integration.getByRole("button", { name: "Cancel", exact: true }).click();
        await main.getByRole("tab", { name: "Notifications", exact: true }).click();
        const rule = main.getByRole("switch", { name: /^Enable / }).first();
        const enabled = await rule.getAttribute("aria-checked");
        await rule.click();
        await expect(rule).toHaveAttribute("aria-checked", enabled === "true" ? "false" : "true");
        await page.reload();
        await main.getByRole("tab", { name: "Notifications", exact: true }).click();
        await expect(rule).toHaveAttribute("aria-checked", enabled === "true" ? "false" : "true");
        await picture(page, info, "settings-notifications-saved");
      });
    }
  }
}
