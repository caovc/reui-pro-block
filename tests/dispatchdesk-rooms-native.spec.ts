import { expect, test, type Locator, type Page } from "@playwright/test";
import { openSolution } from "./application-solutions-helpers";

function desk(page: Page) {
  const button = (name: string, scope: Page | Locator = page) =>
    scope.getByRole("button", { name, exact: true });
  const sheet = (name: string) => page.getByRole("dialog", { name, exact: true });
  const area = (name: string) => page.getByRole("region", { name, exact: true });
  const menu = (name: string) => page.getByRole("menuitem", { name, exact: true });
  const group = (name: string) => page.getByLabel(name, { exact: true });
  const row = (guest: string) =>
    page.getByRole("row").filter({ has: button("View stay for " + guest) });
  const chooseRoom = async (room: string) => {
    await page.getByRole("combobox", { name: "Room", exact: true }).click();
    await page.getByRole("option", { name: new RegExp("^" + room + " ·") }).click();
  };
  const checkFit = async (scope: Locator) => {
    await expect(scope).toBeVisible();
    await expect.poll(() => scope.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  };
  const notice = (message: string) => page.getByRole("status").filter({ hasText: message });
  return { button, sheet, area, menu, group, row, chooseRoom, checkFit, notice };
}

async function drawSample(page: Page, pad: Locator) {
  await pad.scrollIntoViewIfNeeded();
  const box = await pad.boundingBox();
  if (!box) throw Error("Missing signature pad");
  const x = box.x + box.width / 4;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    await page.mouse.move(x + 16, y + 16, { steps: 6 });
    await page.mouse.move(x + 56, y - 20, { steps: 9 });
  } finally {
    await page.mouse.up();
  }
}

for (const primitive of ["base", "radix"] as const) {
  for (const width of [320, 390, 1440]) {
    const screen = primitive + " " + width + "px";
    test(
      "Reservation reports, navigation, keyboard move and maintenance " + screen,
      async ({ page }) => {
        await openSolution(page, primitive, width, "bookings", 4);
        const { area, button, menu, sheet, chooseRoom, checkFit, notice } = desk(page);
        const board = area("Room Board");
        await checkFit(board);
        await expect(area("Occupancy")).toContainText("85.7%");
        await expect(area("ADR")).toContainText("€3,111 room revenue tonight");
        await button("Occupancy options").press("Enter");
        await page.getByRole("menuitemradio", { name: "Same night last week" }).click();
        await expect(area("Occupancy")).toContainText("Against same night last week");
        await button("Occupancy options").click();
        await page.getByRole("menuitemradio", { name: "7 nights" }).click();
        await expect(area("Occupancy").getByText("18 Oct", { exact: true })).toBeVisible();
        await expect(area("ADR").getByText("15 Oct", { exact: true })).toBeVisible();
        await button("Select view", board).click();
        await menu("Month").click();
        await expect(button("Select view", board)).toContainText("Month");
        await button("Select view", board).click();
        await menu("Week").click();
        await button("Next", board).press("Enter");
        await expect(button("Board date, Wed 28 Oct", board)).toBeVisible();
        await button("Today", board).click();
        await expect(button("Board date, Wed 21 Oct", board)).toBeVisible();
        const search = board.getByRole("textbox", { name: "Search rooms and guests" });
        await search.fill("no matches");
        await expect(board.getByText("No rooms match these filters.")).toBeVisible();
        await search.fill("Rae Lind");
        const stay = board.getByRole("button", { name: /^Rae Lind, Confirmed, room 304/ });
        await expect(stay).toBeVisible();
        const label = await stay.getAttribute("aria-label");
        expect(label).toBeTruthy();
        await stay.press("Alt+ArrowRight");
        await expect(notice("Stay moved · Rae Lind · 304")).toBeVisible();
        await expect(area("Arrivals")).toContainText("0 of 8 checked in");
        await expect(stay).not.toHaveAttribute("aria-label", label!);
        await button("Undo").click();
        await expect(stay).toHaveAttribute("aria-label", label!);
        await search.clear();
        await button("Block Room", board).click();
        const block = sheet("Block Room");
        await checkFit(block);
        await button("Block Room", block).click();
        await expect(block.getByRole("alert")).toHaveText("Pick a room.");
        await chooseRoom("303");
        await button("Increase Nights", block).click();
        await expect(block).toContainText("2 nights off sale");
        await block.getByRole("textbox", { name: "Reason" }).fill("Paint repair");
        await button("Block Room", block).click();
        await expect(block).toBeHidden();
        await expect(area("Occupancy")).toContainText("12 of 13 rooms sold tonight");
        await button("Dismiss notice").click();
        await search.fill("Paint repair");
        await board
          .getByRole("button", { name: /^Paint repair, Maintenance block/ })
          .press("Enter");
        await button("Release Room", sheet("Paint repair")).click();
        await button("Release Room", sheet("Release Room?")).click();
        await expect(area("Occupancy")).toContainText("12 of 14 rooms sold tonight");
        await checkFit(board);
      },
    );

    test(
      "Guest folio, timeline, registration strokes and checked-out rooms " + screen,
      async ({ page }) => {
        await openSolution(page, primitive, width, "bookings", 4);
        const { area, button, sheet, group, row, checkFit, notice } = desk(page);
        await checkFit(area("Guest Worklist"));
        await button("View stay for Rae Lind").press("Enter");
        const guest = sheet("Rae Lind");
        await expect(guest).toContainText("Room 304, Courtyard Double, 3 nights");
        await checkFit(guest);
        await guest.getByRole("tab", { name: /^Folio/ }).click();
        await expect(guest.getByRole("tabpanel")).toContainText("€543");
        await expect(guest.getByRole("tabpanel")).toContainText("Parking");
        await guest.getByRole("tab", { name: "Timeline" }).click();
        await expect(guest.getByRole("tabpanel")).toContainText("Reservation created");
        await button("Check In", guest).click();
        const card = sheet("Registration Card");
        const pad = card.getByRole("application", { name: "Signature pad" });
        const confirm = button("Check In", card);
        await checkFit(card);
        await expect(confirm).toBeDisabled();
        await drawSample(page, pad);
        await expect(confirm).toBeEnabled();
        await button("Undo", card).click();
        await expect(pad).toBeFocused();
        await expect(confirm).toBeDisabled();
        await pad.press("Control+Shift+z");
        await expect(confirm).toBeEnabled();
        await button("Clear signature", card).click();
        await expect(confirm).toBeDisabled();
        await drawSample(page, pad);
        await confirm.click();
        await expect(card).toBeHidden();
        await expect(guest).toBeHidden();
        await expect(notice("Check In · Rae Lind · 304")).toBeVisible();
        await expect(area("Arrivals")).toContainText("1 of 9 checked in");
        await expect(row("Rae Lind")).toContainText("Checked in");
        await button("Dismiss notice").click();
        await group("Departures 6").click();
        await button("Check Out", row("Ami Park")).click();
        await button("Check Out", sheet("Check Out?")).click();
        await expect(row("Ami Park")).toContainText("Checked out");
        await expect(area("Departures")).toContainText("1 of 6 checked out");
        await button("Undo").click();
        await expect(button("Check Out", row("Ami Park"))).toBeVisible();
        await expect(area("Departures")).toContainText("0 of 6 checked out");
      },
    );

    test(
      "Reservation validation, rate plans, guest search, edit and cancellation " + screen,
      async ({ page }) => {
        await openSolution(page, primitive, width, "bookings", 4);
        const { area, button, sheet, group, menu, row, chooseRoom, checkFit } = desk(page);
        await button("Reserve Room").press("Enter");
        const form = sheet("Reserve Room");
        await expect(form.getByRole("combobox", { name: "Profile" })).toBeVisible();
        await group("New Guest").click();
        await form.getByRole("textbox", { name: "Full Name" }).fill("River Park");
        await form.getByRole("textbox", { name: "Email" }).fill("river@example.test");
        await chooseRoom("203");
        await button("Increase Adults", form).click();
        await button("Increase Children", form).click();
        await button("Reserve", form).click();
        await expect(form.getByRole("alert")).toContainText("sleeps 2 guests");
        await button("Decrease Children", form).click();
        await button("Increase Nights", form).click();
        await form.getByRole("combobox", { name: "Rate Plan" }).click();
        await page.getByRole("option", { name: "Corporate", exact: true }).click();
        await expect(form).toContainText("2 nights, €298");
        await form.getByRole("textbox", { name: "Desk note" }).fill("Garden side");
        await checkFit(form);
        await button("Reserve", form).click();
        await expect(form).toBeHidden();
        await expect(button("Reserve Room")).toBeFocused();
        await expect(area("Arrivals")).toContainText("0 of 10 checked in");
        await expect(area("Occupancy")).toContainText("13 of 14 rooms sold tonight");
        await button("Dismiss notice").click();
        const search = page.getByRole("textbox", { name: "Search arrivals" });
        await search.fill("River");
        await expect(row("River Park")).toContainText("Due €298");
        await button("Actions for River Park").click();
        await menu("Edit Stay").click();
        const edit = sheet("Edit Stay");
        await expect(edit.getByRole("textbox", { name: "Desk note" })).toHaveValue("Garden side");
        await button("Decrease Nights", edit).click();
        await button("Save changes", edit).click();
        await expect(row("River Park")).toContainText("Due €149");
        await button("Dismiss notice").click();
        await button("Actions for River Park").click();
        await menu("Cancel Stay").click();
        await button("Cancel Stay", sheet("Cancel Stay?")).click();
        await expect(row("River Park")).toHaveCount(0);
        await expect(area("Occupancy")).toContainText("12 of 14 rooms sold tonight");
        await button("Undo").click();
        await expect(row("River Park")).toContainText("Due €149");
        await checkFit(area("Guest Worklist"));
      },
    );
  }

  test(
    "Drag an arrival by one night and restore its room and worklist " + primitive,
    async ({ page }) => {
      await openSolution(page, primitive, 1440, "bookings", 4);
      const { area, button, notice, row } = desk(page);
      const board = area("Room Board");
      await board.getByRole("textbox", { name: "Search rooms and guests" }).fill("Alex Wen");
      const bar = board.getByRole("button", { name: /^Alex Wen, Confirmed, room 202/ });
      await expect(bar).toBeVisible();
      const original = await bar.getAttribute("aria-label");
      expect(original).toBeTruthy();
      await bar.scrollIntoViewIfNeeded();
      const rect = await bar.boundingBox();
      if (!rect) throw Error("Missing single-night room assignment");
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      try {
        await page.mouse.move(x - rect.width, y, { steps: 14 });
        await expect(bar).toHaveAttribute("data-dragging", "true");
      } finally {
        await page.mouse.up();
      }
      await expect(notice("Stay moved · Alex Wen · 202")).toBeVisible();
      await expect(bar).not.toHaveAttribute("aria-label", original!);
      await expect(row("Alex Wen")).toHaveCount(0);
      await expect(area("Occupancy")).toContainText("11 of 14 rooms sold tonight");
      await button("Undo").press("Enter");
      await expect(row("Alex Wen")).toContainText("21 Oct – 22 Oct");
      await expect(bar).toHaveAttribute("aria-label", original!);
      await expect(area("Occupancy")).toContainText("12 of 14 rooms sold tonight");
    },
  );
}
