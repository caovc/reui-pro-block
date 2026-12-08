import { expect, test } from "@playwright/test";

for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const) {
  test(`Golf tee sheet ${foundation} advances departures and undoes a confirmed booking cancellation`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) errors.push(message.text());
    });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(root + "#/template-preview/golf-robot-fleet/tee-sheet");
    const main = page.locator('[data-golf-club-page="tee-sheet"]');
    const group = main.locator('[data-tee-id="golf-tee-67"]');
    await expect(group).toBeVisible();
    for (const action of ["Check in", "Send to tee", "Tee off"]) {
      await group.getByRole("button", { name: action, exact: true }).click();
    }
    await expect(group.locator(".golf-club-tee-status")).toHaveText("On course");
    const cancelled = main.locator('[data-tee-id="golf-tee-66"]');
    const original = await cancelled.locator(".golf-club-group-name").innerText();
    const actions = cancelled.getByRole("button", { name: /^Actions for/ });
    await actions.click();
    await page.getByRole("menuitem", { name: "Cancel booking", exact: true }).click();
    const confirm = page.getByRole("alertdialog", { name: "Cancel this booking?", exact: true });
    await confirm.getByRole("button", { name: "Keep booking", exact: true }).click();
    await expect(actions).toBeFocused();
    await expect(cancelled.locator(".golf-club-group-name")).toHaveText(original, {
      useInnerText: true,
    });
    await actions.click();
    await page.getByRole("menuitem", { name: "Cancel booking", exact: true }).click();
    await confirm.getByRole("button", { name: "Cancel booking", exact: true }).click();
    await expect(confirm).toHaveCount(0);
    await expect(cancelled.locator(".golf-club-group-name")).toHaveText("Not booked");
    await page.getByRole("button", { name: "Undo club change", exact: true }).click();
    await expect(cancelled.locator(".golf-club-group-name")).toHaveText(original, {
      useInnerText: true,
    });
    await expect(cancelled.getByRole("button", { name: "Check in", exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const width of [1440, 390]) {
    test(`Golf tee sheet ${foundation} ${width} stops offering places in a departed group`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/tee-sheet");
      const main = page.locator('[data-golf-club-page="tee-sheet"]');
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      const add = main.getByRole("button", { name: /^Add a player at/ });
      await expect(add).toHaveText("Add a player at 3:28 PM");
      const nextGroup = main.locator('[data-tee-id="golf-tee-64"]');
      const actions = nextGroup.getByRole("button", { name: "Actions for the 3:28 PM tee time" });
      for (const action of ["Send to tee", "Tee off"]) {
        await actions.click();
        await page.getByRole("menuitem", { name: action, exact: true }).click();
      }
      await expect(nextGroup.locator(".golf-club-tee-status")).toHaveText("On course");
      await expect(add).toHaveText("Add a player at 3:44 PM");

      if (width === 1440) {
        await main.getByRole("radio", { name: /^Open places/ }).press("Space");
        await expect(nextGroup).toHaveCount(0);
        await expect(main.locator(".golf-club-tee-group")).toHaveCount(2);
      }
      await expect(
        main.locator(".golf-club-footer").filter({ hasText: "places left to sell" }),
      ).toContainText("5 places left to sell");
      await add.click();
      const dialog = page.getByRole("dialog", { name: "Add a player at 3:44 PM", exact: true });
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(add).toBeFocused();
    });

    test(`Golf tee sheet ${foundation} ${width} adds and removes a real named player with local feedback`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) errors.push(message.text());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/tee-sheet");
      const main = page.locator('[data-golf-club-page="tee-sheet"]');
      await expect(main.getByRole("heading", { name: "Tee sheet", exact: true })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
      const metadata = main.locator(".golf-club-title p");
      const before = Number((await metadata.innerText()).match(/(\d+) golfers/)![1]);
      const add = main.getByRole("button", { name: /^Add a player at/ });
      const groupTime = (await add.innerText()).replace(/^Add a player at /, "");
      const hourText = groupTime.replace(/:\d{2}/, "");
      const hourSummary = main
        .locator(".golf-club-hour")
        .filter({
          has: page.getByText(hourText, { exact: true }),
        })
        .locator("small");
      await expect(hourSummary).toHaveText(/^\d+ tee times?, \d+ golfers?$/);
      const summaryBefore = await hourSummary.innerText();
      const hourlyGolfers = Number(summaryBefore.match(/(\d+) golfers?$/)![1]);
      await add.click();
      const dialog = page.getByRole("dialog", { name: /^Add a player at/ });
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(add).toBeFocused();
      await add.click();
      await dialog
        .getByRole("radiogroup", { name: "Player", exact: true })
        .getByText("Guest", { exact: true })
        .click();
      await dialog.getByRole("textbox", { name: "Guest name", exact: true }).fill("Casey Green");
      // The installed free REUI NumberField exposes a textbox plus native step buttons.
      const handicap = dialog.getByRole("textbox", { name: "Handicap", exact: true });
      await expect(handicap).toHaveValue("18");
      await dialog.getByRole("button", { name: "Increase handicap", exact: true }).click();
      await expect(handicap).toHaveValue("18.1");
      await dialog.getByRole("button", { name: "Decrease handicap", exact: true }).click();
      await expect(handicap).toHaveValue("18");
      await dialog.getByRole("button", { name: "Add player", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(add).toBeFocused();
      await expect(metadata).toContainText(`${before + 1} golfers`);
      await expect(hourSummary).toHaveText(
        summaryBefore.replace(/\d+ golfers?$/, `${hourlyGolfers + 1} golfers`),
      );
      await expect(
        page.getByRole("status").filter({ hasText: "Casey Green added to the group." }),
      ).toBeVisible();
      const group = main
        .locator(".golf-club-tee-group")
        .filter({ has: page.getByText(groupTime, { exact: true }) });
      const expand = group.getByRole("button", { name: /^Show the .* group$/ });
      if (await expand.count()) await expand.click();
      await expect(group.getByText("Casey Green", { exact: true })).toBeVisible();
      const member = group.locator(".golf-club-party a").first();
      await expect(member).toHaveAttribute("href", /\/members\/golf-member-\d+$/);
      await info.attach("named-player", {
        body: await page.screenshot(),
        contentType: "image/png",
      });
      await group.getByRole("button", { name: "Remove Casey Green", exact: true }).click();
      await expect(group.getByText("Casey Green", { exact: true })).toHaveCount(0);
      await expect(metadata).toContainText(`${before} golfers`);
      await expect(hourSummary).toHaveText(summaryBefore);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(errors).toEqual([]);
    });

    test(`Golf tee sheet ${foundation} ${width} filters real groups and books a future tee time`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (["error", "warning"].includes(message.type())) errors.push(message.text());
      });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.goto(root + "#/template-preview/golf-robot-fleet/tee-sheet");
      const main = page.locator('[data-golf-club-page="tee-sheet"]');
      await expect(main.getByRole("heading", { name: "Tee sheet", exact: true })).toBeVisible();
      await main.getByRole("button", { name: "Round: Any", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "9 holes", exact: true }).click();
      const rounds = main.locator(".golf-club-tee-time small");
      expect(await rounds.allTextContents()).toEqual(expect.arrayContaining(["9 holes"]));
      expect(
        (await rounds.allTextContents()).every((text) => text === "9 holes" || text === "Open"),
      ).toBe(true);
      await main.getByRole("button", { name: "Round: 9 holes", exact: true }).click();
      await page.getByRole("menuitemradio", { name: "Any", exact: true }).click();
      await main.getByRole("tab", { name: "On course", exact: true }).click();
      await expect(main.getByRole("heading", { name: "Front nine", exact: true })).toBeVisible();
      await expect(main.getByRole("heading", { name: "Back nine", exact: true })).toBeVisible();
      await expect(main.getByRole("link", { name: /Hole 14/ })).toHaveAttribute(
        "href",
        /\/course\?hole=14$/,
      );
      await main.getByRole("tab", { name: "Week", exact: true }).click();
      const week = main.locator(".golf-club-week-grid");
      await expect(week.locator("tbody tr")).toHaveCount(7);
      // The original club's as-of date is Tuesday, 24 November; Wednesday is tomorrow.
      await week
        .locator("tbody tr")
        .nth(2)
        .getByRole("button", { name: /, book / })
        .first()
        .click();
      const dialog = page.getByRole("dialog", { name: /^Book / });
      await expect(dialog).toBeVisible();
      await expect(dialog).toContainText("tomorrow");
      await dialog.getByRole("combobox", { name: "Booked by", exact: true }).click();
      await page.getByRole("option", { name: "Rowan Hale", exact: true }).click();
      await dialog
        .getByRole("radiogroup", { name: "Players", exact: true })
        .getByText("2", { exact: true })
        .click();
      await dialog
        .getByRole("radiogroup", { name: "Holes", exact: true })
        .getByText("9", { exact: true })
        .click();
      await dialog.getByRole("button", { name: "Book tee time", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      await expect(
        page.getByRole("status").filter({ hasText: "Tee time booked for your group." }),
      ).toBeVisible();
      await expect(week.locator("tbody tr")).toHaveCount(7);
      await info.attach("booked-week", { body: await page.screenshot(), contentType: "image/png" });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(errors).toEqual([]);
    });
  }
}
