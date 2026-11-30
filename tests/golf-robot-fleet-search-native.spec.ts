import { expect, test, type Page, type Locator } from "@playwright/test";
type Setup = { foundation: string; width: number; mount: string };
const mounts =
  process.env.GOLF_SEARCH_ALL_MOUNTS === "1"
    ? [
        ["standalone", ""],
        ["templates", "/templates/golf-robot-fleet"],
        ["preview", "/template-preview/golf-robot-fleet"],
      ]
    : [["preview", "/template-preview/golf-robot-fleet"]];
async function openSearch(page: Page, { foundation, width, mount }: Setup) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const preset = JSON.stringify({
    primitive: foundation,
    style: width === 390 ? "sera" : "nova",
    mode: "light",
  });
  const query = new URLSearchParams({ preset, theme: "emerald" });
  await page.goto(`${foundation === "base" ? "/base/" : "/"}#${mount}/dashboard?${query}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", foundation);
  await expect(page.locator("html")).toHaveAttribute(
    "data-ui-style",
    width === 390 ? "sera" : "nova",
  );
  await expect
    .poll(() => page.evaluate(() => !!localStorage.getItem("bricklane.golf-robot-fleet.v1")))
    .toBe(true);
  const before = await page.evaluate(() => localStorage.getItem("bricklane.golf-robot-fleet.v1"));
  if (width === 390)
    await page
      .getByRole("button", { name: "Search members, tee times, robots", exact: true })
      .tap();
  else await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog", { name: "Search the club", exact: true });
  return { dialog, input: dialog.getByRole("combobox"), before: before!, preset, errors };
}
async function selectOption(dialog: Locator, input: Locator, option: Locator, width: number) {
  await expect(option).toBeVisible();
  if (width === 390) await option.tap();
  else {
    const count = await dialog.getByRole("option").count();
    for (let step = 0; step <= count; step++) {
      if ((await option.getAttribute("aria-selected")) === "true") break;
      await input.press("ArrowDown");
    }
    await expect(option).toHaveAttribute("aria-selected", "true");
    await input.press("Enter");
  }
}
async function retained(page: Page, preset: string, before: string) {
  const query = await page.evaluate(() => {
    const query = new URL(location.hash.slice(1), "https://bricklane.local").searchParams;
    return { preset: query.get("preset"), theme: query.get("theme") };
  });
  expect(query).toEqual({ preset, theme: "emerald" });
  expect(await page.evaluate(() => localStorage.getItem("bricklane.golf-robot-fleet.v1"))).toBe(
    before,
  );
}
for (const foundation of ["radix", "base"])
  for (const width of [1440, 390])
    test.describe(`${foundation} ${width}`, () => {
      test.use({
        viewport: { width, height: width === 390 ? 844 : 1000 },
        hasTouch: width === 390,
      });
      for (const [mountName, mount] of mounts) {
        test(`member search ${mountName} keeps its stable member, mount and preset`, async ({
          page,
        }, info) => {
          const setup = await openSearch(page, { foundation, width, mount });
          await setup.input.fill("Faye Ashford");
          const option = setup.dialog.getByRole("option", { name: /^Faye Ashford/ });
          await expect(option).toBeVisible();
          await info.attach("member-search-results", {
            body: await page.screenshot(),
            contentType: "image/png",
          });
          await selectOption(setup.dialog, setup.input, option, width);
          await expect(page).toHaveURL(new RegExp(`#${mount}/members/golf-member-41\\?`));
          await expect(
            page.getByRole("heading", { name: "Faye Ashford", exact: true, level: 1 }),
          ).toBeVisible();
          await retained(page, setup.preset, setup.before);
          expect(setup.errors).toEqual([]);
          await info.attach("real-member-profile", {
            body: await page.screenshot(),
            contentType: "image/png",
          });
        });
        test(`tee search ${mountName} finds the actual upcoming group and opens its real page`, async ({
          page,
        }, info) => {
          const setup = await openSearch(page, { foundation, width, mount });
          await setup.input.fill("7:04");
          await expect(setup.dialog.getByRole("option")).toHaveCount(0);
          await expect(setup.dialog).toContainText("No club records found.");
          await setup.input.fill("3:20");
          const option = setup.dialog.getByRole("option", { name: /^3:20 PM,/ });
          await expect(option).toBeVisible();
          const book = JSON.parse(setup.before);
          const tee = book.teeTimes.find((time: { minute: number }) => time.minute === 920);
          await expect(option).toContainText(tee.member);
          await expect(option).toContainText(`${tee.players} playing ${tee.holes} holes`);
          await info.attach("tee-search-results", {
            body: await page.screenshot(),
            contentType: "image/png",
          });
          await selectOption(setup.dialog, setup.input, option, width);
          await expect(page).toHaveURL(new RegExp(`#${mount}/tee-sheet\\?`));
          const main = page.locator('[data-golf-club-page="tee-sheet"]');
          await expect(main.getByRole("heading", { name: "Tee sheet", exact: true })).toBeVisible();
          const group = main.locator(`[data-tee-id="${tee.id}"]`);
          // The public result navigates to /tee-sheet without a row fragment.
          // Verify the real group remains reachable in the mobile scroll region.
          await group.scrollIntoViewIfNeeded();
          await expect(group).toBeInViewport();
          await expect(group).toContainText(tee.member);
          await retained(page, setup.preset, setup.before);
          expect(setup.errors).toEqual([]);
          await info.attach("real-tee-group", {
            body: await page.screenshot(),
            contentType: "image/png",
          });
        });
      }
    });
