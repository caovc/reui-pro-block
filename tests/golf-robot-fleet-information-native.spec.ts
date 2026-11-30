import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ actionTimeout: 5000, deviceScaleFactor: 1, trace: "on" });

const statuses = ["All", "Working", "Ready", "Charging", "Down"];
const kinds = ["Closed", "Ground under repair", "Cart path only", "Marked hazard"];
async function ledger(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem("bricklane.golf-robot-fleet.v1")!));
}
async function open(page: Page, route: string, primitive: string, style: string, width: number) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  await page.goto(
    (primitive === "base" ? "/base/" : "/") +
      "#/template-preview/golf-robot-fleet/" +
      route +
      "?" +
      new URLSearchParams({ preset: JSON.stringify({ primitive, style, mode: "dark" }) }),
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const main = page.locator(`[data-golf-operations="${route}"]`);
  await expect(main).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return main;
}
async function expose(locator: Locator, info: TestInfo, name: string, interactive = false) {
  await locator.scrollIntoViewIfNeeded();
  await expect(locator).toBeVisible();
  await expect(locator).toBeInViewport();
  const proof = await locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    return {
      text: element.textContent,
      rect: rect.toJSON(),
      hit: hit !== null && element.contains(hit),
    };
  });
  await info.attach(name, { body: JSON.stringify(proof), contentType: "application/json" });
  if (interactive) expect(proof.hit).toBe(true);
}
async function counts(main: Locator, expected: Record<string, number>) {
  const filters = main.getByRole("group", { name: "Robot status", exact: true });
  for (const status of statuses) {
    const option = filters.getByRole("button", { name: status, exact: true });
    await expect(option.locator(".golf-ops-choice-count")).toHaveText(String(expected[status]));
    await expect(option).toHaveAccessibleDescription(`${expected[status]} robots`);
  }
  return filters;
}
for (const primitive of ["radix", "base"])
  for (const style of ["nova"])
    for (const width of [390, 1440]) {
      test(`Golf information ${primitive} ${style} ${width} keeps search counts, discrete battery values and charging undo`, async ({
        page,
      }, info) => {
        const faults: string[] = [];
        page.on("pageerror", (error) => faults.push(error.message));
        const main = await open(page, "robots", primitive, style, width);
        const before = await ledger(page);
        const expected = Object.fromEntries(
          statuses.map((status) => [
            status,
            status === "All"
              ? before.robots.length
              : before.robots.filter((robot: { status: string }) => robot.status === status).length,
          ]),
        );
        const filters = await counts(main, expected);
        for (const status of statuses)
          await expose(
            filters.getByRole("button", { name: status, exact: true }),
            info,
            `count-${status}`,
            true,
          );
        await filters.getByRole("button", { name: "Down", exact: true }).click();
        await expect(main.locator(".golf-ops-robot-card")).toHaveCount(expected.Down);
        await filters.getByRole("button", { name: "All", exact: true }).click();
        const first = before.robots[0];
        const search = main.getByRole("textbox", { name: "Search robots", exact: true });
        await search.fill(first.name);
        await expect(main.locator(".golf-ops-robot-card")).toHaveCount(1);
        await counts(
          main,
          Object.fromEntries(
            statuses.map((status) => [status, status === "All" || status === first.status ? 1 : 0]),
          ),
        );
        await page.screenshot({ path: info.outputPath("search-counts.png") });
        await search.fill("No such fleet robot");
        await counts(main, Object.fromEntries(statuses.map((status) => [status, 0])));
        await expect(main.locator(".golf-ops-robot-card")).toHaveCount(0);
        await search.clear();
        await counts(main, expected);
        const battery = main.getByRole("progressbar", {
          name: `${first.name} battery`,
          exact: true,
        });
        await expect(battery).toHaveAttribute("aria-valuenow", String(first.battery));
        await expect(battery.locator(".golf-ops-battery-value")).toHaveText(`${first.battery}%`);
        await expose(battery.locator(".golf-ops-battery-value"), info, "exact-battery-number");
        const cells = battery.locator(".golf-ops-battery-segment");
        await expect(cells).toHaveCount(6);
        await expect(battery.locator('.golf-ops-battery-segment[data-filled="true"]')).toHaveCount(
          Math.floor((first.battery * 6) / 100),
        );
        const geometry = await battery.evaluate((root) => {
          const box = (selector: string) =>
            root.querySelector(selector)!.getBoundingClientRect().toJSON();
          return {
            shape: box(".golf-ops-battery-shape"),
            segments: [...root.querySelectorAll(".golf-ops-battery-segment")].map((e) =>
              e.getBoundingClientRect().toJSON(),
            ),
            cap: box(".golf-ops-battery-cap"),
            gap: getComputedStyle(root.querySelector(".golf-ops-battery-segments")!).gap,
            color: getComputedStyle(root.querySelector('[data-filled="true"]')!).backgroundColor,
          };
        });
        await info.attach("six-cell-battery-geometry", {
          body: JSON.stringify(geometry),
          contentType: "application/json",
        });
        expect(geometry.shape.width).toBe(36);
        expect(geometry.shape.height).toBe(12);
        expect(geometry.gap).toBe("2px");
        expect(geometry.cap.width).toBe(2);
        expect(geometry.cap.height).toBeCloseTo(4.8, 1);
        expect(geometry.color).toBe("rgb(200, 244, 70)");
        for (const cell of geometry.segments) {
          expect(cell.width).toBeCloseTo(22 / 6, 1);
          expect(cell.height).toBe(12);
        }
        expect(await ledger(page)).toEqual(before);
        const ready = before.robots.find((robot: { status: string }) => robot.status === "Ready");
        await main.locator(".golf-ops-robot-card").filter({ hasText: ready.name }).click();
        await main.getByRole("button", { name: "Send to charging", exact: true }).click();
        await main.getByRole("link", { name: "Robots", exact: true }).click();
        await counts(main, {
          ...expected,
          Ready: expected.Ready - 1,
          Charging: expected.Charging + 1,
        });
        await page.getByRole("button", { name: "Undo club change", exact: true }).click();
        await counts(main, expected);
        expect(await ledger(page)).toEqual(before);
        await page.screenshot({ path: info.outputPath("fleet-counts-and-battery.png") });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        expect(faults).toEqual([]);
      });

      test(`Golf information ${primitive} ${style} ${width} exposes four course keys and preserves closure and pin editing`, async ({
        page,
      }, info) => {
        const faults: string[] = [];
        page.on("pageerror", (error) => faults.push(error.message));
        const main = await open(page, "course", primitive, style, width);
        const before = await ledger(page);
        const legend = main.getByRole("list", { name: "Course status legend", exact: true });
        await expect(legend.getByRole("listitem")).toHaveCount(4);
        for (const kind of kinds)
          await expose(legend.getByText(kind, { exact: true }), info, `legend-${kind}`);
        const geometry = await legend.evaluate((root) => ({
          rect: root.getBoundingClientRect().toJSON(),
          items: [...root.querySelectorAll(".golf-ops-course-key")].map((e) => ({
            text: e.textContent,
            rect: e.getBoundingClientRect().toJSON(),
          })),
        }));
        await info.attach("four-key-layout", {
          body: JSON.stringify(geometry),
          contentType: "application/json",
        });
        if (style === "nova") expect(geometry.rect.height).toBe(width === 390 ? 48 : 32);
        await page.screenshot({ path: info.outputPath("four-course-keys.png") });
        for (const kind of kinds) {
          await main.getByRole("button", { name: "Add closure", exact: true }).click();
          const dialog = page.getByRole("dialog", { name: "Closure or hazard", exact: true });
          await dialog.getByRole("combobox", { name: "Kind", exact: true }).click();
          await page.getByRole("option", { name: kind, exact: true }).click();
          await dialog.getByRole("textbox", { name: "Hole", exact: true }).fill("2");
          await dialog.getByRole("textbox", { name: "Where", exact: true }).fill("Back of green");
          await dialog.getByRole("textbox", { name: "Until", exact: true }).fill("End of today");
          await dialog
            .getByRole("textbox", { name: "Note for the starter", exact: true })
            .fill("Native closure check; use the marked relief area.");
          await dialog.getByRole("button", { name: "Save changes", exact: true }).click();
          await expect(dialog).toHaveCount(0);
          const marker = main.getByRole("button", { name: /^Hole 2 pin,/ });
          await expect(marker).toHaveAttribute("data-course-status", kind);
          await expect(marker).toHaveAccessibleDescription(`${kind}: Back of green`);
          const swatch = legend.locator(`.golf-ops-course-swatch[data-course-status="${kind}"]`);
          const expectedColor = await swatch.evaluate((e) => getComputedStyle(e).backgroundColor);
          await expect
            .poll(() => marker.evaluate((e) => getComputedStyle(e).backgroundColor))
            .toBe(expectedColor);
          await marker.click();
          const pin = page.getByRole("dialog", { name: "Move hole 2 pin", exact: true });
          await expect(pin).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(pin).toHaveCount(0);
          await expect(marker).toBeFocused();
          await main.getByRole("button", { name: "Undo club change", exact: true }).click();
          expect(await ledger(page)).toEqual(before);
        }
        await page.screenshot({ path: info.outputPath("closure-and-pin-restored.png") });
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        expect(faults).toEqual([]);
      });
    }
