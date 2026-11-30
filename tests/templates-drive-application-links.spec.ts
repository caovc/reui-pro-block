import { expect, test, type Locator, type Page } from "@playwright/test";

const applications = [
  ["Drive", "/drive"],
  ["Workspace", "/settings/workspace"],
  ["Pricing", "/pricing"],
  ["Settings", "/settings"],
] as const;

async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < 100; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

async function enterDrive(page: Page, id: "filebox" | "filespace") {
  if (id === "filebox") {
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
  }
  await expect(page.getByRole("columnheader", { name: /Name/ })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function acceptCopiedRoute(page: Page, id: "filebox" | "filespace", label: string) {
  if (id === "filebox") {
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
  }
  await expect(
    page.locator(".ct-drive-native-applications").getByRole("link", { name: label, exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", /^(radix|base)$/);
}

for (const id of ["filebox", "filespace"] as const) {
  for (const primitive of ["radix", "base"] as const) {
    const root = primitive === "base" ? "/base/" : "/";
    for (const style of ["nova", "sera"] as const) {
      for (const width of [1440, 390]) {
        test(`${id} ${primitive} ${style} ${width}: application links preserve routes and keyboard focus`, async ({
          page,
        }, info) => {
          const errors: string[] = [];
          page.on("pageerror", (error) => errors.push(error.message));
          await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
          const query = `?preset=${encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }))}&nav=a%2Bb%2Fc`;
          const mount = `#/template-preview/${id}`;
          await page.goto(`${root}${mount}${query}`);
          await enterDrive(page, id);
          await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
          const opener = page.getByRole("button", {
            name: "Open application navigation",
            exact: true,
          });
          const drawer = page.getByRole("dialog", {
            name: "Bricklane Drive applications",
            exact: true,
          });
          const rail = width === 390 ? drawer : page.locator(".ct-drive-native-applications");
          const openRail = async () => {
            if (width !== 390) return;
            await tabTo(page, opener);
            await page.keyboard.press("Enter");
            await expect(drawer).toBeVisible();
            await drawer.evaluate((element) =>
              Promise.allSettled(
                element
                  .getAnimations({ subtree: true })
                  .filter(
                    (animation) => animation.effect?.getComputedTiming().iterations !== Infinity,
                  )
                  .map((animation) => animation.finished),
              ),
            );
            await expect.poll(async () => Math.round((await drawer.boundingBox())!.x)).toBe(0);
            await expect.poll(async () => Math.round((await drawer.boundingBox())!.width)).toBe(63);
          };
          const measurements = [];
          for (const [label, path] of applications) {
            await openRail();
            await expect(rail.getByRole("link")).toHaveCount(4);
            const link = rail.getByRole("link", { name: label, exact: true });
            await expect(link).toHaveAttribute("href", `${mount}${path}${query}`);
            expect(await link.getAttribute("role")).toBeNull();
            expect(await link.evaluate((element) => element.tagName)).toBe("A");
            const bounds = await link.boundingBox();
            expect(bounds!.width).toBeGreaterThanOrEqual(30);
            expect(bounds!.height).toBe(32);
            await tabTo(page, link);
            await expect(link).toBeFocused();
            await page.keyboard.press("Enter");
            await expect(page).toHaveURL((url) => url.hash === `${mount}${path}${query}`);
            if (width === 390) {
              await expect(drawer).toBeHidden();
              await expect(opener).toBeFocused();
            } else {
              await expect(link).toBeFocused();
              await expect(link).toHaveAttribute("aria-current", "page");
            }
            measurements.push({ label, href: `${mount}${path}${query}`, bounds });
          }
          await openRail();
          await expect(rail.getByRole("link", { name: "Settings", exact: true })).toHaveAttribute(
            "aria-current",
            "page",
          );
          await info.attach("application-navigation", {
            body: await page.screenshot(),
            contentType: "image/png",
          });
          if (width === 390) {
            await page.keyboard.press("Escape");
            await expect(drawer).toBeHidden();
            await expect(opener).toBeFocused();
          }
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
          await info.attach("application-link-bounds", {
            body: JSON.stringify(measurements, null, 2),
            contentType: "application/json",
          });
          expect(errors).toEqual([]);
        });
      }
    }

    test(`${id} ${primitive}: application links retain native new tabs, copied URLs and modified clicks`, async ({
      page,
      context,
    }, info) => {
      const errors: string[] = [];
      context.on("page", (opened) => {
        opened.on("pageerror", (error) => errors.push(error.message));
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width: 1440, height: 1000 });
      const query = `?preset=${encodeURIComponent(JSON.stringify({ primitive, style: "nova", mode: "light" }))}&nav=a%2Bb%2Fc`;
      const mount = `#/template-preview/${id}`;
      await page.goto(`${root}${mount}${query}`);
      await enterDrive(page, id);
      const original = page.url();
      const rail = page.locator(".ct-drive-native-applications");
      const pricing = rail.getByRole("link", { name: "Pricing", exact: true });
      const copiedURL = new URL((await pricing.getAttribute("href"))!, original).href;
      const middlePending = context.waitForEvent("page");
      await pricing.click({ button: "middle" });
      const middle = await middlePending;
      await expect(middle).toHaveURL(copiedURL);
      await expect(page).toHaveURL(original);
      await acceptCopiedRoute(middle, id, "Pricing");
      await expect(middle.getByRole("heading", { name: "Plans", exact: true })).toBeVisible();
      await expect(middle.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await info.attach("native-middle-click-pricing", {
        body: await middle.screenshot(),
        contentType: "image/png",
      });
      await middle.close();

      const modifiedPending = context.waitForEvent("page");
      await rail
        .getByRole("link", { name: "Workspace", exact: true })
        .click({ modifiers: ["ControlOrMeta"] });
      const modified = await modifiedPending;
      await expect(modified).toHaveURL(
        new URL(`${mount}/settings/workspace${query}`, original).href,
      );
      await expect(page).toHaveURL(original);
      await acceptCopiedRoute(modified, id, "Workspace");
      await expect(modified.getByText("Workspace Details", { exact: true })).toBeVisible();
      await expect(modified.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
      await modified.close();

      const copied = await context.newPage();
      await copied.goto(copiedURL);
      await acceptCopiedRoute(copied, id, "Pricing");
      await expect(copied.getByRole("heading", { name: "Plans", exact: true })).toBeVisible();
      await expect(page).toHaveURL(original);
      await copied.close();

      await page.evaluate(() => {
        document.addEventListener(
          "click",
          (event) => {
            const link = (event.target as Element).closest(".ct-drive-native-applications a");
            document.documentElement.dataset.driveMetaNavigation = JSON.stringify({
              metaKey: event.metaKey,
              defaultPrevented: event.defaultPrevented,
              href: link?.getAttribute("href"),
            });
          },
          { once: true },
        );
      });
      await rail
        .getByRole("link", { name: "Settings", exact: true })
        .click({ modifiers: ["Meta"] });
      await expect(page.locator("html")).toHaveAttribute(
        "data-drive-meta-navigation",
        JSON.stringify({
          metaKey: true,
          defaultPrevented: false,
          href: `${mount}/settings${query}`,
        }),
      );
      await rail.getByRole("link", { name: "Drive", exact: true }).click();
      await expect(page).toHaveURL((url) => url.hash === `${mount}/drive${query}`);
      await expect(page.getByRole("columnheader", { name: /Name/ })).toBeVisible();
      expect(errors).toEqual([]);
    });
  }
}
