import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";

const primitives = ["radix", "base"] as const;
const roots = { radix: "/", base: "/base/" };
const demo = "#/templates/signal";

function withinSignal(page: Page) {
  return page.locator('[data-template="signal"]');
}

async function open(page: Page, primitive: (typeof primitives)[number], suffix = "") {
  await page.goto(`${roots[primitive]}${demo}${suffix}`);
  await expect(page).toHaveTitle("Signal — Bricklane Templates");
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(withinSignal(page).getByRole("navigation")).toBeVisible();
}

async function download(page: Page, name: string) {
  const pending = page.waitForEvent("download");
  await withinSignal(page).getByRole("button", { name, exact: true }).click();
  const result = await pending;
  return readFile((await result.path())!);
}

for (const primitive of primitives) {
  test(`Signal ${primitive}: source health follows campaigns and page search`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const faults: string[] = [];
    page.on("pageerror", (error) => faults.push(error.message));
    await open(page, primitive);
    const signal = withinSignal(page);
    await expect(signal.getByRole("navigation").getByRole("link")).toHaveCount(11);
    await expect(signal.getByText("Sync paused", { exact: true })).toHaveCount(2);
    await signal.getByRole("button", { name: "Notifications (1)" }).click();
    await expect(signal.getByText("Social ads needs attention.", { exact: false })).toBeVisible();
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox", { name: "Search analytics pages" }).fill("Data sources");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/templates\/signal\/sources$/);
    await signal.getByRole("button", { name: "Restore Social ads" }).click();
    await expect(signal.getByText("All sources are syncing.")).toBeVisible();
    await signal.getByRole("link", { name: "Overview", exact: true }).click();
    await expect(signal.getByText("Syncing", { exact: true })).toHaveCount(3);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await page.screenshot({ path: info.outputPath("signal-phone.png") });
    expect(faults).toEqual([]);
  });

  test(`Signal ${primitive}: funnel validation, chart exports and retention data`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await open(page, primitive, "/funnels");
    const signal = withinSignal(page);
    const svg = signal.locator("svg.recharts-surface");
    await expect(svg).toBeVisible();
    await signal.getByLabel("Created account").fill("6000");
    await signal.getByRole("button", { name: "Apply cohort" }).click();
    await expect(signal.getByRole("alert")).toContainText("previous stage");
    expect((await download(page, "Export CSV")).toString()).toContain('"Created account",1142');
    await signal.getByLabel("Created account").fill("1500");
    await signal.getByRole("button", { name: "Apply cohort" }).click();
    await expect(signal.getByRole("alert")).toHaveCount(0);
    expect((await download(page, "Export CSV")).toString()).toContain('"Created account",1500');
    const size = await svg.evaluate((element) => [element.clientWidth, element.clientHeight]);
    const image = await download(page, "Export PNG");
    expect(image.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual(
      size.map((value) => value * 2),
    );
    await page.screenshot({ path: info.outputPath("signal-funnel.png") });
    await signal.getByRole("link", { name: "Retention" }).click();
    await signal.getByRole("combobox", { name: "Retention window" }).click();
    await page.getByRole("option", { name: "16 weeks" }).click();
    await signal.getByLabel("Participants", { exact: true }).fill("500");
    await signal.getByLabel("August notes").fill("New rollout cohort");
    await signal.getByRole("button", { name: "Save cohort" }).click();
    await expect(signal.getByRole("row", { name: /August 500 New rollout cohort/ })).toBeVisible();
    const csv = (await download(page, "Export CSV")).toString();
    expect(csv).toContain('"W1",500');
    expect(csv.split("\r\n")).toHaveLength(17);
  });

  test(`Signal ${primitive}: scorecard changes survive navigation and transfer uses current workload`, async ({
    page,
  }) => {
    await open(page, primitive, "/goals");
    const signal = withinSignal(page);
    await expect(signal.getByText("KPI scorecard", { exact: true })).toBeVisible();
    await signal.getByRole("spinbutton", { name: "Site visits weight" }).fill("30");
    await expect(signal.getByText("Weights add up to 120%.")).toBeVisible();
    await signal.getByRole("link", { name: "Open metric connections" }).click();
    await expect(page).toHaveURL(/#\/templates\/signal\/north-star$/);
    await expect(signal.getByRole("heading", { name: "North Star", exact: true })).toBeVisible();
    await signal.getByRole("button", { name: "Connect metrics" }).click();
    await expect(signal.getByText("Choose a new link without a cycle.")).toBeVisible();
    const connections = signal.locator(".react-flow__edge");
    await expect(connections).toHaveCount(2);
    await signal.getByRole("combobox", { name: "To metric" }).click();
    await page.getByRole("option", { name: "Team invitations" }).click();
    await signal.getByRole("button", { name: "Connect metrics" }).click();
    await expect(connections).toHaveCount(3);
    await signal.getByRole("link", { name: "Accounts" }).click();
    await signal.getByRole("button", { name: "Hand over Northstar Goods" }).click();
    await expect(page.getByRole("dialog")).toContainText("Lea Chen has the lowest open workload");
    await page.getByRole("button", { name: "Confirm handover" }).click();
    await expect(signal.getByText("Northstar Goods is now assigned to Lea Chen.")).toBeVisible();
    await signal.getByRole("link", { name: "Roadmap" }).click();
    await expect(signal.getByText("Security review", { exact: true })).toBeVisible();
    await signal.getByRole("link", { name: "Goals" }).click();
    await expect(signal.getByRole("spinbutton", { name: "Site visits weight" })).toHaveValue("30");
    await signal.getByRole("link", { name: "Open metric connections" }).click();
    await expect(connections).toHaveCount(3);
    await page.goBack();
    await expect(signal.getByRole("spinbutton", { name: "Site visits weight" })).toHaveValue("30");
    await signal.getByRole("link", { name: "Settings" }).click();
    const role = signal.getByRole("combobox", { name: "Avi Singh role" });
    await role.click();
    await page.getByRole("option", { name: "Viewer" }).click();
    await signal.getByRole("link", { name: "Demo sign in" }).click();
    await signal.getByLabel("Email address").fill("demo@brick.test");
    await signal.getByRole("button", { name: "Preview sign-in link" }).click();
    await expect(signal.getByRole("status")).toContainText("one-time sign-in link");
    await page.goBack();
    await expect(role).toContainText("Viewer");
  });

  test(`Signal ${primitive}: account handovers survive route changes`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "sera", mode: "dark" }),
    });
    await open(page, primitive, `/accounts?${preset}`);
    await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
    const signal = withinSignal(page);
    const northstar = signal.getByRole("listitem").filter({ hasText: "Northstar Goods" });
    await northstar.getByRole("button", { name: "Hand over Northstar Goods" }).click();
    await expect(page.getByRole("dialog")).toContainText("Lea Chen has the lowest open workload");
    await page.getByRole("button", { name: "Confirm handover" }).click();
    await expect(northstar).toContainText("Lea Chen");
    await signal.getByRole("link", { name: "Overview", exact: true }).click();
    await expect(signal.getByRole("heading", { name: "Overview" })).toBeVisible();
    await page.goBack();
    await expect.poll(() => new URL(page.url()).hash).toBe(`${demo}/accounts?${preset}`);
    await expect(northstar).toContainText("Lea Chen");

    const harborHandover = signal.getByRole("button", { name: "Hand over Harbor Studio" });
    await harborHandover.click();
    await expect(page.getByRole("dialog")).toContainText("Avi Singh has the lowest open workload");
    await page.keyboard.press("Escape");
    await expect(harborHandover).toBeFocused();
  });

  test(`Signal ${primitive}: searches and exports the current account records`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "sera", mode: "dark" }),
    });
    await open(page, primitive, `/accounts?${preset}`);
    const signal = withinSignal(page);
    const companies = signal.getByRole("list", { name: "Company accounts" });
    const query = signal.getByRole("searchbox", { name: "Search companies" });
    const exportButton = "Export accounts CSV";
    const header = "Company,Owner,Open requests";
    await query.fill("  HARBOR  ");
    await expect(companies.getByRole("listitem")).toHaveCount(1);
    await expect(companies).toContainText("Harbor Studio");
    expect((await download(page, exportButton)).toString()).toBe(
      `${header}\r\n"Harbor Studio","Rina Park",3`,
    );
    await signal.getByRole("link", { name: "Settings", exact: true }).click();
    await signal.getByRole("link", { name: "Accounts", exact: true }).click();
    await expect(query).toHaveValue("  HARBOR  ");
    await expect.poll(() => new URL(page.url()).hash).toBe(`${demo}/accounts?${preset}`);

    await query.fill("no compatible account");
    await expect(signal.getByRole("status")).toHaveText("No companies match.");
    await expect(signal.getByRole("button", { name: exportButton })).toBeDisabled();
    await query.fill("  RINA PARK  ");
    await expect(companies.getByRole("listitem")).toHaveCount(2);
    await signal.getByRole("button", { name: "Hand over Northstar Goods" }).click();
    await page.getByRole("button", { name: "Confirm handover" }).click();
    await expect(query).toBeFocused();
    await expect(companies.getByRole("listitem")).toHaveCount(1);
    await expect(companies).toContainText("Harbor Studio");
    await query.clear();
    const csv = (await download(page, exportButton)).toString().split("\r\n");
    expect(csv[0]).toBe(header);
    expect(csv).toHaveLength(5);
    expect(csv).toContain('"Northstar Goods","Lea Chen",5');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  for (const width of [320, 1440]) {
    test(`Signal ${primitive} ${width}: adds a company to the current account roster`, async ({
      page,
    }) => {
      const style = width === 320 ? "sera" : "nova";
      await page.setViewportSize({ width, height: width === 320 ? 844 : 960 });
      const preset = new URLSearchParams({
        preset: JSON.stringify({ primitive, style, mode: "light" }),
      });
      await open(page, primitive, `/accounts?${preset}`);
      await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
      const signal = withinSignal(page);
      const addCompany = signal.getByRole("button", { name: "Add Company", exact: true });
      await expect(addCompany).toBeVisible();
      const query = signal.getByRole("searchbox", { name: "Search companies" });
      const companies = signal.getByRole("list", { name: "Company accounts" });
      await query.fill(" ALPINE-LABS.TEST ");
      await expect(companies.getByRole("listitem")).toHaveCount(0);
      await addCompany.click();
      const dialog = page.getByRole("dialog", { name: "Add Company", exact: true });
      await expect(dialog).toBeVisible();
      const name = dialog.getByRole("textbox", { name: "Company Name", exact: true });
      const domain = dialog.getByRole("textbox", { name: "Domain", exact: true });
      const submit = dialog.getByRole("button", { name: "Add Company", exact: true });
      await name.fill("Discarded Company");
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(addCompany).toBeFocused();
      await addCompany.press("Enter");
      await expect(name).toHaveValue("");

      await submit.click();
      await expect(dialog.getByRole("alert")).toHaveText("Enter a company name.");
      await expect(name).toBeFocused();
      await name.fill("  Alpine Labs  ");
      await domain.fill("https://alpine-labs.test");
      await submit.click();
      await expect(dialog.getByRole("alert")).toContainText("Enter a domain");
      await expect(domain).toBeFocused();
      await domain.fill(" ALPINE-LABS.TEST ");

      for (const [label, value] of [
        ["Industry", "Education"],
        ["Headquarters", "Lisbon, Portugal"],
        ["Funding", "Series A"],
        ["Owner", "Avi Singh"],
        ["Status", "Active"],
      ]) {
        const field = dialog.getByRole("combobox", { name: label, exact: true });
        await field.click();
        await page.getByRole("option", { name: value, exact: true }).click();
        await expect(field).toHaveText(value);
      }
      const employees = dialog.getByRole("textbox", { name: "Employees", exact: true });
      await expect(employees).toHaveValue("50");
      await dialog.getByRole("button", { name: "Increase employees" }).click();
      await expect(employees).toHaveValue("51");
      await submit.click();
      await expect(dialog).toBeHidden();
      await expect(addCompany).toBeFocused();

      const company = companies.getByRole("listitem");
      await expect(company).toHaveCount(1);
      await expect(company).toContainText("Alpine Labs");
      await expect(company).toContainText("Avi Singh · 0 open requests");
      await expect(company).toContainText("alpine-labs.test · Education");
      await expect(company).toContainText("Lisbon, Portugal · 51 employees · Series A");
      await expect(company.getByText("Active", { exact: true })).toBeVisible();

      await signal.getByRole("link", { name: "Overview", exact: true }).click();
      await expect(signal.getByRole("heading", { name: "Overview", exact: true })).toBeVisible();
      await page.goBack();
      await expect.poll(() => new URL(page.url()).hash).toBe(`${demo}/accounts?${preset}`);
      await expect(query).toHaveValue(" ALPINE-LABS.TEST ");
      await company.getByRole("button", { name: "Hand over Alpine Labs" }).click();
      await expect(page.getByRole("dialog")).toContainText("Lea Chen has the lowest open workload");
      await page.getByRole("button", { name: "Confirm handover" }).click();
      await expect(company).toContainText("Lea Chen · 0 open requests");
      expect((await download(page, "Export accounts CSV")).toString()).toBe(
        'Company,Owner,Open requests\r\n"Alpine Labs","Lea Chen",0',
      );

      await addCompany.click();
      await name.fill("Duplicate domain");
      await domain.fill("ALPINE-LABS.TEST.");
      await submit.click();
      await expect(dialog.getByRole("alert")).toHaveText("This company domain is already listed.");
      await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(company).toHaveCount(1);
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(width);
    });
  }

  test(`Signal ${primitive}: metric links restore the perspective and retain the preset`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const mount = "#/template-preview/signal";
    const preset = new URLSearchParams({
      preset: JSON.stringify({ primitive, style: "sera", mode: "dark" }),
    });
    const linkedGoal = `${mount}/goals?${preset}&goal=first-week-activity`;
    await page.goto(`${roots[primitive]}${mount}?${preset}`);
    await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
    await expect(page.locator("html")).toHaveAttribute("data-ui-style", "sera");
    const signal = withinSignal(page);
    const goal = signal.getByRole("link", { name: "First-week activity", exact: true });
    await expect(goal).toHaveAttribute("href", linkedGoal);
    await goal.focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => new URL(page.url()).hash).toBe(linkedGoal);
    await expect(goal).toHaveAttribute("aria-current", "location");
    await expect(goal).toBeFocused();
    await expect(goal).toBeInViewport();
    const activation = signal.getByRole("button", { name: /^Activation / });
    await expect(activation).toHaveAttribute("aria-pressed", "true");

    await page.goBack();
    await expect(signal.getByRole("heading", { name: "Overview" })).toBeVisible();
    await page.goForward();
    await expect(goal).toHaveAttribute("aria-current", "location");
    await page.reload();
    await expect(goal).toBeFocused();
    await expect(goal).toBeInViewport();
    await expect(activation).toHaveAttribute("aria-pressed", "true");

    await signal.getByRole("button", { name: /^Acquisition / }).click();
    await expect.poll(() => new URL(page.url()).hash).toBe(`${mount}/goals?${preset}`);
    await expect(signal.getByRole("spinbutton", { name: "Site visits weight" })).toBeVisible();
    await page.goBack();
    await expect(goal).toHaveAttribute("aria-current", "location");
    await expect(activation).toHaveAttribute("aria-pressed", "true");
  });

  test(`Signal ${primitive}: opens the North Star route directly`, async ({ page }) => {
    await open(page, primitive, "/north-star");
    const signal = withinSignal(page);
    await expect(signal.getByRole("heading", { name: "North Star", exact: true })).toBeVisible();
    await expect(signal.getByRole("link", { name: "North Star", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(signal.locator(".react-flow__edge")).toHaveCount(2);
    await expect(signal.getByRole("spinbutton", { name: "Site visits weight" })).toHaveCount(0);
    await signal.getByRole("link", { name: "Open KPI scorecard" }).click();
    await expect(page).toHaveURL(/#\/templates\/signal\/goals$/);
    await expect(signal.getByRole("spinbutton", { name: "Site visits weight" })).toBeVisible();
  });

  test(`Signal ${primitive}: roadmap gestures cannot cross the locked security review`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await open(page, primitive, "/roadmap");
    const bars = withinSignal(page).locator('button[data-slot="gantt-bar"]');
    const audit = bars.filter({ hasText: "Prepare evidence" });
    const security = bars.filter({ hasText: "Security review" });
    await expect(audit).toBeVisible();
    await expect(security).toBeVisible();
    for (const bar of [audit, security]) {
      await expect
        .poll(() =>
          bar.evaluate((node) => {
            const bounds = node.getBoundingClientRect();
            const hit = document.elementFromPoint(
              bounds.left + bounds.width / 2,
              bounds.top + bounds.height / 2,
            );
            return node.contains(hit);
          }),
        )
        .toBe(true);
    }
    const label = await audit.getAttribute("aria-label");
    const a = (await audit.boundingBox())!;
    const b = (await security.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, a.y + a.height / 2, { steps: 12 });
    await expect(audit).toHaveAttribute("data-dragging", "true");
    await page.mouse.up();
    await expect(audit).toHaveAttribute("aria-label", label!);
    const oneDay = (b.x - a.x) / 7;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + oneDay, a.y + a.height / 2, { steps: 8 });
    await expect(audit).toHaveAttribute("data-dragging", "true");
    await page.mouse.up();
    await expect(audit).not.toHaveAttribute("aria-label", label!);
  });

  test(`Signal ${primitive}: project ZIP includes its dedicated entry and selected foundation`, async ({
    page,
    context,
  }, info) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, primitive);
    await page.getByRole("button", { name: "View template source" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    const code = dialog.locator(".template-source-code");
    const choice = dialog.getByRole("combobox", { name: "Template source file" });
    const copy = dialog.getByRole("button", { name: "Copy", exact: true });
    const downloadFile = dialog.getByRole("button", { name: "Download template source file" });
    const path = "src/templates/workflow/signal.tsx";
    const northStarPath = "src/templates/workflow/signal-north-star.tsx";
    const source = await readFile(path, "utf8");
    const northStarSource = await readFile(northStarPath, "utf8");
    await expect(choice).toHaveText(path);
    await expect.poll(() => code.textContent()).toBe(source);
    await copy.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(source);
    const pendingFile = page.waitForEvent("download");
    await downloadFile.click();
    const single = await pendingFile;
    expect(single.suggestedFilename()).toBe("signal.tsx");
    expect(await readFile((await single.path())!, "utf8")).toBe(source);

    await choice.click();
    const listbox = page.getByRole("listbox");
    await expect(listbox.getByRole("option").nth(3)).toHaveText(northStarPath);
    await listbox.getByRole("option", { name: northStarPath, exact: true }).click();
    await expect(choice).toBeFocused();
    await expect(choice).toHaveText(northStarPath);
    await expect.poll(() => code.textContent()).toBe(northStarSource);
    await copy.click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(northStarSource);
    const pendingNorthStar = page.waitForEvent("download");
    await downloadFile.click();
    const northStar = await pendingNorthStar;
    expect(northStar.suggestedFilename()).toBe("signal-north-star.tsx");
    expect(await readFile((await northStar.path())!, "utf8")).toBe(northStarSource);

    const pending = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Download project", exact: true }).click();
    const zip = await pending;
    await zip.saveAs(info.outputPath("signal-template.zip"));
    const files = unzipSync(await readFile((await zip.path())!));
    expect(zip.suggestedFilename()).toBe("signal-template.zip");
    expect(strFromU8(files["src/Example.tsx"])).toContain("from '@/templates/workflow/signal'");
    expect(strFromU8(files[path])).toBe(source);
    const goalsPath = "src/templates/workflow/signal-goals.tsx";
    expect(strFromU8(files[goalsPath])).toBe(await readFile(goalsPath, "utf8"));
    expect(strFromU8(files[northStarPath])).toBe(northStarSource);
    const accountsPath = "src/templates/workflow/signal-accounts.tsx";
    expect(strFromU8(files[accountsPath])).toBe(await readFile(accountsPath, "utf8"));
    for (const dependency of [
      "src/templates/workflow/signal-model.ts",
      "src/components/reui/number-field.tsx",
    ]) {
      expect(strFromU8(files[dependency])).toBe(await readFile(dependency, "utf8"));
    }
    expect(files["src/templates/workflow/signal-roadmap.tsx"]).toBeTruthy();
    expect(files["src/components/reui/REUI-LICENSE.txt"]).toBeTruthy();
    expect(JSON.parse(strFromU8(files["components.json"])).style).toMatch(
      new RegExp(`^${primitive}-`),
    );
    expect(files["src/templates/workflow/flux.tsx"]).toBeUndefined();
  });
}
