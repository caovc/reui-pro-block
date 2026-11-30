// Original Bricklane retail records. Currency uses integer cents; stock uses
// whole units. The fixed demo clock keeps procurement and homepage totals aligned.
export const merchantAsOf = "2026-11-24T12:00:00.000Z";
export const merchantCategories = [
  "Audio",
  "Coffee",
  "Headphones",
  "Personal Care",
  "Smart Home",
  "Wireless",
  "Workspace",
  "Monitors",
  "Lighting",
  "Gaming",
  "Kitchen",
  "Tableware",
] as const;
export const merchantCollections = ["Core", "Premium", "Limited", "Seasonal"] as const;
export type MerchantBuyer = { id: string; name: string; initials: string };
export type MerchantCategory = (typeof merchantCategories)[number];
export type MerchantStockStatus = "in-stock" | "low-stock" | "out-of-stock" | "backordered";
export type MerchantReceiptChannel = "direct-store" | "dc" | "vendor" | "seasonal";
export type MerchantSupplier = { id: string; name: string };
export type MerchantSku = {
  id: string;
  sku: string;
  name: string;
  category: MerchantCategory;
  supplierId: string;
  assortment: (typeof merchantCollections)[number];
  notes: string;
  buyerId: string;
  stockAlerts: boolean;
  reorderAlerts: boolean;
  autoDraftPo: boolean;
  photoDataUrl?: string;
  onHand: number;
  eastOnHand?: number;
  reorderPoint: number;
  dailyDemand: number;
  unitCostCents: number;
  unitPriceCents: number;
  salesUnits28: number;
  salesUnitsPrior28: number;
  backordered: boolean;
};
export type MerchantReceipt = {
  id: string;
  batchId: string;
  skuId: string;
  source: string;
  channel: MerchantReceiptChannel;
  units: number;
  unitCostCents: number;
  status: "expected" | "received";
  expectedAt: string;
  receivedAt?: string;
  destination?: string;
};
export type MerchantStore = {
  id: string;
  name: string;
  capacity: number;
  available: number;
  targetBps: number;
};
export type MerchantInventoryBook = {
  skus: MerchantSku[];
  suppliers: MerchantSupplier[];
  buyers: MerchantBuyer[];
  receipts: MerchantReceipt[];
  stores: MerchantStore[];
};
export type MerchantSkuDraft = Omit<MerchantSku, "id" | "salesUnits28" | "salesUnitsPrior28">;
export type MerchantStockLine = { skuId: string; units: number; unitCostCents: number };
export type MerchantStockOperation = {
  id: string;
  lines: MerchantStockLine[];
  source?: string;
  channel?: MerchantReceiptChannel;
  destination?: string;
};
export type MerchantInventoryFilters = {
  search?: string;
  category?: string;
  supplierId?: string;
  status?: MerchantStockStatus | "all";
};
export const merchantStatusLabels: Record<MerchantStockStatus, string> = {
  "in-stock": "In stock",
  "low-stock": "Low stock",
  "out-of-stock": "Out of stock",
  backordered: "Backordered",
};
export const merchantReceiptLabels: Record<MerchantReceiptChannel, string> = {
  "direct-store": "Direct to store",
  dc: "DC replenishment",
  vendor: "Vendor shipments",
  seasonal: "Season drop",
};
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
function whole(value: number, label: string, positive = false) {
  if (!Number.isSafeInteger(value) || value < (positive ? 1 : 0) || value > 1_000_000_000)
    throw new Error(`${label} must be ${positive ? "a positive" : "a non-negative"} whole number.`);
  return value;
}
function validDate(value: string) {
  if (!Number.isFinite(Date.parse(value))) throw new Error("Choose a valid delivery date.");
  return value;
}
export function merchantSkuStatus(sku: MerchantSku): MerchantStockStatus {
  return sku.onHand === 0
    ? sku.backordered
      ? "backordered"
      : "out-of-stock"
    : sku.onHand < sku.reorderPoint
      ? "low-stock"
      : "in-stock";
}
export function merchantDaysOfCover(sku: MerchantSku) {
  return sku.onHand > 0 && sku.dailyDemand > 0 ? Math.floor(sku.onHand / sku.dailyDemand) : null;
}
// Expected receipt quantities are the shared source for open purchase orders.
// Keep the cached SKU flag aligned after stock counts and inbound transitions,
// without changing either location's quantities or historical receipt events.
export function reconcileMerchantStock(book: MerchantInventoryBook): MerchantInventoryBook {
  const pending = new Set(
    book.receipts
      .filter((receipt) => receipt.status === "expected" && receipt.units > 0)
      .map((receipt) => receipt.skuId),
  );
  let changed = false;
  const skus = book.skus.map((sku) => {
    const backordered = sku.onHand === 0 && pending.has(sku.id);
    if (sku.backordered === backordered) return sku;
    changed = true;
    return { ...sku, backordered };
  });
  return changed ? { ...book, skus } : book;
}
export function createMerchantInventoryBook(): MerchantInventoryBook {
  const suppliers: MerchantSupplier[] = [
    { id: "harborline", name: "Harborline Wholesale" },
    { id: "mapleworks", name: "Mapleworks Supply" },
    { id: "rook", name: "Rook Trading" },
    { id: "orchard", name: "Orchard Partners" },
    { id: "westbay", name: "Westbay Distribution" },
    { id: "mariner", name: "Mariner Goods" },
  ];
  const buyers: MerchantBuyer[] = [
    { id: "nora", name: "Nora Vale", initials: "NV" },
    { id: "eli", name: "Eli Reed", initials: "ER" },
    { id: "mara", name: "Mara West", initials: "MW" },
  ];
  const definitions: [string, MerchantCategory, number, number, number, number, number][] = [
    ["Cove Wireless Speaker", "Audio", 96, 40, 3, 4800, 8900],
    ["Harbor Studio Headphones", "Headphones", 82, 24, 2, 7600, 12900],
    ["Tern Pour-over Set", "Coffee", 216, 60, 8, 2400, 4900],
    ["Ridge Everyday Trimmer", "Personal Care", 184, 70, 7, 3100, 6900],
    ["Beacon Home Sensor", "Smart Home", 138, 45, 5, 2800, 5900],
    ["Current Mesh Router", "Wireless", 72, 30, 2, 8500, 14900],
    ["Form Desk Stand", "Workspace", 154, 50, 6, 1900, 3900],
    ["Vista 27 Display", "Monitors", 63, 20, 2, 16900, 27900],
    ["Lark Task Light", "Lighting", 118, 35, 4, 4200, 7900],
    ["Arc Game Controller", "Gaming", 146, 40, 5, 3600, 6900],
    ["Pine Counter Scale", "Kitchen", 204, 60, 8, 1700, 3500],
    ["Loop Stoneware Bowl", "Tableware", 312, 100, 12, 1500, 3200],
    ["Vale Espresso Grinder", "Coffee", 87, 25, 3, 11000, 19900],
    ["Drift Sound Bar", "Audio", 54, 20, 2, 13600, 22900],
    ["Palm Compact Keyboard", "Workspace", 129, 40, 5, 5100, 9500],
    ["Dune Pocket Speaker", "Audio", 28, 45, 4, 2900, 5500],
    ["Birch Filter Beans", "Coffee", 68, 140, 14, 1300, 2500],
    ["Contour Noise-cancel Headset", "Headphones", 19, 35, 4, 9200, 15900],
    ["Morrow Skin Brush", "Personal Care", 46, 60, 8, 1800, 3900],
    ["Haven Smart Plug", "Smart Home", 34, 80, 8, 1400, 2900],
    ["Coast Range Extender", "Wireless", 17, 30, 3, 4100, 7900],
    ["Slate Cable Tray", "Workspace", 26, 60, 7, 1600, 3500],
    ["Fold Reading Light", "Lighting", 21, 45, 5, 2100, 4500],
    ["Meridian 24 Display", "Monitors", 0, 15, 2, 12800, 21900],
    ["Fjord Hand Blender", "Kitchen", 0, 30, 4, 3900, 7900],
    ["Trace Gaming Mouse", "Gaming", 0, 35, 5, 3400, 6500],
    ["Orbit Serving Set", "Tableware", 0, 40, 6, 5800, 10900],
    ["Nest Mini Camera", "Smart Home", 0, 25, 4, 4600, 8900],
    ["Fern Coffee Brewer", "Coffee", 0, 20, 3, 7200, 13900],
  ];
  const skus = definitions.map(
    (
      [name, category, onHand, reorderPoint, dailyDemand, unitCostCents, unitPriceCents],
      index,
    ): MerchantSku => ({
      id: `merchant-sku-${index + 1}`,
      sku: `BL-SKU-${String(1001 + index)}`,
      name,
      category,
      supplierId:
        index >= 23
          ? ["harborline", "harborline", "mapleworks", "mapleworks", "rook", "orchard"][index - 23]
          : suppliers[index % suppliers.length].id,
      assortment: merchantCollections[index % merchantCollections.length],
      notes: "",
      buyerId: buyers[index % buyers.length].id,
      stockAlerts: true,
      reorderAlerts: true,
      autoDraftPo: false,
      onHand,
      eastOnHand: Math.floor(onHand / 3),
      reorderPoint,
      dailyDemand,
      unitCostCents,
      unitPriceCents,
      salesUnits28: Math.round(dailyDemand * 28 * (0.85 + (index % 5) * 0.08)),
      salesUnitsPrior28: Math.round(dailyDemand * 28 * (0.8 + ((index + 2) % 5) * 0.1)),
      backordered: false,
    }),
  );
  const channels = Object.keys(merchantReceiptLabels) as MerchantReceiptChannel[];
  const receipts: MerchantReceipt[] = skus.slice(0, 20).flatMap((sku, index) => {
    const channel = channels[index % channels.length];
    return [
      {
        id: `received-nov-${index + 1}`,
        batchId: `received-nov-${index + 1}`,
        skuId: sku.id,
        source: merchantReceiptLabels[channel],
        channel,
        units: 24 + (index % 6) * 12,
        unitCostCents: sku.unitCostCents,
        status: "received" as const,
        expectedAt: `2026-11-${String(2 + index).padStart(2, "0")}T10:00:00.000Z`,
        receivedAt: `2026-11-${String(2 + index).padStart(2, "0")}T10:00:00.000Z`,
      },
      {
        id: `received-oct-${index + 1}`,
        batchId: `received-oct-${index + 1}`,
        skuId: sku.id,
        source: merchantReceiptLabels[channel],
        channel,
        units: 30 + (index % 5) * 10,
        unitCostCents: sku.unitCostCents,
        status: "received" as const,
        expectedAt: `2026-10-${String(2 + index).padStart(2, "0")}T10:00:00.000Z`,
        receivedAt: `2026-10-${String(2 + index).padStart(2, "0")}T10:00:00.000Z`,
      },
    ];
  });
  for (const [index, skuId] of [
    "merchant-sku-27",
    "merchant-sku-28",
    "merchant-sku-29",
  ].entries()) {
    const sku = skus.find((record) => record.id === skuId)!;
    receipts.push({
      id: `expected-${index + 1}`,
      batchId: `expected-${index + 1}`,
      skuId,
      source: `Inbound ${301 + index}`,
      channel: channels[index],
      units: 36 + index * 12,
      unitCostCents: sku.unitCostCents,
      status: "expected",
      expectedAt: `2026-11-${25 + index}T08:00:00.000Z`,
    });
  }
  const stores = Array.from({ length: 24 }, (_, index): MerchantStore => {
    const capacity = 240 + (index % 4) * 40;
    return {
      id: `store-${index + 1}`,
      name: `Store ${String(index + 1).padStart(2, "0")}`,
      capacity,
      available: capacity - (index < 20 ? 3 + (index % 7) : 24 + (index % 5)),
      targetBps: 9500,
    };
  });
  return reconcileMerchantStock({ skus, suppliers, buyers, receipts, stores });
}
export function selectMerchantSkus(
  book: MerchantInventoryBook,
  filters: MerchantInventoryFilters = {},
) {
  const query = filters.search?.trim().toLowerCase();
  return book.skus.filter(
    (sku) =>
      (!filters.category || filters.category === "all" || sku.category === filters.category) &&
      (!filters.supplierId ||
        filters.supplierId === "all" ||
        sku.supplierId === filters.supplierId) &&
      (!filters.status || filters.status === "all" || merchantSkuStatus(sku) === filters.status) &&
      (!query ||
        [
          sku.name,
          sku.sku,
          sku.category,
          book.suppliers.find((supplier) => supplier.id === sku.supplierId)?.name ?? "",
        ].some((value) => value.toLowerCase().includes(query))),
  );
}
export function readMerchantInventorySummary(book: MerchantInventoryBook) {
  const statusCounts: Record<MerchantStockStatus, number> = {
    "in-stock": 0,
    "low-stock": 0,
    "out-of-stock": 0,
    backordered: 0,
  };
  book.skus.forEach((sku) => statusCounts[merchantSkuStatus(sku)]++);
  const totalShelves = sum(book.stores.map((store) => store.capacity));
  const availableShelves = sum(book.stores.map((store) => store.available));
  const shortages = book.suppliers
    .map((supplier) => ({
      ...supplier,
      count: book.skus.filter((sku) => sku.supplierId === supplier.id && sku.onHand === 0).length,
    }))
    .filter((supplier) => supplier.count > 0)
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name));
  const pending = book.receipts
    .filter((receipt) => receipt.status === "expected" && receipt.units > 0)
    .sort((left, right) => left.expectedAt.localeCompare(right.expectedAt));
  return {
    total: book.skus.length,
    stocked: statusCounts["in-stock"] + statusCounts["low-stock"],
    atZero: statusCounts["out-of-stock"] + statusCounts.backordered,
    statusCounts,
    availableShelves,
    totalShelves,
    availabilityBps: totalShelves ? Math.round((availableShelves / totalShelves) * 10000) : null,
    onTargetStores: book.stores.filter(
      (store) =>
        store.capacity > 0 && (store.available / store.capacity) * 10000 >= store.targetBps,
    ).length,
    totalStores: book.stores.length,
    shortages,
    worstSupplier: shortages[0] ?? null,
    nextDelivery: pending[0]
      ? { ...pending[0], sku: book.skus.find((sku) => sku.id === pending[0].skuId)! }
      : null,
    dueWithinThreeDays: pending.filter(
      (receipt) =>
        Date.parse(receipt.expectedAt) >= Date.parse(merchantAsOf) &&
        Date.parse(receipt.expectedAt) <= Date.parse(merchantAsOf) + 3 * 86400000,
    ).length,
  };
}
export function addMerchantSku(
  book: MerchantInventoryBook,
  draft: MerchantSkuDraft,
): MerchantInventoryBook {
  if (!draft.name.trim() || !draft.sku.trim()) throw new Error("Enter a SKU name and code.");
  if (book.skus.some((sku) => sku.sku.toLowerCase() === draft.sku.trim().toLowerCase()))
    throw new Error("That SKU code already exists.");
  if (!merchantCategories.includes(draft.category))
    throw new Error("Choose an available category.");
  if (!book.suppliers.some((supplier) => supplier.id === draft.supplierId))
    throw new Error("Choose an available supplier.");
  if (!merchantCollections.includes(draft.assortment))
    throw new Error("Choose an available collection.");
  if (!book.buyers.some((buyer) => buyer.id === draft.buyerId))
    throw new Error("Choose an available buyer.");
  whole(draft.onHand, "On hand");
  whole(draft.eastOnHand ?? 0, "East DC stock");
  if ((draft.eastOnHand ?? 0) > draft.onHand)
    throw new Error("East DC stock cannot exceed total stock.");
  whole(draft.reorderPoint, "Reorder point");
  whole(draft.unitCostCents, "Unit cost");
  whole(draft.unitPriceCents, "Unit price");
  if (!Number.isFinite(draft.dailyDemand) || draft.dailyDemand < 0 || draft.dailyDemand > 1_000_000)
    throw new Error("Daily demand must be a non-negative number.");
  const next =
    Math.max(0, ...book.skus.map((sku) => Number(sku.id.replace("merchant-sku-", "")) || 0)) + 1;
  return reconcileMerchantStock({
    ...book,
    skus: [
      ...book.skus,
      {
        ...draft,
        id: `merchant-sku-${next}`,
        sku: draft.sku.trim(),
        name: draft.name.trim(),
        eastOnHand: draft.eastOnHand ?? 0,
        salesUnits28: 0,
        salesUnitsPrior28: 0,
        backordered: false,
      },
    ],
  });
}
function validateStockLines(
  book: MerchantInventoryBook,
  lines: MerchantStockLine[],
  allowZero: boolean,
) {
  const combined = new Set<string>();
  for (const line of lines) {
    if (!book.skus.some((sku) => sku.id === line.skuId))
      throw new Error("The SKU no longer exists.");
    if (combined.has(line.skuId)) throw new Error("Each SKU may occur only once per receipt.");
    combined.add(line.skuId);
    whole(line.units, "Receipt units", !allowZero);
    whole(line.unitCostCents, "Unit cost");
    if (!Number.isSafeInteger(line.units * line.unitCostCents))
      throw new Error("The receipt value exceeds the supported currency range.");
  }
}
export function recordMerchantInbound(
  book: MerchantInventoryBook,
  operation: MerchantStockOperation & { expectedAt: string },
): MerchantInventoryBook {
  if (!operation.id.trim()) throw new Error("An inbound reference is required.");
  validDate(operation.expectedAt);
  validateStockLines(book, operation.lines, true);
  const receipts = book.receipts.filter(
    (receipt) => receipt.batchId !== operation.id || receipt.status !== "expected",
  );
  return reconcileMerchantStock({
    ...book,
    receipts: [
      ...receipts,
      ...operation.lines
        .filter((line) => line.units > 0)
        .map((line) => ({
          ...line,
          id: `${operation.id}:${line.skuId}`,
          batchId: operation.id,
          source: operation.source ?? "Vendor shipment",
          channel: operation.channel ?? "vendor",
          status: "expected" as const,
          expectedAt: operation.expectedAt,
          destination: operation.destination ?? "Central DC",
        })),
    ],
  });
}
export function receiveMerchantStock(
  book: MerchantInventoryBook,
  operation: MerchantStockOperation & { receivedAt: string },
): MerchantInventoryBook {
  if (!operation.id.trim()) throw new Error("A receipt reference is required.");
  if (
    book.receipts.some(
      (receipt) => receipt.batchId === operation.id && receipt.status === "received",
    )
  )
    return book;
  validDate(operation.receivedAt);
  validateStockLines(book, operation.lines, false);
  if (!operation.lines.length) throw new Error("Choose at least one SKU to receive.");
  const units = new Map(operation.lines.map((line) => [line.skuId, line.units]));
  for (const sku of book.skus) {
    if (!units.has(sku.id)) continue;
    whole(sku.onHand + units.get(sku.id)!, "Resulting stock");
    whole(sku.eastOnHand ?? 0, "East DC stock");
    if ((sku.eastOnHand ?? 0) > sku.onHand)
      throw new Error("East DC stock cannot exceed total stock.");
  }
  return reconcileMerchantStock({
    ...book,
    skus: book.skus.map((sku) =>
      units.has(sku.id)
        ? {
            ...sku,
            onHand: sku.onHand + units.get(sku.id)!,
            eastOnHand:
              (sku.eastOnHand ?? 0) +
              (operation.destination === "East DC" ? units.get(sku.id)! : 0),
            backordered: false,
          }
        : sku,
    ),
    receipts: [
      ...book.receipts,
      ...operation.lines.map((line) => ({
        ...line,
        id: `${operation.id}:${line.skuId}`,
        batchId: operation.id,
        source: operation.source ?? "Vendor shipment",
        channel: operation.channel ?? "vendor",
        status: "received" as const,
        expectedAt: operation.receivedAt,
        receivedAt: operation.receivedAt,
        destination: operation.destination ?? "Central DC",
      })),
    ],
  });
}
export function merchantInventoryCsv(book: MerchantInventoryBook, rows: MerchantSku[] = book.skus) {
  const cell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return (
    [
      [
        "SKU",
        "Name",
        "Category",
        "Supplier",
        "Assortment",
        "On hand",
        "Reorder point",
        "Days of cover",
        "Status",
        "Unit cost (USD)",
        "Unit price (USD)",
      ],
      ...rows.map((sku) => [
        sku.sku,
        sku.name,
        sku.category,
        book.suppliers.find((supplier) => supplier.id === sku.supplierId)?.name ?? "",
        sku.assortment,
        sku.onHand,
        sku.reorderPoint,
        merchantDaysOfCover(sku),
        merchantStatusLabels[merchantSkuStatus(sku)],
        (sku.unitCostCents / 100).toFixed(2),
        (sku.unitPriceCents / 100).toFixed(2),
      ]),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
}

export function newMerchantSkuDraft(book: MerchantInventoryBook): MerchantSkuDraft {
  const next =
    Math.max(1000, ...book.skus.map((sku) => Number(sku.sku.replace("BL-SKU-", "")) || 0)) + 1;
  return {
    sku: `BL-SKU-${next}`,
    name: "",
    category: merchantCategories[0],
    supplierId: book.suppliers[0]?.id ?? "",
    assortment: "Core",
    notes: "",
    buyerId: book.buyers[0]?.id ?? "",
    stockAlerts: true,
    reorderAlerts: true,
    autoDraftPo: false,
    onHand: 0,
    eastOnHand: 0,
    reorderPoint: 50,
    dailyDemand: 5,
    unitCostCents: 0,
    unitPriceCents: 0,
    backordered: false,
  };
}
