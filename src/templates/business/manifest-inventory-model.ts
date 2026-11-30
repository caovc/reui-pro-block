import type { CatalogProduct } from "./catalog-data";

export type ManifestInventoryProduct = {
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  image: string;
};
export type ManifestStockLocation = { id: string; name: string };
export type ManifestStockSupplier = { id: string; name: string };
export type ManifestLocationStock = {
  locationId: string;
  bin: string;
  onHand: number;
  allocated: number;
};
export type ManifestStockItem = {
  id: string;
  productSku: string;
  sku: string;
  name: string;
  category: string;
  image: string;
  supplierId: string;
  reorderPoint: number;
  safetyStock: number;
  unitCostCents: number;
  dailyDemand: number;
  leadDays: number;
  packSize: number;
  discontinued: boolean;
  backordered: boolean;
  locations: ManifestLocationStock[];
};
export type ManifestStockStatus =
  | "In stock"
  | "Low stock"
  | "Out of stock"
  | "Backordered"
  | "Discontinued";
export type ManifestPurchaseOrder = {
  id: string;
  number: string;
  supplierId: string;
  locationId: string;
  status: "Draft" | "Received" | "Cancelled";
  raisedAt: string;
  expectedAt: string;
  receivedAt?: string;
  note: string;
  lines: { itemId: string; units: number; unitCostCents: number }[];
};
export type ManifestStockMovement = {
  id: string;
  batchId: string;
  itemId: string;
  locationId: string;
  at: string;
  delta: number;
  title: string;
  note: string;
  unitCostCents: number;
};
export type ManifestInventoryBook = {
  items: ManifestStockItem[];
  suppliers: ManifestStockSupplier[];
  locations: ManifestStockLocation[];
  orders: ManifestPurchaseOrder[];
  movements: ManifestStockMovement[];
};
export const manifestInventoryDay = "2026-11-30";
export const manifestStockStatuses: ManifestStockStatus[] = [
  "In stock",
  "Low stock",
  "Out of stock",
  "Backordered",
  "Discontinued",
];
export const manifestStatusVariant = (status: string) =>
  status === "In stock" || status === "Received"
    ? ("success-light" as const)
    : status === "Out of stock" || status === "Backordered"
      ? ("destructive-light" as const)
      : status === "Low stock" || status === "Draft"
        ? ("warning-light" as const)
        : ("secondary" as const);

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
function whole(value: number, label: string, positive = false) {
  if (!Number.isSafeInteger(value) || value < (positive ? 1 : 0) || value > 1_000_000_000)
    throw new Error(`${label} must be ${positive ? "a positive" : "a non-negative"} whole number.`);
  return value;
}
function locationExists(book: ManifestInventoryBook, id: string) {
  if (!book.locations.some((location) => location.id === id))
    throw new Error("Choose an existing stock location.");
}
function requireItem(book: ManifestInventoryBook, id: string) {
  const item = book.items.find((entry) => entry.id === id);
  if (!item) throw new Error("The SKU no longer exists.");
  return item;
}
export function readManifestStock(item: ManifestStockItem) {
  const onHand = sum(item.locations.map((location) => location.onHand));
  const allocated = sum(item.locations.map((location) => location.allocated));
  return { onHand, allocated, available: onHand - allocated };
}
export function manifestStockStatus(item: ManifestStockItem): ManifestStockStatus {
  const { available } = readManifestStock(item);
  return item.discontinued
    ? "Discontinued"
    : item.backordered
      ? "Backordered"
      : available === 0
        ? "Out of stock"
        : available <= item.reorderPoint
          ? "Low stock"
          : "In stock";
}
export function readManifestReorder(item: ManifestStockItem) {
  const { available } = readManifestStock(item);
  const deficit = Math.max(0, item.reorderPoint - available);
  const target = Math.max(
    item.reorderPoint * 2,
    item.safetyStock + item.dailyDemand * item.leadDays,
  );
  return {
    available,
    deficit,
    suggested: Math.ceil(Math.max(0, target - available) / item.packSize) * item.packSize,
    daysOfCover: item.dailyDemand > 0 ? Math.floor(available / item.dailyDemand) : null,
    urgency: available === 0 ? "Out of stock" : "Low stock",
  };
}
export function readManifestInventorySummary(book: ManifestInventoryBook) {
  const onHand = sum(book.items.map((item) => readManifestStock(item).onHand));
  const allocated = sum(book.items.map((item) => readManifestStock(item).allocated));
  const active = book.items.filter((item) => !item.discontinued);
  const dailyDemand = sum(active.map((item) => item.dailyDemand));
  const queue = active.filter((item) => readManifestStock(item).available <= item.reorderPoint);
  return {
    onHand,
    allocated,
    available: onHand - allocated,
    daysOfCover: dailyDemand
      ? sum(active.map((item) => readManifestStock(item).available)) / dailyDemand
      : null,
    averageLead: active.length ? sum(active.map((item) => item.leadDays)) / active.length : 0,
    queue,
    stockValueCents: sum(
      book.items.map((item) => readManifestStock(item).onHand * item.unitCostCents),
    ),
    statuses: manifestStockStatuses.map((status) => ({
      status,
      count: book.items.filter((item) => manifestStockStatus(item) === status).length,
    })),
  };
}

/** Original local variants keep the existing product totals and artwork. */
export function createManifestInventoryBook(
  products: ManifestInventoryProduct[],
): ManifestInventoryBook {
  const suppliers = [
    { id: "boreal", name: "Boreal Supply" },
    { id: "fieldstone", name: "Fieldstone Partners" },
    { id: "aspen", name: "Aspen Goods" },
    { id: "cobalt", name: "Cobalt Textiles" },
  ];
  const locations = [
    { id: "main", name: "Main warehouse" },
    { id: "east", name: "East depot" },
    { id: "shop", name: "City shop" },
  ];
  const items = products.flatMap((product, productIndex) => {
    whole(product.stock, "Opening stock");
    const parts = [
      product.stock - Math.floor(product.stock / 3) - Math.floor(product.stock / 4),
      Math.floor(product.stock / 3),
      Math.floor(product.stock / 4),
    ];
    return parts.map((onHand, variant): ManifestStockItem => {
      const index = productIndex * 3 + variant;
      const primary = Math.floor((onHand * 2) / 3);
      return {
        id: `manifest-stock-${index + 1}`,
        productSku: product.sku,
        sku: variant ? `${product.sku}-${variant === 1 ? "M" : "L"}` : product.sku,
        name: product.name,
        category: product.category,
        image: product.image,
        supplierId: suppliers[productIndex % suppliers.length].id,
        reorderPoint: 10 + (index % 5) * 5,
        safetyStock: 5 + (index % 4),
        unitCostCents: [1200, 1100, 6800, 4600, 5200, 2400][productIndex % 6],
        dailyDemand: 1 + (index % 3),
        leadDays: 10 + (index % 4) * 3,
        packSize: 10,
        discontinued: index === 17,
        backordered: index === 13 || index === 14,
        locations: [
          {
            locationId: locations[index % 3].id,
            onHand: primary,
            allocated: Math.min(primary, index % 3),
            bin: `ML-${index + 1}-A`,
          },
          {
            locationId: locations[(index + 1) % 3].id,
            onHand: onHand - primary,
            allocated: 0,
            bin: `ML-${index + 1}-B`,
          },
        ],
      };
    });
  });
  const orders = Array.from(
    { length: Math.min(12, items.length) },
    (_, index): ManifestPurchaseOrder => {
      const item = items[index];
      return {
        id: `manifest-po-${index + 1}`,
        number: `PO-ML-${4001 + index}`,
        supplierId: item.supplierId,
        locationId: locations[index % 3].id,
        status: index % 4 === 0 ? "Draft" : index % 4 === 3 ? "Cancelled" : "Received",
        raisedAt: `2026-11-${String(2 + index).padStart(2, "0")}`,
        expectedAt: index % 4 === 0 ? `2026-12-0${(index % 3) + 1}` : "",
        ...(index % 4 !== 0 && index % 4 !== 3
          ? { receivedAt: `2026-11-${String(12 + index).padStart(2, "0")}` }
          : {}),
        note: "",
        lines: [{ itemId: item.id, units: 10 + index * 2, unitCostCents: item.unitCostCents }],
      };
    },
  );
  const movements = items.flatMap((item) =>
    item.locations.map((location): ManifestStockMovement => ({
      id: `opening:${item.id}:${location.locationId}`,
      batchId: "opening-balance",
      itemId: item.id,
      locationId: location.locationId,
      at: manifestInventoryDay,
      delta: location.onHand,
      title: "Opening stock balance",
      note: `Original local stock recorded in ${location.bin}.`,
      unitCostCents: item.unitCostCents,
    })),
  );
  return { items, suppliers, locations, orders, movements };
}
export function manifestInventoryProducts(
  book: ManifestInventoryBook,
  products: ManifestInventoryProduct[],
) {
  return products.map((product) => ({
    ...product,
    stock: book.items.some((item) => item.productSku === product.sku)
      ? sum(
          book.items
            .filter((item) => item.productSku === product.sku)
            .map((item) => readManifestStock(item).onHand),
        )
      : product.stock,
  }));
}

export function adjustManifestStock(
  book: ManifestInventoryBook,
  input: {
    id: string;
    itemId: string;
    locationId: string;
    action: "add" | "remove" | "set";
    quantity: number;
    reason: string;
    note: string;
  },
) {
  if (book.movements.some((movement) => movement.batchId === input.id)) return book;
  if (!input.id.trim() || !input.reason.trim())
    throw new Error("An adjustment reference and reason are required.");
  const item = requireItem(book, input.itemId);
  locationExists(book, input.locationId);
  whole(input.quantity, "Quantity", input.action !== "set");
  const location = item.locations.find((entry) => entry.locationId === input.locationId) ?? {
    locationId: input.locationId,
    onHand: 0,
    allocated: 0,
    bin: "RECEIVING",
  };
  const next =
    input.action === "set"
      ? input.quantity
      : location.onHand + (input.action === "add" ? input.quantity : -input.quantity);
  whole(next, "Resulting stock");
  if (next < location.allocated)
    throw new Error("Stock cannot fall below the units already allocated at this location.");
  const locations = item.locations.some((entry) => entry.locationId === input.locationId)
    ? item.locations.map((entry) =>
        entry.locationId === input.locationId ? { ...entry, onHand: next } : entry,
      )
    : [...item.locations, { ...location, onHand: next }];
  return {
    ...book,
    items: book.items.map((entry) => (entry.id === item.id ? { ...entry, locations } : entry)),
    movements: [
      ...book.movements,
      {
        id: input.id,
        batchId: input.id,
        itemId: item.id,
        locationId: input.locationId,
        at: manifestInventoryDay,
        delta: next - location.onHand,
        title: `${input.reason}: ${next - location.onHand >= 0 ? "+" : ""}${next - location.onHand} units`,
        note: input.note.trim(),
        unitCostCents: item.unitCostCents,
      },
    ],
  };
}
export function transferManifestStock(
  book: ManifestInventoryBook,
  input: { id: string; itemId: string; from: string; to: string; units: number; note: string },
) {
  if (book.movements.some((movement) => movement.batchId === input.id)) return book;
  if (!input.id.trim()) throw new Error("A transfer reference is required.");
  const item = requireItem(book, input.itemId);
  locationExists(book, input.from);
  locationExists(book, input.to);
  if (input.from === input.to) throw new Error("Choose a different destination location.");
  whole(input.units, "Units", true);
  const from = item.locations.find((location) => location.locationId === input.from);
  if (!from || from.onHand - from.allocated < input.units)
    throw new Error("Only available units can move. Allocated units must stay at their location.");
  const to = item.locations.find((location) => location.locationId === input.to) ?? {
    locationId: input.to,
    onHand: 0,
    allocated: 0,
    bin: "RECEIVING",
  };
  whole(to.onHand + input.units, "Destination stock");
  const locations = [
    ...item.locations.filter(
      (location) => location.locationId !== input.from && location.locationId !== input.to,
    ),
    { ...from, onHand: from.onHand - input.units },
    { ...to, onHand: to.onHand + input.units },
  ];
  const names = (id: string) => book.locations.find((location) => location.id === id)!.name;
  const movements = [input.from, input.to].map((locationId, index) => ({
    id: `${input.id}:${index}`,
    batchId: input.id,
    itemId: item.id,
    locationId,
    at: manifestInventoryDay,
    delta: (index ? 1 : -1) * input.units,
    title: `Transferred ${input.units} units ${index ? "from " + names(input.from) : "to " + names(input.to)}`,
    note: input.note.trim(),
    unitCostCents: item.unitCostCents,
  }));
  return {
    ...book,
    items: book.items.map((entry) => (entry.id === item.id ? { ...entry, locations } : entry)),
    movements: [...book.movements, ...movements],
  };
}
export function updateManifestStockItem(
  book: ManifestInventoryBook,
  id: string,
  patch: Pick<ManifestStockItem, "supplierId" | "reorderPoint" | "safetyStock" | "unitCostCents">,
) {
  requireItem(book, id);
  if (!book.suppliers.some((supplier) => supplier.id === patch.supplierId))
    throw new Error("Choose a supplier.");
  whole(patch.reorderPoint, "Reorder point");
  whole(patch.safetyStock, "Safety stock");
  whole(patch.unitCostCents, "Unit cost");
  return {
    ...book,
    items: book.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  };
}
export function createManifestDraftOrders(
  book: ManifestInventoryBook,
  input: {
    id: string;
    locationId: string;
    expectedAt: string;
    note: string;
    lines: { itemId: string; units: number }[];
  },
) {
  if (book.orders.some((order) => order.id.startsWith(`${input.id}:`))) return book;
  if (!input.id.trim()) throw new Error("An order reference is required.");
  locationExists(book, input.locationId);
  if (
    input.expectedAt &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(input.expectedAt) ||
      !Number.isFinite(Date.parse(input.expectedAt)) ||
      new Date(input.expectedAt).toISOString().slice(0, 10) !== input.expectedAt)
  )
    throw new Error("Choose a valid expected delivery date.");
  if (!input.lines.length) throw new Error("Choose at least one SKU to order.");
  const seen = new Set<string>();
  const groups = new Map<string, ManifestPurchaseOrder["lines"]>();
  for (const line of input.lines) {
    const item = requireItem(book, line.itemId);
    whole(line.units, "Order quantity", true);
    if (seen.has(item.id)) throw new Error("Add each SKU only once.");
    if (item.discontinued) throw new Error("Discontinued SKUs cannot be ordered.");
    seen.add(item.id);
    groups.set(item.supplierId, [
      ...(groups.get(item.supplierId) ?? []),
      { ...line, unitCostCents: item.unitCostCents },
    ]);
  }
  const last = Math.max(
    4100,
    ...book.orders.map((order) => Number(order.number.split("-").at(-1)) || 0),
  );
  const orders = [...groups].map(([supplierId, lines], index): ManifestPurchaseOrder => ({
    id: `${input.id}:${index + 1}`,
    number: `PO-ML-${last + index + 1}`,
    supplierId,
    locationId: input.locationId,
    status: "Draft",
    raisedAt: manifestInventoryDay,
    expectedAt: input.expectedAt,
    note: input.note.trim(),
    lines,
  }));
  return { ...book, orders: [...orders, ...book.orders] };
}
export function applyManifestOrder(
  book: ManifestInventoryBook,
  id: string,
  action: "Receive" | "Cancel",
) {
  const order = book.orders.find((entry) => entry.id === id);
  if (!order) throw new Error("The purchase order no longer exists.");
  if (order.status !== "Draft") return book;
  locationExists(book, order.locationId);
  const seen = new Set<string>();
  if (!order.lines.length) throw new Error("The purchase order has no SKU lines.");
  for (const line of order.lines) {
    if (seen.has(line.itemId)) throw new Error("Receive each SKU only once.");
    seen.add(line.itemId);
    const item = requireItem(book, line.itemId);
    whole(line.units, "Receipt quantity", true);
    whole(line.unitCostCents, "Receipt unit cost");
    whole(readManifestStock(item).onHand + line.units, "Resulting stock");
  }
  const items =
    action === "Receive"
      ? book.items.map((item) => {
          const line = order.lines.find((entry) => entry.itemId === item.id);
          if (!line) return item;
          const old = item.locations.find(
            (location) => location.locationId === order.locationId,
          ) ?? { locationId: order.locationId, onHand: 0, allocated: 0, bin: "RECEIVING" };
          const location = { ...old, onHand: old.onHand + line.units };
          const onHand = readManifestStock(item).onHand;
          return {
            ...item,
            backordered: false,
            unitCostCents: Math.round(
              (onHand * item.unitCostCents + line.units * line.unitCostCents) /
                (onHand + line.units),
            ),
            locations: [
              ...item.locations.filter((entry) => entry.locationId !== order.locationId),
              location,
            ],
          };
        })
      : book.items;
  const movements =
    action === "Receive"
      ? order.lines.map((line): ManifestStockMovement => ({
          id: `receipt:${order.id}:${line.itemId}`,
          batchId: `receipt:${order.id}`,
          itemId: line.itemId,
          locationId: order.locationId,
          at: manifestInventoryDay,
          delta: line.units,
          title: `Received ${line.units} units on ${order.number}`,
          note:
            book.suppliers.find((supplier) => supplier.id === order.supplierId)?.name ?? order.note,
          unitCostCents: line.unitCostCents,
        }))
      : [];
  return {
    ...book,
    items,
    orders: book.orders.map((entry): ManifestPurchaseOrder =>
      entry.id === id
        ? {
            ...entry,
            status: action === "Receive" ? "Received" : "Cancelled",
            ...(action === "Receive" ? { receivedAt: manifestInventoryDay } : {}),
          }
        : entry,
    ),
    movements: [...book.movements, ...movements],
  };
}
export function queueManifestCount(book: ManifestInventoryBook, id: string, itemIds: string[]) {
  if (book.movements.some((movement) => movement.batchId === id)) return book;
  if (!id.trim() || !itemIds.length) throw new Error("Choose SKUs to count.");
  const items = [...new Set(itemIds)].map((itemId) => requireItem(book, itemId));
  const movements = items.map((item): ManifestStockMovement => ({
    id: `${id}:${item.id}`,
    batchId: id,
    itemId: item.id,
    locationId: item.locations[0]?.locationId ?? book.locations[0].id,
    at: manifestInventoryDay,
    delta: 0,
    title: `Cycle count requested ${id}`,
    note: "Count review queued. On-hand and allocated quantities are unchanged until a stock adjustment is recorded.",
    unitCostCents: item.unitCostCents,
  }));
  return { ...book, movements: [...book.movements, ...movements] };
}
export const manifestOrderTotal = (order: ManifestPurchaseOrder) =>
  sum(order.lines.map((line) => line.units * line.unitCostCents));
export const manifestOrderUnits = (order: ManifestPurchaseOrder) =>
  sum(order.lines.map((line) => line.units));
export const manifestInventoryMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
export function manifestReorderCsv(book: ManifestInventoryBook, items: ManifestStockItem[]) {
  const cell = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return (
    [
      [
        "SKU",
        "Product",
        "Available",
        "Reorder point",
        "Deficit",
        "Suggested PO",
        "Supplier",
        "Days of cover",
      ],
      ...items.map((item) => {
        const stock = readManifestReorder(item);
        return [
          item.sku,
          item.name,
          stock.available,
          item.reorderPoint,
          stock.deficit,
          stock.suggested,
          book.suppliers.find((supplier) => supplier.id === item.supplierId)?.name,
          stock.daysOfCover ?? "",
        ];
      }),
    ]
      .map((row) => row.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
}

// ProductEditor preserves row metadata while editing its visible variant fields.
type ManifestCatalogVariant = NonNullable<CatalogProduct["variantRows"]>[number] & {
  inventoryItemId?: string;
};
export type ManifestCatalogProduct = Omit<CatalogProduct, "variantRows"> & {
  inventoryProductSku: string;
  variantRows?: ManifestCatalogVariant[];
};
export type ManifestCommerceState = {
  book: ManifestInventoryBook;
  products: ManifestInventoryProduct[];
  catalog: ManifestCatalogProduct[];
};

export function manifestInventoryCatalog(
  book: ManifestInventoryBook,
  catalog: ManifestCatalogProduct[],
) {
  return catalog.map((product) => {
    const items = book.items.filter(
      (item) => item.productSku === product.inventoryProductSku && !item.discontinued,
    );
    const claimed = new Set<string>();
    return {
      ...product,
      stock: items.length
        ? sum(items.map((item) => readManifestStock(item).onHand))
        : product.stock,
      variantRows: product.variantRows?.map((variant, index) => {
        const item = variant.inventoryItemId
          ? items.find((entry) => entry.id === variant.inventoryItemId)
          : variant.sku.trim()
            ? items.find((entry) => entry.sku.trim() === variant.sku.trim())
            : items[index];
        if (!item || claimed.has(item.id)) return variant;
        claimed.add(item.id);
        return {
          ...variant,
          inventoryItemId: item.id,
          inventory: String(readManifestStock(item).onHand),
        };
      }),
    };
  });
}

function manifestCatalogKey(product?: CatalogProduct) {
  return (product as Partial<ManifestCatalogProduct> | undefined)?.inventoryProductSku;
}

function catalogPrice(product: CatalogProduct) {
  const price = Number(product.price.match(/[0-9.]+/)?.[0] ?? 0);
  whole(Math.round(price * 100), "Product price");
  return price;
}

function replaceManifestItemStock(item: ManifestStockItem, target: number, operationId: string) {
  whole(target, "Product inventory");
  const stock = readManifestStock(item);
  if (target < stock.allocated)
    throw new Error(`${item.sku} inventory cannot fall below its allocated units.`);
  let difference = target - stock.onHand;
  const locations = item.locations.map((location) => ({ ...location }));
  if (difference > 0) {
    let destination = locations.find((location) => location.locationId === "main");
    if (!destination) {
      destination = { locationId: "main", bin: "RECEIVING", onHand: 0, allocated: 0 };
      locations.push(destination);
    }
    destination.onHand += difference;
  } else if (difference < 0) {
    for (const location of locations) {
      const removed = Math.min(-difference, location.onHand - location.allocated);
      location.onHand -= removed;
      difference += removed;
    }
  }
  const movements = locations.flatMap((location): ManifestStockMovement[] => {
    const old =
      item.locations.find((entry) => entry.locationId === location.locationId)?.onHand ?? 0;
    const delta = location.onHand - old;
    return delta
      ? [
          {
            id: `${operationId}:${item.id}:${location.locationId}`,
            batchId: operationId,
            itemId: item.id,
            locationId: location.locationId,
            at: manifestInventoryDay,
            delta,
            title: `Catalog inventory: ${delta > 0 ? "+" : ""}${delta} units`,
            note: "Saved through the product catalog.",
            unitCostCents: item.unitCostCents,
          },
        ]
      : [];
  });
  return { item: { ...item, locations }, movements };
}

function saveManifestCatalogRecord(
  state: ManifestCommerceState,
  product: CatalogProduct,
  previous: CatalogProduct | undefined,
  operationId: string,
  seed = false,
) {
  const existingKey = manifestCatalogKey(previous);
  const matching = state.products.filter((entry) => entry.name === product.name);
  let productSku = existingKey ?? (seed && matching.length === 1 ? matching[0].sku : "");
  if (!productSku) {
    let index = state.catalog.length + 1;
    while (state.book.items.some((item) => item.productSku === `ML-PRODUCT-${index}`)) index++;
    productSku = `ML-PRODUCT-${index}`;
  }
  const oldItems = state.book.items.filter((item) => item.productSku === productSku);
  const activeOldItems = oldItems.filter((item) => !item.discontinued);
  const sourceVariants: ManifestCatalogVariant[] = product.variantRows?.length
    ? product.variantRows
    : !seed && product.variants > 0 && activeOldItems.length
      ? activeOldItems.map((item) => ({
          color: "",
          size: "",
          sku: item.sku,
          inventoryItemId: item.id,
          price: String(catalogPrice(product)),
          inventory: String(readManifestStock(item).onHand),
        }))
      : [
          {
            color: "",
            size: "",
            sku: activeOldItems[0]?.sku ?? "",
            inventoryItemId: activeOldItems[0]?.id,
            price: String(catalogPrice(product)),
            inventory: String(product.stock),
          },
        ];
  const claimed = new Set<string>();
  const targets = sourceVariants.map((variant) => {
    if (seed) return undefined;
    const old = variant.inventoryItemId
      ? oldItems.find((item) => item.id === variant.inventoryItemId)
      : variant.sku.trim()
        ? activeOldItems.find((item) => item.sku.trim() === variant.sku.trim())
        : undefined;
    if (variant.inventoryItemId && (!old || old.discontinued))
      throw new Error("The inventory variant no longer exists. Reload before saving.");
    if (old) {
      if (claimed.has(old.id)) throw new Error(`SKU ${old.sku} is already in use.`);
      claimed.add(old.id);
    }
    return old;
  });
  const occupied = new Set(
    state.book.items
      .filter((item) => item.productSku !== productSku)
      .map((item) => item.sku.trim()),
  );
  const existingSkus = new Set(state.book.items.map((item) => item.sku.trim()));
  const used = new Set<string>();
  for (const [index, variant] of sourceVariants.entries()) {
    const sku = variant.sku.trim();
    if (sku) {
      if (used.has(sku) || occupied.has(sku)) throw new Error(`SKU ${sku} is already in use.`);
      const owner = oldItems.find((item) => item.sku.trim() === sku);
      if (!seed && owner && owner.id !== targets[index]?.id)
        throw new Error(`SKU ${sku} is already in use.`);
      used.add(sku);
    }
    whole(Number(variant.inventory || 0), "Variant inventory");
    whole(Math.round(Number(variant.price || 0) * 100), "Variant price");
  }
  const variants = sourceVariants.map((variant, index) => {
    let sku = variant.sku.trim();
    if (!sku) {
      sku = targets[index]?.sku.trim() ?? "";
      if (sku && used.has(sku)) throw new Error(`SKU ${sku} is already in use.`);
      if (!sku) {
        let suffix = 1;
        do sku = `${productSku}-${String(suffix++).padStart(3, "0")}`;
        while (used.has(sku) || existingSkus.has(sku));
      }
      used.add(sku);
    }
    return { ...variant, sku };
  });
  whole(product.stock, "Product inventory");
  const supplierName = product.vendor.trim() || "Local supply";
  const existingSupplier = state.book.suppliers.find((supplier) => supplier.name === supplierName);
  const supplier = existingSupplier ?? {
    id: `manifest-catalog-supplier-${state.book.suppliers.length + 1}`,
    name: supplierName,
  };
  const itemIds = new Set(state.book.items.map((item) => item.id));
  const allocateItemId = () => {
    let suffix = 1;
    let id: string;
    do id = `manifest-catalog-stock:${productSku}:${suffix++}`;
    while (itemIds.has(id));
    itemIds.add(id);
    return id;
  };
  const movements: ManifestStockMovement[] = [];
  const items = variants.map((variant, index): ManifestStockItem => {
    const old = targets[index];
    const item: ManifestStockItem = {
      ...(old ?? {
        id: allocateItemId(),
        productSku,
        reorderPoint: 10,
        safetyStock: 5,
        unitCostCents: oldItems[0]?.unitCostCents ?? 0,
        dailyDemand: 1,
        leadDays: 14,
        packSize: 10,
        backordered: false,
        locations: [
          {
            locationId: "main",
            bin: `CAT-${state.catalog.length + 1}-${index + 1}`,
            onHand: 0,
            allocated: 0,
          },
        ],
      }),
      sku: variant.sku,
      name: product.name,
      category: product.category,
      image: product.image,
      supplierId: supplier.id,
      discontinued: false,
    };
    const result = replaceManifestItemStock(item, Number(variant.inventory || 0), operationId);
    movements.push(...result.movements);
    return result.item;
  });
  const removed = oldItems.filter((item) => !claimed.has(item.id));
  if (
    !seed &&
    removed.some((item) =>
      state.book.orders.some(
        (order) => order.status === "Draft" && order.lines.some((line) => line.itemId === item.id),
      ),
    )
  )
    throw new Error("Cancel open purchase orders before removing their SKU variants.");
  const archived = seed
    ? []
    : removed.map((item) => {
        const result = replaceManifestItemStock(item, 0, operationId);
        movements.push(...result.movements);
        return { ...result.item, discontinued: true };
      });
  const removedIds = new Set(removed.map((item) => item.id));
  const catalogProduct = {
    ...product,
    inventoryProductSku: productSku,
    variantRows: product.variantRows?.length
      ? variants.map((variant, index) => ({ ...variant, inventoryItemId: items[index].id }))
      : product.variantRows,
    stock: sum(items.map((item) => readManifestStock(item).onHand)),
  };
  if (!movements.length)
    movements.push({
      id: `${operationId}:catalog`,
      batchId: operationId,
      itemId: items[0].id,
      locationId: items[0].locations[0].locationId,
      at: manifestInventoryDay,
      delta: 0,
      title: "Catalog item saved",
      note: "Product details saved without a stock change.",
      unitCostCents: items[0].unitCostCents,
    });
  const replacement = {
    sku: productSku,
    name: product.name,
    category: product.category,
    image: product.image,
    price: catalogPrice(product),
    stock: catalogProduct.stock,
  };
  return {
    book: {
      ...state.book,
      suppliers: existingSupplier ? state.book.suppliers : [...state.book.suppliers, supplier],
      items: [
        ...state.book.items.filter((item) => item.productSku !== productSku),
        ...items,
        ...archived,
      ],
      movements: [
        ...state.book.movements.filter((movement) => !seed || !removedIds.has(movement.itemId)),
        ...movements,
      ],
      orders: seed
        ? state.book.orders.map((order) => ({
            ...order,
            lines: order.lines.map((line) =>
              removedIds.has(line.itemId) ? { ...line, itemId: items[0].id } : line,
            ),
          }))
        : state.book.orders,
    },
    products: state.products.some((entry) => entry.sku === productSku)
      ? state.products.map((entry) => (entry.sku === productSku ? replacement : entry))
      : seed
        ? state.products
        : [replacement, ...state.products],
    catalog: existingKey
      ? state.catalog.map((entry) =>
          entry.inventoryProductSku === existingKey ? catalogProduct : entry,
        )
      : [catalogProduct, ...state.catalog],
  };
}

export function createManifestCommerceState(
  products: ManifestInventoryProduct[],
  catalog: CatalogProduct[],
): ManifestCommerceState {
  let state: ManifestCommerceState = {
    book: createManifestInventoryBook(products),
    products,
    catalog: [],
  };
  for (const product of catalog)
    state = saveManifestCatalogRecord(
      state,
      product,
      undefined,
      `catalog-opening:${state.catalog.length + 1}`,
      true,
    );
  return { ...state, catalog: state.catalog.toReversed() };
}

export function saveManifestCatalogProduct(
  state: ManifestCommerceState,
  product: CatalogProduct,
  previous: CatalogProduct | undefined,
  operationId: string,
) {
  if (state.book.movements.some((movement) => movement.batchId === operationId)) return state;
  return saveManifestCatalogRecord(state, product, previous, operationId);
}

export function restockManifestProduct(
  state: ManifestCommerceState,
  productSku: string,
  units: number,
  operationId: string,
) {
  const item = state.book.items.find(
    (entry) => entry.productSku === productSku && !entry.discontinued,
  );
  if (!item) throw new Error("This product has no active inventory SKU.");
  return {
    ...state,
    book: adjustManifestStock(state.book, {
      id: operationId,
      itemId: item.id,
      locationId: "main",
      action: "add",
      quantity: units,
      reason: "Dashboard restock",
      note: "Added through the product details.",
    }),
  };
}
