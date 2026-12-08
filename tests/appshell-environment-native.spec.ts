import { expect, test, type Locator, type Page } from "@playwright/test";

async function openEnvironment(
  page: Page,
  primitive: "radix" | "base",
  width: number,
  style: "nova" | "sera",
) {
  const entry = primitive === "base" ? "./base/" : "./";
  const preset = encodeURIComponent(JSON.stringify({ primitive, style, mode: "light" }));
  await page.setViewportSize({ width, height: 844 });
  await page.goto(`${entry}#/preview/application/app-shell/app-shell-7?preset=${preset}`);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  await expect(page.locator('[data-shell-variant="7"]')).toBeVisible();
}

async function selectRoute(page: Page, query: string, name: string) {
  const input = page.getByRole("combobox", { name: "Search workspace routes" });
  await expect(input).toBeFocused();
  await input.fill(query);
  await expect(page.getByRole("option", { name, exact: true })).toBeVisible();
  await input.press("Enter");
  await expect(input).toBeHidden();
}

async function expectSelected(nav: Locator, group: string, page: string) {
  await expect(nav.getByRole("button", { name: group, exact: true })).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(nav.getByRole("button", { name: page, exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
}

async function checkHeaderControls(header: Locator) {
  return header.evaluate((element) => {
    const headerBox = element.getBoundingClientRect();
    const issues: string[] = [];
    const names = ["Switch organization", "Switch environment", "System monitor"];
    const controls = names.flatMap((name) => {
      const button = element.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`);
      if (!button || !button.getClientRects().length) {
        issues.push(`${name} is missing`);
        return [];
      }
      const bounds = button.getBoundingClientRect();
      if (
        bounds.left < headerBox.left ||
        bounds.right > headerBox.right ||
        bounds.top < headerBox.top ||
        bounds.bottom > headerBox.bottom
      ) {
        issues.push(`${name} extends past the header`);
      }
      const y = bounds.top + bounds.height / 2;
      for (const x of [bounds.left + 2, bounds.left + bounds.width / 2, bounds.right - 2]) {
        if (!button.contains(document.elementFromPoint(x, y))) {
          issues.push(`${name} has an obstructed hit at x=${x.toFixed(2)}`);
        }
      }
      const caption = button.querySelector("span.truncate");
      if (caption) {
        const range = document.createRange();
        range.selectNodeContents(caption);
        const chevron = button.querySelector("svg")?.getBoundingClientRect();
        const labelBox = caption.getBoundingClientRect();
        for (const rect of range.getClientRects()) {
          if (
            rect.left < labelBox.left - 1 ||
            rect.right > labelBox.right + 1 ||
            rect.top < bounds.top - 1 ||
            rect.bottom > bounds.bottom + 1
          ) {
            issues.push(`${name} clips its caption`);
          }
          if (
            !button.contains(document.elementFromPoint(rect.right - 2, rect.top + rect.height / 2))
          ) {
            issues.push(`${name} has an obstructed caption`);
          }
        }
        if (
          !chevron ||
          chevron.left < bounds.left ||
          chevron.right > bounds.right ||
          !button.contains(
            document.elementFromPoint(
              chevron.left + chevron.width / 2,
              chevron.top + chevron.height / 2,
            ),
          )
        ) {
          issues.push(`${name} has an obstructed chevron`);
        }
      }
      return [{ name, bounds }];
    });
    controls.forEach(({ name, bounds }, index) => {
      for (const other of controls.slice(index + 1)) {
        if (
          bounds.left < other.bounds.right &&
          other.bounds.left < bounds.right &&
          bounds.top < other.bounds.bottom &&
          other.bounds.top < bounds.bottom
        ) {
          issues.push(`${name} overlaps ${other.name}`);
        }
      }
    });
    return issues;
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [1440, 390]) {
    test(`Environment Shell ${primitive} ${width} searches the actual nested navigation`, async ({
      page,
    }) => {
      const mobile = width === 390;
      await openEnvironment(page, primitive, width, mobile ? "sera" : "nova");

      const nav = page.getByRole(mobile ? "dialog" : "complementary", {
        name: "Navigation",
        exact: true,
      });
      const mobileOpener = page.getByRole("button", { name: "Open navigation", exact: true });
      if (mobile) await mobileOpener.click();
      const search = nav.getByRole("button", { name: "Search workspace", exact: true });
      await expect(search).toBeVisible();
      if (mobile) await search.press("Enter");
      else await page.keyboard.press("Control+k");
      await selectRoute(page, "audit log", "Security · Audit Log");
      await expect(search).toBeFocused();
      await expectSelected(nav, "Security", "Audit Log");

      if (mobile) {
        await page.keyboard.press("Escape");
        await expect(nav).toBeHidden();
        await expect(mobileOpener).toBeFocused();
      }
      await expect(page.getByRole("heading", { name: "Audit Log", exact: true })).toBeVisible();

      if (mobile) await mobileOpener.click();
      else await page.keyboard.press("Control+b");
      await search.click();
      await selectRoute(page, "teams", "Organizations · Teams");
      await expect(search).toBeFocused();
      if (mobile) {
        await expectSelected(nav, "Organizations", "Teams");
        await nav.getByRole("button", { name: "Webhooks", exact: true }).click();
        await expect(nav).toBeHidden();
        await expect(mobileOpener).toBeFocused();
        await expect(page.getByRole("heading", { name: "Webhooks", exact: true })).toBeVisible();
      } else {
        await expect(page.getByRole("heading", { name: "Teams", exact: true })).toBeVisible();
        await page.keyboard.press("Control+b");
        await expectSelected(nav, "Organizations", "Teams");
      }
    });
  }

  for (const width of [320, 390]) {
    test(`Environment Shell ${primitive} ${width} keeps the real header controls reachable`, async ({
      page,
    }) => {
      await openEnvironment(page, primitive, width, "sera");
      await page.evaluate(() => document.fonts.ready);
      const header = page.locator('[data-shell-variant="7"] .shell-header');
      const organization = header.getByRole("button", { name: "Switch organization", exact: true });
      const environment = header.getByRole("button", { name: "Switch environment", exact: true });
      const monitor = header.getByRole("button", { name: "System monitor", exact: true });
      await expect(environment).toHaveText("Production");
      expect.soft(await checkHeaderControls(header)).toEqual([]);

      const box = (await environment.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      const staging = page.getByRole("menuitem", { name: "Staging", exact: true });
      await expect(staging).toBeVisible();
      await staging.click();
      await expect(environment).toHaveText("Staging");
      await monitor.click();
      const monitorPanel = page.getByRole("heading", { name: "System Monitor", exact: true });
      await expect(monitorPanel).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(monitorPanel).toBeHidden();

      await organization.click();
      await page.getByRole("menuitem", { name: "Personal Workspace", exact: true }).click();
      await expect(organization).toHaveText("Personal Workspace");
      await environment.click();
      await page.getByRole("menuitem", { name: "Development", exact: true }).click();
      await expect(environment).toHaveText("Development");
      expect(await checkHeaderControls(header)).toEqual([]);
    });
  }
}
