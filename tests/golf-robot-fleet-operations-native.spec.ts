import { expect, test, type Page, type TestInfo } from "@playwright/test";
const mount = "#/template-preview/golf-robot-fleet";
async function snapshot(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1")!));
}
async function open(page: Page, root: string, path: string, width: number, foundation: string) {
  const style = width === 390 ? "sera" : "nova";
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const preset = new URLSearchParams({
    preset: JSON.stringify({ primitive: foundation, style, mode: "dark" }),
  });
  await page.goto(`${root}?style=${style}${mount}/${path}?${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const main = page.locator(".golf-ops");
  await expect(main).toBeVisible();
  return main;
}
async function picture(page: Page, info: TestInfo, name: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    page.viewportSize()!.width,
  );
  await info.attach(name, { body: await page.screenshot(), contentType: "image/png" });
}
async function editorContrast(page: Page) {
  return page
    .getByRole("dialog")
    .getByRole("textbox", { name: "Item name", exact: true })
    .evaluate((element) => {
      const rgba = (value: string) => {
        const values = value.match(/[\d.]+/g)?.map(Number) ?? [];
        return [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0, values[3] ?? 1];
      };
      let fill = [0, 0, 0, 0];
      for (let node: Element | null = element; node; node = node.parentElement) {
        const bg = rgba(getComputedStyle(node).backgroundColor);
        const alpha = fill[3] + bg[3] * (1 - fill[3]);
        if (alpha)
          fill = [
            ...fill
              .slice(0, 3)
              .map((value, index) => (value * fill[3] + bg[index] * bg[3] * (1 - fill[3])) / alpha),
            alpha,
          ];
        if (alpha >= 0.999) break;
      }
      const luminance = (color: number[]) =>
        color
          .slice(0, 3)
          .map((value) => {
            const channel = value / 255;
            return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
          })
          .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
      const foreground = luminance(rgba(getComputedStyle(element).color));
      const background = luminance(fill);
      return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
    });
}
for (const [foundation, root] of [
  ["radix", "/"],
  ["base", "/base/"],
] as const)
  for (const width of [1440, 390]) {
    test(`Golf requests ${foundation} ${width} enforce handover ID, charge once, undo atomically and manage the menu`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const main = await open(page, root, "requests", width, foundation);
      await expect(main.getByRole("heading", { name: "Requests", exact: true })).toBeVisible();
      await expect(main.locator(".golf-ops-point")).toHaveCount(6);
      await picture(page, info, "requests-live");
      const before = await snapshot(page);
      await main.getByRole("button", { name: "Expand JD-5201", exact: true }).click();
      await expect(main.locator(".golf-ops-request-expanded")).toContainText("ID at handover");
      await main
        .locator(".golf-ops-request-expanded")
        .getByRole("link", { name: "Open request details", exact: true })
        .click();
      await expect(page).toHaveURL(/\/requests\/JD-5201/);
      await main.getByRole("button", { name: "Accept request", exact: true }).click();
      await main.getByRole("button", { name: "Dispatch ready robot", exact: true }).click();
      let data = await snapshot(page);
      expect(data.requests[0]).toMatchObject({ status: "On the way", idChecked: false });
      const dispatched = structuredClone(data);
      await main.getByRole("button", { name: "Mark delivered", exact: true }).click();
      await expect(main.getByRole("alert")).toContainText("Verify the member's ID");
      expect(await snapshot(page)).toEqual(dispatched);
      await main.getByRole("button", { name: "Confirm ID checked", exact: true }).click();
      await main.getByRole("button", { name: "Mark delivered", exact: true }).click();
      data = await snapshot(page);
      expect(data.requests[0]).toMatchObject({ status: "Delivered", handedOver: true });
      expect(
        data.club.accountEntries.filter((entry: { id: string }) => entry.id === "JD-5201"),
      ).toHaveLength(1);
      await picture(page, info, "request-handed-over");
      for (const status of ["On the way", "On the way", "Preparing", "New"]) {
        await main.getByRole("button", { name: "Undo club change", exact: true }).click();
        await expect.poll(async () => (await snapshot(page)).requests[0].status).toBe(status);
      }
      expect(await snapshot(page)).toEqual(before);
      await main.getByRole("link", { name: "Requests", exact: true }).click();
      await main.getByRole("tab", { name: "History", exact: true }).click();
      await expect(
        main
          .getByRole("region", { name: "Request history", exact: true })
          .locator(".golf-ops-linked-row"),
      ).toHaveCount(20);
      await main.getByRole("button", { name: "Show 20 more", exact: true }).click();
      await expect(
        main
          .getByRole("region", { name: "Request history", exact: true })
          .locator(".golf-ops-linked-row"),
      ).toHaveCount(40);
      await picture(page, info, "request-history");
      await main.getByRole("tab", { name: "Menu", exact: true }).click();
      await main.getByRole("button", { name: "Add item", exact: true }).click();
      const dialog = page.getByRole("dialog", { name: "Add item", exact: true });
      await dialog
        .getByRole("textbox", { name: "Item name", exact: true })
        .fill("Juniper mint cooler");
      await dialog.getByRole("textbox", { name: "Price ($)", exact: true }).fill("2.5");
      await dialog.getByRole("checkbox", { name: "Halfway lodge", exact: true }).click();
      expect(await editorContrast(page)).toBeGreaterThanOrEqual(4.5);
      await picture(page, info, "menu-item-editor");
      await dialog.getByRole("button", { name: "Save item", exact: true }).click();
      await expect(dialog).toHaveCount(0);
      expect((await snapshot(page)).operations.menu.at(-1)).toMatchObject({
        name: "Juniper mint cooler",
        priceCents: 250,
        points: ["Halfway lodge"],
      });
      await main
        .getByRole("switch", { name: "Juniper mint cooler on the menu", exact: true })
        .click();
      expect((await snapshot(page)).operations.menu.at(-1).available).toBe(false);
      await page.reload();
      await expect(main.getByRole("heading", { name: "Requests", exact: true })).toBeVisible();
      await main.getByRole("tab", { name: "Menu", exact: true }).click();
      await expect(
        main.getByRole("switch", { name: "Juniper mint cooler on the menu", exact: true }),
      ).not.toBeChecked();
      expect(errors).toEqual([]);
    });
    test(`Golf robots ${foundation} ${width} filter the real fleet, reserve the first station bay and undo repair`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const main = await open(page, root, "robots", width, foundation);
      await expect(main.locator(".golf-ops-robot-card")).toHaveCount(54);
      await picture(page, info, "fleet");
      await main.getByRole("button", { name: "Down", exact: true }).click();
      await expect(main.locator(".golf-ops-robot-card")).toHaveCount(2);
      await main.getByRole("button", { name: "All", exact: true }).click();
      const before = await snapshot(page);
      await main.locator(".golf-ops-robot-card").filter({ hasText: "Citrus" }).click();
      await expect(main.getByRole("heading", { name: "Citrus", exact: true })).toBeVisible();
      await main.getByRole("button", { name: "Send to charging", exact: true }).click();
      let data = await snapshot(page);
      const citrus = data.robots.find((r: { name: string }) => r.name === "Citrus");
      expect(citrus.status).toBe("Charging");
      const first = Array.from({ length: 6 }, (_, i) => i + 1).find(
        (bay) => !before.robots.some((r: { bay: number | null }) => r.bay === bay),
      );
      expect(citrus.bay).toBe(first);
      await main.getByRole("button", { name: "Release from bay", exact: true }).click();
      await main.getByRole("button", { name: "Undo club change", exact: true }).click();
      await main.getByRole("button", { name: "Undo club change", exact: true }).click();
      expect(await snapshot(page)).toEqual(before);
      await main.getByRole("link", { name: "Robots", exact: true }).click();
      await main.getByRole("tab", { name: "Charging", exact: true }).click();
      await expect(main.locator(".golf-ops-bay")).toHaveCount(26);
      await picture(page, info, "charging-stations");
      await main.getByRole("tab", { name: "Health", exact: true }).click();
      await expect(main.locator(".golf-ops-care-list article")).toHaveCount(7);
      await picture(page, info, "fleet-health");
      await main
        .locator(".golf-ops-care-list article")
        .filter({ hasText: "Dunelet" })
        .getByRole("link", { name: "Open", exact: true })
        .click();
      await main.getByRole("tab", { name: "Overview", exact: true }).click();
      await main.getByRole("button", { name: "Put back in service", exact: true }).click();
      const repair = page.getByRole("dialog", {
        name: "Record repair and return to service",
        exact: true,
      });
      await repair
        .getByRole("textbox", { name: "Repair and test", exact: true })
        .fill("Cleared the track and tested both drive motors off the green.");
      await repair.getByRole("button", { name: "Record repair", exact: true }).click();
      await expect(repair).toHaveCount(0);
      data = await snapshot(page);
      expect(data.robots.find((r: { name: string }) => r.name === "Dunelet").status).toBe("Ready");
      expect(data.holes[13].condition).toBe("Open");
      await main.getByRole("button", { name: "Undo club change", exact: true }).click();
      expect(
        (await snapshot(page)).robots.find((r: { name: string }) => r.name === "Dunelet").status,
      ).toBe("Down");
      expect(errors).toEqual([]);
    });
    test(`Golf course ${foundation} ${width} keeps pin, closures, grounds and maintenance changes in one undoable ledger`, async ({
      page,
    }, info) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      const main = await open(page, root, "course", width, foundation);
      await expect(main.locator(".golf-ops-course-map > button")).toHaveCount(18);
      for (const marker of await main.locator(".golf-ops-course-map > button").all()) {
        const box = await marker.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.width).toBeLessThanOrEqual(26);
        expect(box!.height).toBeLessThanOrEqual(26);
        expect(
          await marker.evaluate((element) => {
            const rect = element.getBoundingClientRect();
            return element.contains(
              document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
            );
          }),
        ).toBe(true);
      }
      for (const pin of await main.locator(".golf-ops-pin-grid > button").all()) {
        expect(
          await pin.evaluate((element) => element.scrollWidth - element.clientWidth),
        ).toBeLessThanOrEqual(0.5);
      }
      const before = await snapshot(page);
      await picture(page, info, "course-today");
      await main.getByRole("button", { name: "Move hole 1 pin", exact: true }).click();
      const pin = page.getByRole("dialog", { name: "Move hole 1 pin", exact: true });
      await pin.getByRole("textbox", { name: "Paces on", exact: true }).fill("9");
      await pin.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(pin).toHaveCount(0);
      expect((await snapshot(page)).operations.pins[0].paces).toBe(9);
      await main.getByRole("button", { name: "Undo club change", exact: true }).click();
      expect(await snapshot(page)).toEqual(before);
      await main.getByRole("button", { name: "Add closure", exact: true }).click();
      const closure = page.getByRole("dialog", { name: "Closure or hazard", exact: true });
      await closure.getByRole("textbox", { name: "Hole", exact: true }).fill("2");
      await closure.getByRole("textbox", { name: "Where", exact: true }).fill("Back of green");
      await closure
        .getByRole("textbox", { name: "Note for the starter", exact: true })
        .fill("Irrigation repair; take nearest relief.");
      await closure.getByRole("button", { name: "Save changes", exact: true }).click();
      await expect(closure).toHaveCount(0);
      expect((await snapshot(page)).holes[1].condition).toBe("Ground under repair");
      await main.getByRole("button", { name: "Undo club change", exact: true }).click();
      expect(await snapshot(page)).toEqual(before);
      await main.getByRole("tab", { name: "Grounds", exact: true }).click();
      await expect(main.locator('[data-slot="gantt"]')).toBeVisible();
      await picture(page, info, "grounds-day-plan");
      await main.getByRole("button", { name: "Resume job", exact: true }).click();
      await expect(main.getByRole("alert")).toContainText("Repair this robot");
      expect(await snapshot(page)).toEqual(before);
      await main.getByRole("tab", { name: "Maintenance", exact: true }).click();
      await picture(page, info, "maintenance");
      await main.getByRole("button", { name: "Start JD-M412", exact: true }).click();
      expect(
        (await snapshot(page)).operations.workOrders.find((w: { id: string }) => w.id === "JD-M412")
          .status,
      ).toBe("In progress");
      await main.getByRole("button", { name: "Close JD-M412", exact: true }).click();
      const work = page.getByRole("dialog", { name: "Close work order", exact: true });
      await work.getByRole("button", { name: "Close work order", exact: true }).click();
      await expect(work.getByRole("alert")).toContainText("repair and test");
      await page.keyboard.press("Escape");
      await expect(work).toHaveCount(0);
      await main.getByRole("button", { name: "Undo club change", exact: true }).click();
      expect(await snapshot(page)).toEqual(before);
      await main.getByRole("tab", { name: "Holes", exact: true }).click();
      await expect(
        main.locator(".golf-ops-holes-grid > section,.golf-ops-holes-grid > div"),
      ).toHaveCount(18);
      await main.getByRole("button", { name: "Front nine", exact: true }).click();
      await expect(main.locator(".golf-ops-holes-grid").getByRole("heading")).toHaveCount(9);
      await picture(page, info, "holes-front-nine");
      expect(errors).toEqual([]);
    });
  }
