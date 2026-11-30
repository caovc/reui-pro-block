import { expect, test, type Page } from "@playwright/test";

const runtime = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const errors: string[] = [];
  runtime.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
});
test.afterEach(async ({ page }, info) => {
  await info.attach("runtime-faults", {
    body: JSON.stringify(runtime.get(page)),
    contentType: "application/json",
  });
  expect(runtime.get(page)).toEqual([]);
});

async function openAuth(page: Page, primitive: "radix" | "base", width: number, style = "nova") {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const preset = JSON.stringify({ primitive, style, mode: "light" });
  await page.goto(
    (primitive === "base" ? "/base/" : "/") +
      "#/template-preview/merchant/auth?" +
      new URLSearchParams({ preset }),
  );
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", style);
  const auth = page.locator("[data-merchant-auth]");
  await expect(auth.getByRole("heading", { name: "Back to planning.", exact: true })).toBeVisible();
  await expect(
    auth.getByText("Explore the local demo with any email address.", { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return auth;
}
async function userMenu(page: Page, width: number) {
  if (width === 390)
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
  await page.getByRole("button", { name: "Avery Lane, open user menu", exact: true }).click();
}
function preservedPreset(page: Page, primitive: string, style: string) {
  const query = new URLSearchParams(new URL(page.url()).hash.split("?")[1]);
  expect(JSON.parse(query.get("preset")!)).toMatchObject({ primitive, style });
}

for (const primitive of ["radix", "base"] as const) {
  for (const style of ["nova", "sera"] as const) {
    for (const width of [390, 1440]) {
      test(`Merchant auth ${primitive} ${style} ${width}: real email validation, policies, logout reload and public routes with saved landing`, async ({
        page,
      }, info) => {
        let auth = await openAuth(page, primitive, width, style);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await expect(
          auth
            .getByRole("list", { name: "Retail planning teams" })
            .getByText("Finance", { exact: true }),
        ).toBeInViewport({ ratio: 1 });
        await page.screenshot({ path: info.outputPath("merchant-auth-default.png") });
        for (const name of ["Terms of Service", "Privacy Policy"]) {
          const opener = auth.getByRole("button", { name, exact: true });
          await opener.click();
          const policy = page.getByRole("dialog", { name, exact: true });
          await expect(policy).toBeVisible();
          await policy.getByRole("button", { name: "Got it", exact: true }).click();
          await expect(policy).toBeHidden();
          await expect(opener).toBeFocused();
        }
        let email = auth.getByRole("textbox", { name: "Work email", exact: true });
        await email.fill("not-an-email");
        await auth.getByRole("button", { name: "Continue", exact: true }).click();
        await expect(auth.getByRole("alert")).toHaveText("Enter a valid work email address.");
        await expect(email).toHaveAttribute("aria-invalid", "true");
        await expect(email).toBeFocused();
        await email.fill("planner@bricklane.test");
        await email.press("Enter");
        await expect(page.getByRole("group", { name: "Stock health" })).toBeVisible();
        await expect(page).toHaveURL(/\/merchant\/home\?/);
        preservedPreset(page, primitive, style);
        const inventory = page.locator("[data-merchant-inventory]");
        await inventory.getByRole("button", { name: "Add SKU", exact: true }).click();
        const sku = page.getByRole("dialog", { name: "New SKU", exact: true });
        await sku.getByRole("textbox", { name: "Name", exact: true }).fill("Temporary auth stock");
        await sku.getByRole("button", { name: "Create SKU", exact: true }).click();
        await expect(sku).toBeHidden();
        await expect(inventory.getByRole("tab", { name: /^All SKUs/ })).toContainText("30");
        await userMenu(page, width);
        await page.getByRole("menuitem", { name: "Preferences", exact: true }).click();
        const landing = page.getByRole("combobox", { name: "Landing page", exact: true });
        await landing.click();
        await page.getByRole("option", { name: "Orders", exact: true }).click();
        await expect(landing).toContainText("Orders");
        await userMenu(page, width);
        const reloaded = page.waitForEvent("domcontentloaded");
        await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
        await reloaded;
        auth = page.locator("[data-merchant-auth]");
        await expect(auth).toBeVisible();
        await expect(page).toHaveURL(/\/merchant\/auth\?/);
        preservedPreset(page, primitive, style);
        await expect(page.getByRole("navigation", { name: "Planning", exact: true })).toHaveCount(
          0,
        );
        await page.goBack();
        await expect(
          page.getByRole("combobox", { name: "Landing page", exact: true }),
        ).toContainText("Orders");
        if (width === 390)
          await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
        await page
          .getByRole("navigation", { name: "Planning", exact: true })
          .getByRole("link", { name: "Home", exact: true })
          .click();
        await expect(page.getByRole("group", { name: "Stock health" })).toContainText("of 29");
        await expect(
          page.locator("[data-merchant-inventory]").getByRole("tab", { name: /^All SKUs/ }),
        ).toContainText("29");
        await userMenu(page, width);
        const reloadedAgain = page.waitForEvent("domcontentloaded");
        await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
        await reloadedAgain;
        auth = page.locator("[data-merchant-auth]");
        email = auth.getByRole("textbox", { name: "Work email", exact: true });
        await expect(email).toHaveValue("avery@bricklane.test");
        await email.fill("planner@bricklane.test");
        await auth.getByRole("button", { name: "Continue", exact: true }).click();
        await expect(page).toHaveURL(/\/merchant\/buying\/orders\?/);
        await expect(
          page.getByRole("region", { name: "Purchase orders", exact: true }),
        ).toBeVisible();
        preservedPreset(page, primitive, style);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await page.screenshot({ path: info.outputPath("merchant-auth-preferred-orders.png") });
      });
    }
  }

  test(`Merchant auth ${primitive} 390: Add chain validates, cancels with focus, and opens a separate local chain`, async ({
    page,
  }, info) => {
    const auth = await openAuth(page, primitive, 390, "sera");
    const opener = auth.getByRole("button", { name: "Add a retail chain", exact: true });
    await opener.click();
    let dialog = page.getByRole("dialog", { name: "Add a retail chain", exact: true });
    await dialog
      .getByRole("textbox", { name: "Retail chain name", exact: true })
      .fill("Cancelled chain");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    dialog = page.getByRole("dialog", { name: "Add a retail chain", exact: true });
    const name = dialog.getByRole("textbox", { name: "Retail chain name", exact: true });
    await expect(name).toHaveValue("");
    await dialog.getByRole("button", { name: "Add chain", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Enter a retail chain name.");
    await expect(name).toBeFocused();
    await name.fill("Bricklane");
    await dialog.getByRole("button", { name: "Add chain", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "That retail chain already exists. Choose another name.",
    );
    const chain = "constructor";
    await name.fill(chain);
    await dialog
      .getByRole("textbox", { name: "Work email", exact: true })
      .fill("maple@bricklane.test");
    await page.screenshot({ path: info.outputPath("merchant-auth-add-chain.png") });
    await dialog.getByRole("button", { name: "Add chain", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("group", { name: "Stock health" })).toContainText("of 29");
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
    await page.getByRole("button", { name: chain + ", switch retail chain", exact: true }).click();
    await expect(page.getByRole("menuitem", { name: chain + " ✓", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    const planning = page.getByRole("navigation", { name: "Planning", exact: true });
    const plan = planning.getByRole("button", { name: "Plan", exact: true });
    if ((await plan.getAttribute("aria-expanded")) !== "true") await plan.click();
    await planning.getByRole("link", { name: "Forecast", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Merchant navigation" })).toBeHidden();
    const submit = page.getByRole("button", { name: "Submit Forecast", exact: true });
    await submit.click();
    const review = page.getByRole("alertdialog", { name: "Submit FY26 Forecast?", exact: true });
    await expect(review).toBeVisible();
    await expect(review).toContainText("across");
    await page.screenshot({ path: info.outputPath("merchant-auth-constructor-forecast.png") });
    await review.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(submit).toBeFocused();
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
    await planning.getByRole("link", { name: "Home", exact: true }).click();
    await page.getByRole("button", { name: "Toggle Sidebar", exact: true }).click();
    await page.getByRole("button", { name: chain + ", switch retail chain", exact: true }).click();
    await page.getByRole("menuitem", { name: "Bricklane", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Bricklane, switch retail chain", exact: true }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  for (const provider of ["Continue with Google", "Continue with GitHub", "Use Single Sign-On"]) {
    test(`Merchant auth ${primitive}: ${provider} enters the local workspace without contacting a provider`, async ({
      page,
      baseURL,
    }) => {
      const external: string[] = [];
      const submissions: string[] = [];
      const origin = new URL(baseURL!).origin;
      page.on("request", (request) => {
        if (!["GET", "HEAD"].includes(request.method()))
          submissions.push(request.method() + " " + request.url());
        if (request.url().startsWith("http") && new URL(request.url()).origin !== origin)
          external.push(request.url());
      });
      const auth = await openAuth(page, primitive, 1440);
      await auth.getByRole("button", { name: provider, exact: true }).click();
      await expect(page.getByRole("group", { name: "Stock health" })).toBeVisible();
      await expect(page).toHaveURL(/\/merchant\/home\?/);
      expect(submissions).toEqual([]);
      expect(external).toEqual([]);
    });
  }
}
