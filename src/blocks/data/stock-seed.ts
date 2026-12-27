import type { StockBook, StockLot } from "./stock-model.ts";

export type StockView = "ledger" | "reorder" | "health";
export const ledgerDate = "2026-03-21";
export const healthDate = "2025-07-31";

const suppliers = [
  "Aster Components",
  "Harbor Electronics",
  "Summit Manufacturing",
  "Fjord Supply",
  "Northline Logistics",
];
const locations = ["Main Warehouse", "East DC", "Store-Brooklyn"];

const audio = [
  ["SKU-00482", "Harbor Studio Pro", "Headphones", 0, 189, 14],
  ["SKU-00518", "Countertop Wireless Max", "Speakers", 0, 99, 12],
  ["SKU-00533", "Signal Orange Edition", "Headphones", 2, 129, 28],
  ["SKU-00560", "Rose Cloud Wireless", "Earbuds", 3, 79, 9],
  ["SKU-00574", "Tabletop Monitor One", "Speakers", 1, 115, 7],
  ["SKU-00591", "Mono Black Desk Set", "Speakers", 2, 240, 28],
  ["SKU-00604", "Whiteout Wireless", "Headphones", 4, 89, 21],
  ["SKU-00622", "Noir Archive Headset", "Headphones", 0, 165, 14],
  ["ACC-CBL-USBC", "Charging Cable USB-C", "Accessories", 1, 9, 7],
  ["ACC-TIP-MF", "Memory Foam Ear Tips", "Accessories", 3, 15, 9],
  ["SKU-00653", "Blue Harbor Mini", "Speakers", 4, 74, 21],
  ["ACC-CBL-RCA", "Stereo RCA Cable", "Accessories", 1, 14, 7],
  ["SKU-00674", "Copper Studio Lite", "Headphones", 0, 92, 12],
] as const;

function item(index: number, warehouse: number, bin: string): StockLot {
  const [sku, name, category, supplier, cost, leadDays] = audio[index];
  const location = locations[warehouse];
  return {
    sku,
    name,
    category,
    location,
    bin,
    leadDays,
    supplier: suppliers[supplier],
    id: sku + "@" + location,
    costCents: cost * 100,
    updated: ledgerDate,
    pack: 10,
    point: 0,
    allocated: 0,
    onHand: 0,
    inbound: 0,
    outbound: 0,
  };
}

const ledger = [
  [0, 0, "A-12-04-02-B", 482, 96, 150],
  [1, 0, "A-09-02-01-C", 214, 188, 120],
  [2, 1, "B-04-07-03-A", 0, 0, 80],
  [3, 2, "C-01-03-02-D", 138, 41, 60],
  [4, 0, "A-15-01-04-A", 36, 22, 90],
  [5, 1, "B-08-05-01-B", 312, 74, 100],
  [6, 0, "A-03-06-02-C", 0, 64, 110],
  [7, 2, "C-02-01-03-A", 58, 0, 0],
  [8, 1, "B-15-02-03-A", 196, 78, 200],
  [9, 0, "A-08-04-01-B", 490, 44, 180],
  [10, 2, "C-05-07-01-A", 208, 20, 75],
  [11, 1, "B-07-04-01-C", 0, 0, 65],
] as const;

function ledgerLots(): StockLot[] {
  return ledger.map(([index, warehouse, bin, onHand, allocated, point]) => ({
    ...item(index, warehouse, bin),
    onHand,
    allocated,
    point,
    inbound: Math.min(onHand + 16, index % 4 === 0 ? 120 : 60),
    outbound: index % 3 === 0 ? 24 : 16,
    discontinued: index === 7,
    expected: index === 6 ? 180 : index === 2 ? 100 : 0,
  }));
}

const queue = [
  [2, 0, 120, 20, 8],
  [8, 120, 200, 100, 10.5],
  [0, 32, 110, 20, 6],
  [1, 14, 90, 20, 4],
  [9, 8, 80, 10, 4],
  [6, 0, 70, 20, 5],
  [3, 6, 70, 10, 6],
  [10, 11, 60, 10, 3],
  [4, 4, 48, 10, 2],
  [5, 12, 50, 10, 3],
  [11, 32, 60, 10, 4],
  [12, 75, 90, 20, 5],
] as const;

function reorderLots(): StockLot[] {
  return queue.map(([index, onHand, point, pack, dailyDemand]) => {
    const location = ledger.find(([product]) => product === index);
    return {
      ...item(index, location?.[1] ?? 0, location?.[2] ?? "A-17-02-03-A"),
      onHand,
      point,
      pack,
      dailyDemand,
      expected: index === 8 ? 80 : index === 10 ? 50 : 0,
    };
  });
}

const sports = [
  ["PC-5678", "Premium Comfort Max", "Premium", "Hightide", 56, 15, 4, 125],
  ["SP-8901", "Sport Performance Pro", "Sports", "Prism", 78, 20, 6, 155],
  ["CR-1234", "Classic Retro Style", "Retro", "Soundway", 43, 11, 3, 85],
  ["AE-4567", "Adventure Explorer", "Adventure", "Finch", 29, 7, 12, 135],
  ["MS-7890", "Modern Street Elite", "Modern", "Merritt", 91, 28, 9, 175],
] as const;
const lines = ["", " Light", " Air", " Mid", " Plus"];
const levels = [
  [56, 78, 43, 29, 91],
  [0, 20, 39, 17, 88],
  [23, 0, 81, 42, 25],
  [30, 64, 78, 19, 0],
  [72, 61, 29, 53, 87],
];

function healthLots(): StockLot[] {
  return levels.flatMap((stock, series) =>
    sports.map(([base, name, category, supplier, units, incoming, outgoing, price], index) => {
      // Each line owns a complete SKU. A suffix on the parent code would
      // make a scan of the original item also select its four variants.
      const code = Number(base.slice(3)) + series;
      const sku = base.slice(0, 3) + String(code).padStart(4, "0");
      const updated = "2025-07-" + String(31 - series * sports.length - index).padStart(2, "0");
      return {
        id: sku,
        sku,
        name: name + lines[series],
        category,
        supplier,
        costCents: (price + series * 5) * 100,
        onHand: series ? stock[index] : units,
        inbound: incoming + series,
        outbound: stock[index] ? outgoing + series * 2 : units + incoming + series,
        allocated: 0,
        point: 30,
        pack: 5,
        location: locations[0],
        bin: "D-" + (index + 1) + "-" + (series + 1),
        leadDays: 7 + index,
        updated,
      };
    }),
  );
}

export function initialStock(view: StockView): StockBook {
  const lots = view === "ledger" ? ledgerLots() : view === "reorder" ? reorderLots() : healthLots();
  const movements =
    view === "ledger"
      ? lots.flatMap((lot) => [
          {
            lotId: lot.id,
            label: "Shipment dispatched",
            units: -lot.outbound,
            balance: lot.onHand,
            day: "2026-03-21",
          },
          {
            lotId: lot.id,
            label: "Supplier delivery",
            units: lot.inbound,
            balance: lot.onHand + lot.outbound,
            day: "2026-03-18",
          },
        ])
      : [];
  return { lots, movements, drafts: [] };
}
