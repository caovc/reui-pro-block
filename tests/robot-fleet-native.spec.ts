import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";

test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });
test.describe.configure({ timeout: 30000, retries: 0 });

type Primitive = "radix" | "base";

async function enter(page: Page, baseURL: string | undefined, primitive: Primitive, path: string) {
  if (!baseURL) throw new Error("The registered Robot Fleet main-site preview is required");
  const root = new URL("./", baseURL);
  if (root.pathname.endsWith("/base/")) root.pathname = root.pathname.slice(0, -5);
  const url = new URL(primitive === "base" ? "base/" : "./", root);
  const destination = new URL(path, "https://bricklane.local");
  destination.searchParams.set(
    "preset",
    JSON.stringify({ primitive, style: "nova", mode: "light" }),
  );
  url.hash = `/template-preview/robot-fleet${destination.pathname}${destination.search}`;
  await page.goto(url.href, { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", "nova");
  await expect(page.locator(".robot-fleet-shell")).toBeVisible();
}

async function navigate(page: Page, width: number, section: string) {
  if (width === 390) await page.getByRole("button", { name: "Open sections", exact: true }).click();
  await page.getByRole("link", { name: section, exact: true }).click();
}

function choice(scope: Locator, text: string) {
  // Radix exposes single choices as radios; Base exposes toggle buttons.
  // The shared adapter slot lets the same native click exercise both semantics.
  return scope
    .locator("[data-slot=toggle-group-item]")
    .filter({ hasText: new RegExp(`^${text}$`) });
}

async function select(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}

function failures(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type())) consoleErrors.push(message.text());
  });
  return { pageErrors, consoleErrors };
}

async function screenshot(page: Page, info: TestInfo, name: string) {
  await info.attach(name, {
    body: await page.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test.describe(`Robot Fleet ${primitive} ${width}px`, () => {
      test.use({ viewport: { width, height: width === 390 ? 844 : 1000 } });

      test("Pause and Resume update the same robot and Dashboard mission counts", async ({
        page,
        baseURL,
      }, info) => {
        const faults = failures(page);
        await enter(page, baseURL, primitive, "/robots/robot-1");
        await page.getByRole("button", { name: "Pause", exact: true }).click();
        await expect(page.locator(".robot-fleet-section-heading")).toContainText("Paused");
        await navigate(page, width, "Dashboard");
        let tracker = page.getByRole("region", { name: "Delivery tracker", exact: true });
        await choice(tracker, "Active").click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(7);
        await choice(tracker, "Paused").click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(3);
        await navigate(page, width, "Robots");
        await page.getByRole("link", { name: "Cairn 01", exact: true }).click();
        await page.getByRole("button", { name: "Resume", exact: true }).click();
        await navigate(page, width, "Dashboard");
        tracker = page.getByRole("region", { name: "Delivery tracker", exact: true });
        await choice(tracker, "Active").click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(8);
        await screenshot(page, info, "robot-pause-resume-dashboard");
        expect(faults.pageErrors).toEqual([]);
        expect(faults.consoleErrors).toEqual([]);
      });

      test("Return keeps cancelled history and removes that run from the active tracker", async ({
        page,
        baseURL,
      }, info) => {
        const faults = failures(page);
        await enter(page, baseURL, primitive, "/robots/robot-1");
        await page.getByRole("button", { name: "Return", exact: true }).click();
        await expect(page.locator(".robot-fleet-section-heading")).toContainText("Returning");
        await navigate(page, width, "Missions");
        await page.getByRole("tab", { name: "History", exact: true }).click();
        await page
          .getByRole("textbox", { name: "Search missions", exact: true })
          .fill("run-live-1");
        await expect(page.getByRole("cell", { name: "Cancelled", exact: true })).toBeVisible();
        await navigate(page, width, "Dashboard");
        const tracker = page.getByRole("region", { name: "Delivery tracker", exact: true });
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(23);
        await choice(tracker, "Active").click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(7);
        await screenshot(page, info, "robot-return-dashboard-counts");
        expect(faults.pageErrors).toEqual([]);
        expect(faults.consoleErrors).toEqual([]);
      });

      test("Beacon requires approval and Undo restores the shared Dashboard", async ({
        page,
        baseURL,
      }, info) => {
        const faults = failures(page);
        await enter(page, baseURL, primitive, "/dashboard");
        // The mobile Sheet correctly hides the background from the accessibility
        // tree. These are read-only book assertions while the modal owns focus.
        const tracker = page.getByRole("region", {
          name: "Delivery tracker",
          exact: true,
          includeHidden: true,
        });
        await choice(tracker, "Active").click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(8);
        if (width === 390)
          await page.getByRole("button", { name: "Open fleet assistant", exact: true }).click();
        const assistant =
          width === 390
            ? page.getByRole("dialog", { name: "Fleet assistant", exact: true })
            : page.getByRole("complementary", { name: "Fleet assistant", exact: true });
        if (width === 390) {
          // Read both targets in one animation frame. Sequential boundingBox
          // calls can compare two different positions during the native Sheet entrance.
          const gap = await assistant.evaluate((node) => {
            const clear = node.querySelector('[aria-label="Clear this conversation"]');
            const close = [...node.querySelectorAll("button")].find(
              (button) => button.textContent?.trim() === "Close",
            );
            if (!clear || !close) throw new Error("Both native Sheet controls are required");
            return close.getBoundingClientRect().x - clear.getBoundingClientRect().right;
          });
          expect(gap).toBeGreaterThanOrEqual(4);
        }
        await assistant
          .getByRole("textbox", { name: "Ask Beacon about the fleet", exact: true })
          .fill("Pause Plover 03");
        await assistant.getByRole("button", { name: "Send message", exact: true }).click();
        await expect(
          assistant.getByRole("button", { name: "Approve command", exact: true }),
        ).toBeVisible();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(8);
        await assistant.getByRole("button", { name: "Approve command", exact: true }).click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(7);
        await expect(
          assistant.getByRole("button", { name: "Applied", exact: true }),
        ).toBeDisabled();
        await assistant.getByRole("button", { name: "Undo last action", exact: true }).click();
        await expect(tracker.locator(".robot-dash-runs > li")).toHaveCount(8);
        await screenshot(page, info, "robot-beacon-approval-undo");
        if (width === 390) {
          await page.keyboard.press("Escape");
          await expect(
            page.getByRole("button", { name: "Open fleet assistant", exact: true }),
          ).toBeFocused();
        }
        expect(faults.pageErrors).toEqual([]);
        expect(faults.consoleErrors).toEqual([]);
      });

      test("Role permissions and team availability survive actual settings navigation", async ({
        page,
        baseURL,
      }, info) => {
        const faults = failures(page);
        await enter(page, baseURL, primitive, "/settings?tab=team");
        await select(page, "Operator Robots", "View");
        await page.getByRole("link", { name: "Operator", exact: true }).click();
        await expect(
          page.getByRole("combobox", { name: "Operator Robots", exact: true }),
        ).toContainText("View");
        await choice(page.locator(".robot-fleet-detail-header"), "People").click();
        await page.getByRole("switch", { name: "On shift for Ari Bennett", exact: true }).uncheck();
        await page.getByRole("link", { name: "Back to team", exact: true }).click();
        await expect(
          page.getByRole("switch", { name: "On shift for Ari Bennett", exact: true }),
        ).not.toBeChecked();
        await expect(
          page.getByRole("combobox", { name: "Operator Robots", exact: true }),
        ).toContainText("View");
        await screenshot(page, info, "robot-settings-shared-permissions-and-shift");
        expect(faults.pageErrors).toEqual([]);
        expect(faults.consoleErrors).toEqual([]);
      });

      test("Unavailable external streets use actual local vectors, markers and accessible map controls", async ({
        page,
        baseURL,
      }, info) => {
        const faults = failures(page);
        let blocked = 0;
        // Fail only the external basemap transport. Main-site JS and the actual
        // MapLibre worker still load normally; no fabricated map response is returned.
        await page.route("https://tiles.openfreemap.org/**", async (route) => {
          blocked++;
          await route.abort("internetdisconnected");
        });
        await enter(page, baseURL, primitive, "/map");
        const map = page.locator(".robot-fleet-map-canvas");
        await expect(map).toHaveAttribute("data-ready", "true");
        await expect(map).toHaveAttribute("data-basemap", "schematic");
        expect(blocked).toBeGreaterThan(0);
        await expect(map.locator("canvas")).toBeVisible();
        await expect(map.locator(".robot-fleet-map-marker")).toHaveCount(18);
        await expect(page.getByText("Street basemap unavailable", { exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Dismiss street map notice", exact: true }).click();
        await page.getByRole("button", { name: "Fit fleet", exact: true }).click();
        await page.getByRole("button", { name: "Cairn 01, On a run", exact: true }).click();
        let selection = page.getByRole("region", { name: "Selected robot Cairn 01", exact: true });
        await selection.getByRole("button", { name: "Pause", exact: true }).click();
        await expect(
          page.getByRole("button", { name: "Cairn 01, Paused", exact: true }),
        ).toHaveAttribute("aria-pressed", "true");
        await selection.getByRole("button", { name: "Resume", exact: true }).click();
        await page.getByRole("tab", { name: "Zones", exact: true }).click();
        await expect(page.locator(".robot-fleet-map-legend")).toContainText("Schematic");
        await expect(page.locator(".robot-fleet-map-legend")).toContainText(
          "Service area boundaries",
        );
        await page.getByRole("tab", { name: "Heatmap", exact: true }).click();
        await expect(page.locator(".robot-fleet-map-legend")).toContainText(
          "Current robot density",
        );
        const list = page.locator(".robot-fleet-map-accessible");
        await list.locator("summary").click();
        await list.getByRole("button", { name: "Plover 03 · On a run", exact: true }).click();
        selection = page.getByRole("region", { name: "Selected robot Plover 03", exact: true });
        await expect(selection).toBeVisible();
        await list.locator("summary").click();
        await screenshot(page, info, "robot-unavailable-streets-real-vector-map");
        expect(faults.pageErrors).toEqual([]);
        expect(
          faults.consoleErrors.filter(
            (message) => !/ERR_INTERNET_DISCONNECTED|GPU stall due to ReadPixels/.test(message),
          ),
        ).toEqual([]);
      });
    });
  }
}
