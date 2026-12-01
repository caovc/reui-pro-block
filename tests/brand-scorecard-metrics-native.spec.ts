import { expect as baseExpect, test, type Locator, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  createMerchBook,
  reviewMonths,
  type MerchLine,
} from "../src/blocks/data/grid-advanced-merch-review-model.ts";

const expect = baseExpect.configure({ timeout: 5000 });
test.describe.configure({ timeout: 30000, retries: 0 });
test.use({ colorScheme: "light", deviceScaleFactor: 1, actionTimeout: 5000, trace: "on" });

type Metric = "markdownBps" | "netCents" | "marginBps" | "profitPerStyleCents";
const metricLabels: Record<Metric, string> = {
  markdownBps: "Markdown",
  netCents: "Net Sales",
  marginBps: "Gross Margin",
  profitPerStyleCents: "Profit per Style",
};
const originalBook = createMerchBook();
const selectedMonths = reviewMonths.slice(-12);
const originalBrands = [...originalBook.brands].sort((a, b) => a.name.localeCompare(b.name));
const metricIds = [
  "salesRank",
  "netCents",
  "growthBps",
  "orders",
  "averageOrderCents",
  "marginRank",
  "marginBps",
  "markdownBps",
  "returnBps",
  "profitPerStyleCents",
  "customersRank",
  "newCustomers",
  "repeatOrdersBps",
  "reviewRating",
  "stockRank",
  "sellThroughBps",
  "agedStockBps",
  "stockCostCents",
];
const monthLabel = (month: string) =>
  new Intl.DateTimeFormat("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }).format(
    new Date(month + "-01T00:00:00Z"),
  );
const valueLabel = (metric: Metric, value: number) =>
  metric === "netCents" || metric === "profitPerStyleCents"
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value / 100)
    : (value / 100).toFixed(1) + "%";

// Calculate the native oracle directly from the original records. Do not import
// the new monthly helper that the rendered consumer is meant to exercise.
function originalReadings(lines: MerchLine[], metric: Metric) {
  return selectedMonths.map((month) => {
    const records = lines.flatMap((line) => line.months.filter((record) => record.month === month));
    expect(records.length).toBe(lines.length);
    const sum = (key: "grossCents" | "returnedCents" | "discountCents" | "costCents") =>
      records.reduce((total, record) => total + record[key], 0);
    const eligible = sum("grossCents") - sum("returnedCents");
    const discounts = sum("discountCents");
    const net = eligible - discounts;
    const profit = net - sum("costCents");
    const value =
      metric === "netCents"
        ? net
        : metric === "markdownBps"
          ? Math.round((discounts / eligible) * 10000)
          : metric === "marginBps"
            ? Math.round((profit / net) * 10000)
            : Math.round(profit / records.length);
    expect(Number.isFinite(value)).toBe(true);
    return { month, value };
  });
}
function originalSummary(lines: MerchLine[], metric: Metric) {
  const readings = originalReadings(lines, metric);
  const ordered = readings.map((reading) => reading.value).sort((a, b) => a - b);
  const low = ordered[0];
  const high = ordered.at(-1)!;
  const median = (ordered[5] + ordered[6]) / 2;
  return {
    readings,
    low,
    median,
    high,
    lowMonths: readings.filter((reading) => reading.value === low).map((reading) => reading.month),
    highMonths: readings
      .filter((reading) => reading.value === high)
      .map((reading) => reading.month),
  };
}

const faults = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const errors: string[] = [];
  faults.set(page, errors);
  page.on("pageerror", (error) => errors.push(error.message));
});
test.afterEach(async ({ page }, info) => {
  await info.attach("brand-metrics-runtime-faults", {
    body: JSON.stringify(faults.get(page)),
    contentType: "application/json",
  });
  expect(faults.get(page)).toEqual([]);
});

async function open(
  page: Page,
  baseURL: string | undefined,
  primitive: "radix" | "base",
  width: number,
) {
  if (!baseURL) throw new Error("A frozen Brand metrics preview is required");
  const origin = new URL("./", baseURL);
  if (origin.pathname.endsWith("/base/")) origin.pathname = origin.pathname.slice(0, -5);
  const entry = new URL(primitive === "base" ? "base/" : "./", origin);
  const query = new URLSearchParams({
    preset: JSON.stringify({ primitive, style: "nova", mode: "light" }),
  });
  await page.setViewportSize({ width, height: width < 640 ? 844 : 1000 });
  await page.goto(entry.toString() + "#/preview/data-grid/advanced/data-grid-advanced-25?" + query);
  await expect(page.locator("html")).toHaveAttribute("data-ui-primitive", primitive);
  await expect(page.locator("html")).toHaveAttribute("data-ui-style", "nova");
  const root = page.locator('[data-merch-review="brand-scorecard"]');
  await expect(
    root
      .locator('[data-slot="frame-panel-title"]')
      .filter({ hasText: /^Brand trading scorecard$/ }),
  ).toBeVisible();
  await expect(root.locator('[data-slot="data-grid-table"]')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  return root;
}
async function bodySnapshot(root: Locator) {
  return root.locator("tbody tr[data-row-id]").evaluateAll((rows) =>
    rows.map((row) => ({
      id: row.getAttribute("data-row-id"),
      cells: Array.from((row as HTMLTableRowElement).cells, (cell) => cell.textContent?.trim()),
    })),
  );
}
async function exported(page: Page, root: Locator) {
  const waiting = page.waitForEvent("download");
  await root.getByRole("button", { name: "Export scorecard", exact: true }).click();
  const file = await (await waiting).path();
  if (!file) throw new Error("CSV download did not produce a file");
  return readFile(file, "utf8");
}
async function chooseMetric(page: Page, root: Locator, metric: Metric) {
  const trigger = root.getByRole("combobox", { name: "Chart metric", exact: true });
  await trigger.click();
  await page.getByRole("option", { name: metricLabels[metric], exact: true }).click();
  await expect(trigger).toContainText(metricLabels[metric]);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
  return trigger;
}
function brandPlot(root: Locator, id: string) {
  return root.locator('th[data-col-id="' + id + '"]').getByRole("img");
}
async function assertMonthlyPlots(root: Locator, metric: Metric) {
  const paints: Record<string, string> = {};
  for (const brand of originalBrands) {
    const lines = originalBook.lines.filter((line) => line.brandId === brand.id);
    const expected = originalSummary(lines, metric);
    const plot = brandPlot(root, brand.id);
    await expect(plot).toHaveCount(1);
    const label = await plot.getAttribute("aria-label");
    expect(label).toContain(brand.name);
    expect(label).toContain(metricLabels[metric]);
    for (const reading of expected.readings)
      expect(label).toContain(monthLabel(reading.month) + ": " + valueLabel(metric, reading.value));
    for (const name of ["Highest", "Median", "Lowest"]) expect(label).toContain(name);
    for (const value of [expected.low, expected.median, expected.high])
      expect(label).toContain(valueLabel(metric, value));
    const marks = await plot.locator("circle[data-point-id]").evaluateAll((nodes) =>
      nodes.map((node) => {
        const box = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return {
          id: node.getAttribute("data-point-id"),
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
          width: box.width,
          height: box.height,
          stroke: style.stroke,
          fill: style.fill,
          opacity: Number(style.opacity),
          fillOpacity: Number(style.fillOpacity),
        };
      }),
    );
    expect(marks.map((mark) => mark.id).sort()).toEqual(["high", "low", "median"]);
    for (const mark of marks) {
      expect(mark.width).toBeGreaterThan(0);
      expect(mark.height).toBeGreaterThan(0);
      expect(mark.opacity).toBeGreaterThan(0);
    }
    const high = marks.find((mark) => mark.id === "high")!;
    const low = marks.find((mark) => mark.id === "low")!;
    const median = marks.find((mark) => mark.id === "median")!;
    expect(high.y).toBeLessThanOrEqual(median.y);
    expect(median.y).toBeLessThanOrEqual(low.y);
    if (expected.high > expected.low) {
      expect(low.y - high.y).toBeGreaterThan(0);
      expect((low.y - median.y) / (low.y - high.y)).toBeCloseTo(
        (expected.median - expected.low) / (expected.high - expected.low),
        2,
      );
    }
    expect(median.fill).not.toBe("none");
    expect(median.fillOpacity).toBeGreaterThan(0);
    paints[brand.id] = median.fill;
  }
  expect(new Set(Object.values(paints)).size).toBe(originalBrands.length);
  return paints;
}
async function assertPortfolio(page: Page, root: Locator, metric: Metric) {
  const expected = originalSummary(originalBook.lines, metric);
  const summary = root.locator('[data-brand-summary="portfolio"]');
  await expect(summary).toHaveAttribute("data-metric", metric);
  const viewport = root
    .locator('[data-slot="data-grid-scroll-area"] [data-slot="scroll-area-viewport"]')
    .first();
  const before = await viewport.evaluate((node) => ({
    left: node.scrollLeft,
    width: node.clientWidth,
    max: node.scrollWidth - node.clientWidth,
  }));
  if (before.max > 1) {
    await viewport.hover({ position: { x: Math.min(220, before.width - 12), y: 120 } });
    await page.mouse.wheel(900, 0);
    await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBe(before.max);
  }
  await expect(summary).toBeVisible();
  for (const name of ["Highest", "Median", "Lowest"]) await expect(summary).toContainText(name);
  const description = await summary.evaluate((node) =>
    [node, ...node.querySelectorAll("[aria-label], [title]")]
      .map((element) =>
        [element.textContent, element.getAttribute("aria-label"), element.getAttribute("title")]
          .filter(Boolean)
          .join(" "),
      )
      .join(" "),
  );
  for (const value of [expected.high, expected.median, expected.low])
    expect(description).toContain(valueLabel(metric, value));
  for (const month of [...expected.highMonths, ...expected.lowMonths])
    expect(description).toContain(monthLabel(month));
  if (before.max > 1) {
    await viewport.hover({ position: { x: Math.min(220, before.width - 12), y: 120 } });
    await page.mouse.wheel(-900, 0);
    await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBe(before.left);
  }
  return expected;
}

for (const primitive of ["radix", "base"] as const) {
  for (const width of [390, 1440]) {
    test(
      "Brand25 " +
        primitive +
        " " +
        width +
        "px defaults to actual monthly Markdown and remembers chosen metrics",
      async ({ page, baseURL }, info) => {
        const root = await open(page, baseURL, primitive, width);
        const months = root.getByRole("button", { name: "Months", exact: true });
        const styles = root.getByRole("button", { name: "Styles", exact: true });
        const trigger = root.getByRole("combobox", { name: "Chart metric", exact: true });
        await expect(months).toHaveAttribute("aria-pressed", "true");
        await expect(styles).toHaveAttribute("aria-pressed", "false");
        await expect(trigger).toContainText("Markdown");
        const before = await bodySnapshot(root);
        expect(before.map((row) => row.id)).toEqual(metricIds);
        const csvBefore = await exported(page, root);
        const originalPaints = await assertMonthlyPlots(root, "markdownBps");
        const originalPortfolio = await assertPortfolio(page, root, "markdownBps");
        const plot = brandPlot(root, "bracken");
        await months.hover();
        const initialSvg = await renderedPlot(plot);
        const initialImage = await plot.screenshot();
        await info.attach("brand-metrics-initial-markdown", {
          body: initialImage,
          contentType: "image/png",
        });
        await page.screenshot({ path: info.outputPath("brand-metrics-initial-page.png") });

        const mark = plot.locator('circle[data-point-id="median"]');
        const target = await mark.evaluate((element) => {
          const box = element.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          const tracked = element as Element & { brandMetricPointer?: Promise<boolean> };
          tracked.brandMetricPointer = new Promise((resolve) => {
            element.addEventListener("pointerenter", (event) => resolve(event.isTrusted), {
              once: true,
            });
          });
          return {
            centerHit: hit === element || (!!hit && element.contains(hit)),
            box: box.toJSON(),
          };
        });
        expect(target.centerHit).toBe(true);
        await mark.hover();
        expect(
          await mark.evaluate(
            (element) =>
              (element as Element & { brandMetricPointer?: Promise<boolean> }).brandMetricPointer,
          ),
        ).toBe(true);
        const tooltip = page.locator(".brand-scorecard-month-tooltip");
        await expect(tooltip).toHaveCount(1);
        await expect(tooltip).toHaveAttribute("data-point-id", "median");
        await expect(tooltip).toBeVisible();
        await expect(tooltip).toContainText("Markdown by month");
        const expectedBrand = originalSummary(
          originalBook.lines.filter((line) => line.brandId === "bracken"),
          "markdownBps",
        );
        for (const value of [expectedBrand.high, expectedBrand.median, expectedBrand.low])
          await expect(tooltip).toContainText(valueLabel("markdownBps", value));
        for (const month of [...expectedBrand.highMonths, ...expectedBrand.lowMonths])
          await expect(tooltip).toContainText(monthLabel(month));
        await expect
          .poll(() => tooltip.evaluate((node) => getComputedStyle(node).opacity))
          .toBe("1");
        const tooltipPaint = await paintedText(tooltip);
        expect(tooltipPaint.fields.length).toBeGreaterThanOrEqual(4);
        for (const field of tooltipPaint.fields) {
          expect(field.painted).toBe(true);
          for (const box of field.boxes) {
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.right).toBeLessThanOrEqual(width);
            expect(box.y).toBeGreaterThanOrEqual(0);
            expect(box.bottom).toBeLessThanOrEqual(tooltipPaint.viewport.height);
            for (const clip of field.clips) {
              if (clip.x) {
                expect(box.x).toBeGreaterThanOrEqual(clip.box.x - 0.5);
                expect(box.right).toBeLessThanOrEqual(clip.box.right + 0.5);
              }
              if (clip.y) {
                expect(box.y).toBeGreaterThanOrEqual(clip.box.y - 0.5);
                expect(box.bottom).toBeLessThanOrEqual(clip.box.bottom + 0.5);
              }
            }
          }
        }
        await info.attach("brand-metrics-tooltip-paint", {
          body: JSON.stringify({ target, tooltipPaint }),
          contentType: "application/json",
        });
        await page.screenshot({ path: info.outputPath("brand-metrics-monthly-tooltip.png") });
        // Follow an actual pointer path out of the native tooltip grace region.
        await page.mouse.move(width - 8, (width < 640 ? 844 : 1000) - 8, { steps: 16 });
        await expect(tooltip).toBeHidden();
        await months.hover();
        await expect(tooltip).toBeHidden();

        await chooseMetric(page, root, "netCents");
        expect(await assertMonthlyPlots(root, "netCents")).toEqual(originalPaints);
        await assertPortfolio(page, root, "netCents");
        await months.hover();
        const netSvg = await renderedPlot(plot);
        expect(netSvg.nodes).not.toEqual(initialSvg.nodes);
        await styles.click();
        await expect(styles).toHaveAttribute("aria-pressed", "true");
        await expect(months).toHaveAttribute("aria-pressed", "false");
        await expect(trigger).toContainText("Profit per Style");
        await expect(styles).toBeFocused();
        expect(await bodySnapshot(root)).toEqual(before);
        await months.press("Enter");
        await expect(months).toHaveAttribute("aria-pressed", "true");
        await expect(trigger).toContainText("Net Sales");
        await expect(months).toBeFocused();
        await months.hover();
        expect(await renderedPlot(plot)).toEqual(netSvg);
        await chooseMetric(page, root, "marginBps");
        expect(await assertMonthlyPlots(root, "marginBps")).toEqual(originalPaints);
        await assertPortfolio(page, root, "marginBps");

        if (width === 1440) {
          await chooseMetric(page, root, "profitPerStyleCents");
          await expect(months).toHaveAttribute("aria-pressed", "true");
          await expect(styles).toHaveAttribute("aria-pressed", "false");
          expect(await assertMonthlyPlots(root, "profitPerStyleCents")).toEqual(originalPaints);
          await assertPortfolio(page, root, "profitPerStyleCents");
          await styles.click();
          await expect(styles).toHaveAttribute("aria-pressed", "true");
          await chooseMetric(page, root, "netCents");
          await expect(months).toHaveAttribute("aria-pressed", "true");
          await expect(styles).toHaveAttribute("aria-pressed", "false");
          expect(await assertMonthlyPlots(root, "netCents")).toEqual(originalPaints);
        }

        await chooseMetric(page, root, "markdownBps");
        expect(await assertMonthlyPlots(root, "markdownBps")).toEqual(originalPaints);
        expect(await assertPortfolio(page, root, "markdownBps")).toEqual(originalPortfolio);
        await months.hover();
        const restoredSvg = await renderedPlot(plot);
        const restoredImage = await plot.screenshot();
        await info.attach("brand-metrics-restored-markdown", {
          body: restoredImage,
          contentType: "image/png",
        });
        expect(restoredSvg).toEqual(initialSvg);
        await trigger.press("Enter");
        await expect(page.getByRole("option", { name: "Markdown", exact: true })).toHaveAttribute(
          "aria-selected",
          "true",
        );
        await page.keyboard.press("Escape");
        await expect(trigger).toHaveAttribute("aria-expanded", "false");
        await expect(trigger).toBeFocused();
        expect(await bodySnapshot(root)).toEqual(before);
        expect(await exported(page, root)).toBe(csvBefore);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        await info.attach("brand-metrics-independent-ledger", {
          body: JSON.stringify({
            selectedMonths,
            originalPaints,
            originalPortfolio,
            expectedBrand,
            initialSvg,
            restoredSvg,
            initialPngSha256: createHash("sha256").update(initialImage).digest("hex"),
            restoredPngSha256: createHash("sha256").update(restoredImage).digest("hex"),
          }),
          contentType: "application/json",
        });
      },
    );
  }
}

// Preserve every rendered SVG attribute and paint value. Canonicalize the two
// proven Recharts ID families and the three native Base Tooltip trigger IDs.
async function renderedPlot(plot: Locator) {
  return plot.evaluate((node) => {
    const svg = node.querySelector<SVGSVGElement>("svg.recharts-surface");
    if (!svg) throw new Error("Rendered plot SVG is required");
    const elements = [svg, ...svg.querySelectorAll("*")];
    const ids = new Map(
      elements
        .filter((element) => /^recharts\d+-clip$|^recharts-bar-_[a-zA-Z0-9:_-]+$/.test(element.id))
        .map((element, index) => [element.id, `generated-${index}`]),
    );
    for (const element of elements) {
      const pointId = element.getAttribute("data-point-id");
      if (
        element.localName === "circle" &&
        element.getAttribute("data-slot") === "tooltip-trigger" &&
        pointId !== null &&
        ["high", "low", "median"].includes(pointId) &&
        /^base-ui-_r_[a-z0-9]+_$/.test(element.id)
      )
        ids.set(element.id, `generated-native-tooltip-${pointId}`);
    }
    const reference = (value: string) =>
      value.replace(/url\((['"]?)([^)'"\s]+)\1\)/g, (full, _quote, url: string) => {
        const id = url.slice(url.lastIndexOf("#") + 1);
        return ids.has(id) ? `url(#${ids.get(id)})` : full;
      });
    const attribute = (name: string, value: string) => {
      if (name === "id" && ids.has(value)) return ids.get(value)!;
      if (["href", "xlink:href"].includes(name) && value.startsWith("#") && ids.has(value.slice(1)))
        return `#${ids.get(value.slice(1))}`;
      if (["aria-labelledby", "aria-describedby"].includes(name))
        return value
          .split(/\s+/)
          .map((id) => ids.get(id) ?? id)
          .join(" ");
      return reference(value);
    };
    const box = (element: Element) => {
      const r = element.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    const paint = [
      "fill",
      "fill-opacity",
      "fill-rule",
      "stroke",
      "stroke-width",
      "stroke-opacity",
      "stroke-dasharray",
      "stroke-dashoffset",
      "opacity",
      "filter",
      "clip-path",
      "transform",
      "transform-origin",
      "shape-rendering",
      "vector-effect",
      "display",
      "visibility",
      "font-family",
      "font-size",
      "font-weight",
      "letter-spacing",
    ];
    return {
      box: box(node),
      svgBox: box(svg),
      label: node.getAttribute("aria-label"),
      fonts: document.fonts.status,
      nodes: elements.map((element) => ({
        tag: element.localName,
        attributes: Object.fromEntries(
          [...element.attributes]
            .map((attr) => [attr.name, attribute(attr.name, attr.value)])
            .sort(([a], [b]) => a.localeCompare(b)),
        ),
        text: element.children.length ? null : element.textContent,
        paint: Object.fromEntries(
          paint.map((property) => [
            property,
            reference(getComputedStyle(element).getPropertyValue(property)),
          ]),
        ),
      })),
    };
  });
}

async function paintedText(tooltip: Locator) {
  return tooltip.evaluate((element) => {
    const rect = (box: DOMRect) => ({
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      right: box.right,
      bottom: box.bottom,
    });
    const fields = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) {
      const label = text.textContent?.trim() || "";
      if (!label) continue;
      let accessibilityCopy = false;
      let painted = true;
      const clips = [];
      for (let parent = text.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        const box = parent.getBoundingClientRect();
        // Native Radix Tooltip repeats its text in a one-pixel clipped
        // accessibility description. Inspect the actual painted copy.
        if (
          box.width <= 1 &&
          box.height <= 1 &&
          (style.overflow === "hidden" || style.clip !== "auto")
        )
          accessibilityCopy = true;
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          Number(style.opacity) === 0
        )
          painted = false;
        const x = /^(hidden|clip|scroll|auto)$/.test(style.overflowX);
        const y = /^(hidden|clip|scroll|auto)$/.test(style.overflowY);
        if (x || y) {
          const left = box.left + parent.clientLeft;
          const top = box.top + parent.clientTop;
          clips.push({
            tag: parent.tagName,
            className: parent.className,
            x,
            y,
            box: {
              x: left,
              y: top,
              right: left + parent.clientWidth,
              bottom: top + parent.clientHeight,
            },
          });
        }
      }
      if (accessibilityCopy) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      fields.push({ text: label, painted, boxes: Array.from(range.getClientRects(), rect), clips });
    }
    return {
      box: rect(element.getBoundingClientRect()),
      viewport: { width: innerWidth, height: innerHeight },
      fields,
    };
  });
}
