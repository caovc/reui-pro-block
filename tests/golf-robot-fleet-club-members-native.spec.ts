import { readFile } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

function observe(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type())) errors.push(message.text());
  });
  return errors;
}
async function dialogPaint(page: Page, info: TestInfo, role: "dialog" | "alertdialog" = "dialog") {
  const dialog = page.getByRole(role);
  const metrics = await dialog.evaluate((element) => {
    const light = (color: string) =>
      color
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map(Number)
        .map((value) => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        })
        .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
    const background = light(getComputedStyle(element).backgroundColor);
    return [
      ...element.querySelectorAll(
        '[data-slot="dialog-title"],[data-slot="alert-dialog-title"],[data-slot="field-label"],input:not([type="radio"]):not([type="hidden"])',
      ),
    ]
      .filter((node) => node.getBoundingClientRect().width > 1)
      .map((node) => {
        const color = getComputedStyle(node).color;
        const foreground = light(color);
        return {
          label: node.textContent || node.id,
          color,
          contrast:
            (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05),
        };
      });
  });
  await info.attach(`${role}-paint`, {
    body: JSON.stringify(metrics, null, 2),
    contentType: "application/json",
  });
  expect(metrics.length).toBeGreaterThan(0);
  for (const metric of metrics)
    expect(metric.contrast, `${metric.label}: ${metric.color}`).toBeGreaterThanOrEqual(4.5);
  await info.attach(`${role}-visible`, { body: await page.screenshot(), contentType: "image/png" });
}
async function addMember(page: Page, name: string, checkPrecision = false) {
  await page.getByRole("button", { name: "Add member", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add member", exact: true });
  await dialog.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await dialog.getByRole("textbox", { name: "Email", exact: true }).fill("morgan.ash@juniper.test");
  await dialog.getByRole("combobox", { name: "Membership", exact: true }).click();
  await page.getByRole("option", { name: "Full", exact: true }).click();
  await expect(dialog.getByRole("textbox", { name: "Handicap index", exact: true })).toHaveValue(
    "",
  );
  if (checkPrecision) {
    await dialog.getByRole("textbox", { name: "Handicap index", exact: true }).fill("12.34");
    await dialog.getByRole("button", { name: "Add member", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "Enter a handicap index to one decimal place, or leave it blank.",
    );
    await dialog.getByRole("textbox", { name: "Handicap index", exact: true }).fill("");
  }
  await dialog.getByRole("button", { name: "Add member", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("textbox", { name: "Search members", exact: true }).fill(name);
}
async function evidence(page: Page, info: TestInfo, errors: string[], name: string, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  expect(errors).toEqual([]);
  await info.attach(name, { body: await page.screenshot(), contentType: "image/png" });
}
function presetRoute(value: string) {
  const url = new URL(value);
  const [path, query = ""] = url.hash.slice(1).split("?");
  const params = new URLSearchParams(query);
  return {
    url: url.href,
    root: url.pathname,
    path,
    preset: JSON.parse(params.get("preset") ?? "null"),
    theme: params.get("theme"),
  };
}

for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  for (const width of [1440, 390]) {
    test(`Golf Members ${foundation} ${width} creates an unknown index, edits the same member and undoes a hold`, async ({
      page,
    }, info) => {
      const errors = observe(page);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      const preset = { primitive: foundation, style: "nova", mode: "dark" };
      const query = new URLSearchParams({ preset: JSON.stringify(preset), theme: "dark" });
      const membersPath = "/template-preview/golf-robot-fleet/members";
      const checkRoute = async (path: string, stage: string) => {
        const route = presetRoute(page.url());
        await info.attach(`member-route-${stage}`, {
          body: JSON.stringify(route, null, 2),
          contentType: "application/json",
        });
        expect(route.root).toBe(root);
        expect(route.path).toBe(path);
        expect(route.preset).toMatchObject(preset);
        expect(route.theme).toBe("dark");
        await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      };
      await page.goto(`${root}#${membersPath}?${query}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      await expect(page.getByRole("heading", { name: "Members", exact: true })).toBeVisible();
      await checkRoute(membersPath, "roster");
      const add = page.getByRole("button", { name: "Add member", exact: true });
      await add.click();
      await dialogPaint(page, info);
      await page.getByRole("dialog").getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(add).toBeFocused();
      await addMember(page, "Morgan Ash", true);
      const row = page
        .getByRole("row")
        .filter({ has: page.getByRole("link", { name: /Morgan Ash/ }) });
      await expect(row).toContainText("Active");
      const profile = row.getByRole("link", { name: /Morgan Ash/ });
      const target = presetRoute(new URL((await profile.getAttribute("href"))!, page.url()).href);
      expect(target.path).toMatch(
        /^\/template-preview\/golf-robot-fleet\/members\/golf-member-[^/?]+$/,
      );
      expect(target.root).toBe(root);
      expect(target.preset).toMatchObject(preset);
      expect(target.theme).toBe("dark");
      await profile.click();
      await expect(
        page.getByRole("heading", { name: "Morgan Ash", exact: true }).first(),
      ).toBeVisible();
      await checkRoute(target.path, "profile");
      await expect(page.getByText("Index not recorded", { exact: true })).toBeVisible();
      await expect(
        page.getByRole("link", { name: "Back to members", exact: true }),
      ).toBeInViewport();
      await page.getByRole("button", { name: "Edit member", exact: true }).click();
      const edit = page.getByRole("dialog", { name: "Edit Morgan Ash", exact: true });
      await edit.getByRole("textbox", { name: "Name", exact: true }).fill("Morgan Ashwood");
      await edit.getByRole("textbox", { name: "Handicap index", exact: true }).fill("12.3");
      await edit.getByRole("textbox", { name: "Locker", exact: true }).fill("c031");
      await edit.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Morgan Ashwood", exact: true }).first(),
      ).toBeVisible();
      await expect(page.getByText("C031", { exact: true })).toBeVisible();
      await page.getByRole("link", { name: "Back to members", exact: true }).click();
      await checkRoute(membersPath, "back");
      await page
        .getByRole("textbox", { name: "Search members", exact: true })
        .fill("Morgan Ashwood");
      await page.getByRole("button", { name: "Actions for Morgan Ashwood", exact: true }).click();
      await page.getByRole("menuitem", { name: "Put on hold", exact: true }).click();
      await expect(page.getByRole("row").filter({ hasText: "Morgan Ashwood" })).toContainText(
        "On hold",
      );
      await page.getByRole("button", { name: "Undo club change", exact: true }).click();
      await expect(page.getByRole("row").filter({ hasText: "Morgan Ashwood" })).toContainText(
        "Active",
      );
      await page.reload();
      await page
        .getByRole("textbox", { name: "Search members", exact: true })
        .fill("Morgan Ashwood");
      await expect(page.getByRole("row").filter({ hasText: "Morgan Ashwood" })).toContainText(
        "C031",
      );
      await checkRoute(membersPath, "reload");
      await evidence(page, info, errors, "member-saved-and-reloaded", width);
    });

    test(`Golf Members ${foundation} ${width} records exact cents and exports a reconciled member statement`, async ({
      page,
    }, info) => {
      const errors = observe(page);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/members");
      await page.getByRole("tab", { name: "Accounts", exact: true }).click();
      await page.getByRole("textbox", { name: "Search members", exact: true }).fill("Amara Quinn");
      const row = page.getByRole("row").filter({ hasText: "Amara Quinn" });
      await expect(row).toContainText("$124");
      await row
        .getByRole("button", { name: "Actions for Amara Quinn's account", exact: true })
        .click();
      await page.getByRole("menuitem", { name: "Record payment", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Record payment", exact: true });
      await dialogPaint(page, info);
      await dialog.getByRole("textbox", { name: "Amount", exact: true }).fill("abc");
      await dialog.getByRole("button", { name: "Record payment", exact: true }).click();
      await expect(dialog.getByRole("alert")).toHaveText("Enter an amount in dollars and cents.");
      await expect(dialog).not.toContainText("NaN");
      await dialog.getByRole("textbox", { name: "Amount", exact: true }).fill("24.50");
      await dialog
        .getByRole("radiogroup", { name: "Paid by", exact: true })
        .getByText("Check", { exact: true })
        .click();
      await dialog.getByRole("button", { name: "Record payment", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(row).toContainText("$99.50");
      await row.getByRole("link", { name: /Amara Quinn/ }).click();
      await page.getByRole("tab", { name: "Account", exact: true }).click();
      await expect(page.getByText("Check payment", { exact: true })).toBeVisible();
      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: "Export statement", exact: true }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toBe("juniper-member-1407-statement.csv");
      const downloaded = await download.path();
      const csv = await readFile(downloaded!, "utf8");
      expect(csv).toContain('"Amara Quinn"');
      expect(csv).toContain('"Check payment"');
      expect(csv).toContain('"24.50","99.50"');
      await expect(
        page.getByRole("status").filter({ hasText: "Statement exported for Amara Quinn." }),
      ).toBeVisible();
      await evidence(page, info, errors, "member-account-payment", width);
    });

    test(`Golf Members ${foundation} ${width} filters native roster rows and derives five membership groups`, async ({
      page,
    }, info) => {
      const errors = observe(page);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/members");
      await expect(page.locator("[data-slot='data-grid'] .golf-member-grid")).toHaveCount(1);
      await expect(page.getByRole("button", { name: /^Actions for/ }).first()).toBeInViewport();
      await page.getByRole("button", { name: "Tier: All tiers", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Senior", exact: true }).click();
      await expect(page.locator(".golf-member-grid tbody tr")).toHaveCount(12);
      await page
        .getByRole("textbox", { name: "Search members", exact: true })
        .fill("no matching person");
      await expect(
        page.getByText("No members match these filters.", { exact: true }),
      ).toBeVisible();
      await page.getByRole("tab", { name: "Memberships", exact: true }).click();
      await expect(page.locator(".golf-member-tier-list .golf-club-card")).toHaveCount(5);
      await expect(
        page.getByRole("progressbar", { name: "Full membership occupancy", exact: true }),
      ).toHaveAttribute("aria-valuenow", "75");
      await evidence(page, info, errors, "membership-occupancy", width);
    });

    test(`Golf Members ${foundation} ${width} removes only an unused member and keeps a linked member with feedback`, async ({
      page,
    }, info) => {
      const errors = observe(page);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/members");
      await addMember(page, "Morgan Ash");
      await page.getByRole("button", { name: "Actions for Morgan Ash", exact: true }).click();
      await page.getByRole("menuitem", { name: "Remove member", exact: true }).click();
      const confirm = page.getByRole("alertdialog", { name: "Remove Morgan Ash?", exact: true });
      await confirm.getByRole("button", { name: "Remove member", exact: true }).click();
      await expect(confirm).toHaveCount(0);
      await expect(
        page.getByText("No members match these filters.", { exact: true }),
      ).toBeVisible();
      await page.getByRole("textbox", { name: "Search members", exact: true }).fill("Rowan Hale");
      await page.getByRole("button", { name: "Actions for Rowan Hale", exact: true }).click();
      await page.getByRole("menuitem", { name: "Remove member", exact: true }).click();
      const protectedMember = page.getByRole("alertdialog", {
        name: "Remove Rowan Hale?",
        exact: true,
      });
      await dialogPaint(page, info, "alertdialog");
      await protectedMember.getByRole("button", { name: "Remove member", exact: true }).click();
      await expect(protectedMember.getByRole("alert")).toContainText("club activity");
      await protectedMember.getByRole("button", { name: "Keep member", exact: true }).click();
      await expect(
        page.getByRole("button", { name: "Actions for Rowan Hale", exact: true }),
      ).toBeFocused();
      await evidence(page, info, errors, "member-removal-protected", width);
    });
  }
}
