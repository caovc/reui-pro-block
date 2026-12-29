import { planningMoney } from "./grid-advanced-planning-common.ts";
import { validPlanningCount, type PlanningResult } from "./grid-advanced-planning-common.ts";
import { initialStock } from "./stock-seed.ts";
import { stockMetrics, stockRows, type StockRow } from "./stock-metrics.ts";
import { changeStock, type StockBook, type StockLot } from "./stock-model.ts";

export const reportDay = "2026-06-25";
export const periods = ["Last 7 days", "Last 30 days", "Last 90 days"] as const;
export type Period = (typeof periods)[number];
export type ProductFacts = { price: number; rating: number; reviews: number };
export type Catalog = { book: StockBook; facts: Record<string, ProductFacts> };
export const inventoryTags: Record<string, string[]> = {
  "SKU-00482": ["Studio", "Audio", "Premium"],
  "SKU-00518": ["Wireless", "Audio", "Core"],
  "SKU-00533": ["Wireless", "Limited"],
  "SKU-00560": ["Wireless", "Audio", "Seasonal"],
  "SKU-00574": ["Monitor", "Desktop", "Premium"],
  "SKU-00591": ["Studio", "Desktop"],
  "SKU-00604": ["Wireless", "Core"],
  "SKU-00622": ["Studio", "Limited"],
};
const warehouseSeed = [
  [412, 120, 52],
  [286, 100, 38],
  [24, 80, 6],
  [0, 50, 0],
  [18, 60, 4],
  [42, 90, 10],
  [31, 70, 8],
  [47, 75, 0, 55],
];
const retailSeed: [
  string,
  string,
  string,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
][] = [
  ["AP-1042", "Pima cotton crewneck", "Apparel", "Northline", 48, 24, 184, 60, 4.5, 312],
  ["FT-2081", "Linen low-top sneaker", "Footwear", "Aster Goods", 145, 72, 22, 40, 4, 184],
  ["OW-3014", "Quilted field jacket", "Outerwear", "Field Supply", 268, 132, 0, 25, 4.5, 96],
  ["AP-1156", "Recycled wool overshirt", "Apparel", "Maven & Co.", 198, 98, 96, 35, 4, 58],
  ["BG-4022", "Canvas weekender", "Bags", "Northline", 184, 92, 14, 20, 4.5, 142],
  ["AC-1018", "Walnut acetate frames", "Accessories", "Maven & Co.", 96, 52, 34, 15, 4, 50],
  ["HM-0506", "Cedar storage tray", "Home", "Northline", 44, 24, 15, 30, 3.5, 94],
  ["AW-3081", "Running vest", "Activewear", "Field Supply", 118, 59, 0, 20, 4, 77],
  ["DN-1176", "Washed blue jeans", "Denim", "Maven & Co.", 84, 44, 24, 30, 5, 167],
  ["FT-2172", "Canvas slip-on", "Footwear", "Aster Goods", 94, 47, 61, 35, 4, 100],
];

// Resolve the original SKU and category to their sheet position before any table sorting.
export const shopPhotos = new Map(retailSeed.map(([sku], index) => [sku, index]));
export const categoryPhotos = new Map<string, number>();
retailSeed.forEach(([, , category], index) => {
  if (!categoryPhotos.has(category)) categoryPhotos.set(category, index);
});

export function initialCatalog(shop: boolean): Catalog {
  const facts: Catalog["facts"] = {};
  const seed = initialStock("ledger");
  const lots = shop
    ? retailSeed.map(
        ([sku, name, category, supplier, price, cost, onHand, point, rating, reviews], index) => {
          facts[sku] = { price: 100 * price, rating, reviews };
          const location = seed.lots[index].location;
          return {
            id: sku + "@" + location,
            sku,
            name,
            category,
            supplier,
            location,
            bin: seed.lots[index].bin,
            leadDays: 14,
            costCents: 100 * cost,
            pack: 1,
            onHand,
            point,
            allocated: 0,
            inbound: 0,
            outbound: 0,
            updated: reportDay,
          };
        },
      )
    : warehouseSeed.map(([onHand, point, days, allocated = 0], index) => ({
        ...seed.lots[index],
        onHand,
        point,
        allocated,
        dailyDemand: days ? onHand / (days + 0.25) : 5,
        discontinued: false,
        expected: 0,
        updated: reportDay,
        inbound: 0,
        outbound: 0,
      }));
  return {
    book: {
      lots,
      movements: lots.map((lot) => ({
        lotId: lot.id,
        day: reportDay,
        units: lot.onHand,
        balance: lot.onHand,
        label: "Opening count",
      })),
      drafts: [],
    },
    facts,
  };
}

export const categories = [
  { name: "Apparel", revenue: 182400, units: 3789, delta: 8.2 },
  { name: "Footwear", revenue: 124100, units: 856, delta: 5.6 },
  { name: "Outerwear", revenue: 98700, units: 412, delta: -1.3 },
  { name: "Bags", revenue: 54900, units: 318, delta: 2.1 },
  { name: "Accessories", revenue: 42300, units: 1102, delta: 0.8 },
  { name: "Activewear", revenue: 38600, units: 742, delta: 6.4 },
  { name: "Denim", revenue: 31800, units: 489, delta: -0.6 },
  { name: "Home", revenue: 22400, units: 280, delta: 1.8 },
];

export type NewProduct = {
  name: string;
  sku: string;
  supplier: string;
  category: string;
  price: number | null;
  cost: number | null;
  point: number | null;
  onHand: number | null;
};
export const newProduct: NewProduct = {
  name: "",
  sku: "",
  supplier: "",
  category: "Apparel",
  price: 4800,
  cost: 2400,
  point: 15,
  onHand: 24,
};

export function addProduct(catalog: Catalog, product: NewProduct): PlanningResult<Catalog> {
  const { price, cost, onHand, point, category } = product;
  const sku = product.sku.trim().toUpperCase(),
    name = product.name.trim(),
    supplier = product.supplier.trim();
  if (!name) return { ok: false, error: "Enter the product name." };
  if (!/^[A-Z0-9][A-Z0-9-]{1,23}$/.test(sku))
    return { ok: false, error: "Use 2 to 24 letters, digits or hyphens for the SKU." };
  if (catalog.book.lots.some((row) => row.sku === sku))
    return { ok: false, error: "This SKU is already in the catalog." };
  if (!supplier) return { ok: false, error: "Enter the supplier name." };
  if (!categories.some((row) => row.name === category))
    return { ok: false, error: "Choose a category." };
  if (
    price === null ||
    cost === null ||
    !validPlanningCount(price) ||
    !validPlanningCount(cost) ||
    price < 1 ||
    cost < 1
  )
    return { ok: false, error: "Enter a positive price and unit cost up to $10,000." };
  if (
    onHand === null ||
    point === null ||
    !validPlanningCount(onHand) ||
    onHand > 100000 ||
    !validPlanningCount(point) ||
    point < 1 ||
    point > 100000
  )
    return {
      ok: false,
      error: "Enter up to 100,000 units and a positive reorder point up to 100,000.",
    };
  const location = "Main Warehouse";
  const lot: StockLot = {
    id: sku + "@" + location,
    sku,
    name,
    supplier,
    category,
    costCents: cost,
    location,
    bin: "Receiving",
    onHand,
    point,
    leadDays: 14,
    allocated: 0,
    inbound: 0,
    outbound: 0,
    pack: 1,
    updated: reportDay,
  };
  return {
    ok: true,
    value: {
      book: {
        ...catalog.book,
        lots: [lot, ...catalog.book.lots],
        movements: [
          { lotId: lot.id, label: "Opening count", day: reportDay, balance: onHand, units: onHand },
          ...catalog.book.movements,
        ],
      },
      facts: { ...catalog.facts, [sku]: { price, rating: 0, reviews: 0 } },
    },
  };
}

// Apply physical counts as stock movements, with the same capacity and
// reservation guards used by the warehouse ledger. A failed batch is atomic.
export function countLots(
  book: StockBook,
  counts: Record<string, number | null>,
): PlanningResult<StockBook> {
  let next = book;
  for (const lot of book.lots) {
    const count = counts[lot.id];
    if (count == null || !validPlanningCount(count))
      return { ok: false, error: "Enter a count for " + lot.sku + "." };
    const delta = count - lot.onHand;
    if (delta === 0) continue;
    const result = changeStock(
      next,
      [lot.id],
      { kind: delta > 0 ? "add" : "remove", units: Math.abs(delta), reason: "Cycle count" },
      reportDay,
    );
    if (!result.ok) return result;
    next = result.value;
  }
  return { ok: true, value: next };
}

const stockSummary = (rows: StockRow[]) => {
  const { count, value } = stockMetrics(rows);
  const tally = (status: string) => rows.filter((row) => row.status === status).length;
  return {
    count,
    value: value / 100,
    low: tally("Low stock"),
    out: tally("Out of stock"),
    back: tally("Backordered"),
    units: rows.reduce((sum, row) => sum + row.available, 0),
    cover: rows.reduce((sum, row) => sum + row.cover, 0),
  };
};
const baseline = [false, true].map((shop) => stockSummary(stockRows(initialCatalog(shop).book)));
export type OverviewStat = {
  name: string;
  detail: string;
  value: number;
  previous: number;
  delta: number;
  good: boolean;
  money: boolean;
};
export function inventorySummary(rows: StockRow[], shop: boolean, period: Period) {
  const current = stockSummary(rows),
    initial = baseline[Number(shop)];
  const count = (shop ? 1248 : 1284) + current.count - initial.count;
  const value = (shop ? 482000 : 847000) + current.value - initial.value;
  const low = (shop ? 38 : 37) + current.low - initial.low;
  const out = (shop ? 9 : 12) + current.out - initial.out;
  const back = (shop ? 0 : 52) + current.back - initial.back;
  const days = Math.round(68 + (current.cover - initial.cover) / count);
  const parts = [count - low - out - back, low, out, back];
  const index = periods.indexOf(period);
  function stat(
    name: string,
    detail: string,
    value: number,
    prior: number[],
    positive: boolean,
    money = false,
  ): OverviewStat {
    const previous = prior[index];
    const delta = Math.round((1000 * (value - previous)) / previous) / 10;
    return {
      name,
      detail,
      value,
      previous,
      delta,
      good: positive ? delta >= 0 : delta <= 0,
      money,
    };
  }
  const skus = stat(
    "Total SKUs",
    "Active catalog",
    count,
    shop ? [1235, 1198, 1184] : [1279, 1242, 1210],
    true,
  );
  const cost = stat(
    "Stock Value",
    "On-hand cost",
    value,
    shop ? [477000, 452000, 428000] : [836000, 806000, 790000],
    true,
    true,
  );
  const warning = stat("Low Stock", "Below reorder", low, [36, 34, 41], false);
  const stats = shop
    ? [skus, cost, warning, stat("Out Of Stock", "Unavailable", out, [8, 10, 16], false)]
    : [cost, skus, warning, stat("Days Cover", "Average runway", days, [69, 70, 58], false)];
  return { count, parts, stats, adjustment: current.units - initial.units };
}

export function inventoryPace(period: Period, units: number) {
  const days = [7, 30, 90][periods.indexOf(period)];
  const labels = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.parse(reportDay) - (days - i - 1) * 86400000);
    const x = i / (days - 1);
    return {
      day: labels.format(date),
      available:
        Math.round(18320 + 6350 * x + 650 * Math.cos(i * 1.71) - 550 * Math.sin(i * 0.69)) +
        (i === days - 1 ? units : 0),
      reserve: Math.round(7200 + 3100 * x + 360 * Math.sin(1.9 * i)),
    };
  });
}
export function compactStock(value: number, money = false) {
  return money
    ? "$" + (value / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "K"
    : value.toLocaleString("en-US");
}

export function money(cents: number) {
  return planningMoney(cents).replace(/\.00$/, "");
}
