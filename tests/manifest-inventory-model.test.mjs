import assert from "node:assert/strict";
import test from "node:test";
import {
  createManifestCommerceState,
  saveManifestCatalogProduct,
  restockManifestProduct,
  manifestInventoryCatalog,
  adjustManifestStock,
  applyManifestOrder,
  createManifestDraftOrders,
  createManifestInventoryBook,
  manifestInventoryProducts,
  manifestOrderTotal,
  manifestReorderCsv,
  manifestStockStatus,
  queueManifestCount,
  readManifestInventorySummary,
  readManifestReorder,
  readManifestStock,
  transferManifestStock,
  updateManifestStockItem,
} from "../src/templates/business/manifest-inventory-model.ts";
import {
  manifestPageHref,
  readManifestRoute,
} from "../src/templates/business/manifest-route-model.ts";

const products = [
  {
    name: "Local canvas bag",
    sku: "LOCAL-1",
    category: "Bags",
    price: 50,
    stock: 48,
    image: "original-local-artwork.svg",
  },
  {
    name: "Local wool layer",
    sku: "LOCAL-2",
    category: "Outerwear",
    price: 80,
    stock: 24,
    image: "original-local-artwork.svg",
  },
];
const initial = () => createManifestInventoryBook(products);

test("Manifest inventory original variants retain product totals and valid per-location allocations", () => {
  const book = initial();
  assert.equal(book.items.length, 6);
  assert.deepEqual(manifestInventoryProducts(book, products), products);
  for (const item of book.items) {
    const stock = readManifestStock(item);
    assert.equal(stock.available, stock.onHand - stock.allocated);
    for (const location of item.locations) assert.ok(location.onHand >= location.allocated);
  }
  assert.equal(readManifestInventorySummary(book).onHand, 72);
});
test("Manifest stock adjustments are immutable, idempotent, and cannot remove allocated stock", () => {
  const book = initial();
  const item = book.items[1];
  const location = item.locations[0];
  const input = {
    id: "adjust-proof",
    itemId: item.id,
    locationId: location.locationId,
    action: "add",
    quantity: 7,
    reason: "Restock",
    note: "Local receipt",
  };
  const original = structuredClone(book);
  const next = adjustManifestStock(book, input);
  assert.equal(readManifestStock(next.items[1]).onHand, readManifestStock(item).onHand + 7);
  assert.equal(next.movements.at(-1).delta, 7);
  assert.strictEqual(adjustManifestStock(next, input), next);
  assert.deepEqual(book, original);
  assert.throws(
    () =>
      adjustManifestStock(book, {
        ...input,
        id: "invalid-adjust",
        action: "set",
        quantity: location.allocated - 1,
      }),
    /whole number|allocated/,
  );
  assert.throws(() => adjustManifestStock(book, { ...input, quantity: 0.5 }), /whole/);
});
test("Manifest transfers conserve total stock, protect allocations, record both legs and dedupe", () => {
  const book = initial();
  const item = book.items[1];
  const from = item.locations[0];
  const input = {
    id: "transfer-proof",
    itemId: item.id,
    from: from.locationId,
    to: "main",
    units: 2,
    note: "Rebalance",
  };
  const next = transferManifestStock(book, input);
  assert.deepEqual(readManifestStock(next.items[1]), readManifestStock(item));
  assert.equal(
    next.items[1].locations.find((location) => location.locationId === from.locationId).onHand,
    from.onHand - 2,
  );
  assert.equal(
    next.movements.slice(-2).reduce((units, movement) => units + movement.delta, 0),
    0,
  );
  assert.strictEqual(transferManifestStock(next, input), next);
  assert.throws(
    () => transferManifestStock(book, { ...input, from: "main", to: "main" }),
    /different/,
  );
  assert.throws(
    () => transferManifestStock(book, { ...input, units: from.onHand - from.allocated + 1 }),
    /available/,
  );
});
test("Manifest edits change sourcing and policy rather than stock; count requests are inspectable without stock changes", () => {
  const book = initial();
  const item = book.items[0];
  const edited = updateManifestStockItem(book, item.id, {
    supplierId: book.suppliers[1].id,
    reorderPoint: 77,
    safetyStock: 14,
    unitCostCents: 1234,
  });
  assert.deepEqual(readManifestStock(edited.items[0]), readManifestStock(item));
  assert.equal(edited.items[0].unitCostCents, 1234);
  const queued = queueManifestCount(edited, "CNT-LOCAL-1", [item.id, item.id]);
  assert.strictEqual(queued.items, edited.items);
  assert.equal(queued.movements.length, edited.movements.length + 1);
  assert.match(queued.movements.at(-1).title, /CNT-LOCAL-1/);
  assert.equal(queued.movements.at(-1).delta, 0);
  assert.strictEqual(queueManifestCount(queued, "CNT-LOCAL-1", [item.id]), queued);
});
test("Manifest reorder quantities follow real available stock and round procurement to the pack size", () => {
  const book = initial();
  const item = {
    ...book.items[0],
    reorderPoint: 31,
    safetyStock: 5,
    dailyDemand: 3,
    leadDays: 14,
    packSize: 10,
  };
  const row = readManifestReorder(item);
  assert.equal(row.deficit, 31 - readManifestStock(item).available);
  assert.equal(row.suggested % 10, 0);
  assert.ok(row.suggested >= row.deficit);
  assert.equal(row.daysOfCover, Math.floor(readManifestStock(item).available / 3));
  assert.equal(manifestStockStatus({ ...item, discontinued: true }), "Discontinued");
  assert.equal(manifestStockStatus({ ...item, backordered: true }), "Backordered");
});
function orderRequest(book) {
  return {
    id: "draft-proof",
    locationId: "shop",
    expectedAt: "2026-12-03",
    note: "Local procurement",
    lines: [book.items[0], book.items[3]].map((item) => ({ itemId: item.id, units: 7 })),
  };
}
test("Manifest creates genuine supplier-split drafts with snapshotted integer costs and no stock increase", () => {
  const book = initial();
  const next = createManifestDraftOrders(book, orderRequest(book));
  assert.strictEqual(next.items, book.items);
  assert.strictEqual(next.movements, book.movements);
  assert.equal(next.orders.length, book.orders.length + 2);
  assert.equal(new Set(next.orders.slice(0, 2).map((order) => order.supplierId)).size, 2);
  assert.equal(manifestOrderTotal(next.orders[0]), 7 * book.items[0].unitCostCents);
  assert.strictEqual(createManifestDraftOrders(next, orderRequest(book)), next);
});
test("Manifest receiving posts all SKU quantities to the destination once and preserves allocated units", () => {
  const book = createManifestDraftOrders(initial(), orderRequest(initial()));
  const order = book.orders[0];
  const item = book.items.find((entry) => entry.id === order.lines[0].itemId);
  const next = applyManifestOrder(book, order.id, "Receive");
  const updated = next.items.find((entry) => entry.id === item.id);
  assert.equal(next.orders[0].status, "Received");
  assert.equal(readManifestStock(updated).onHand, readManifestStock(item).onHand + 7);
  assert.equal(readManifestStock(updated).allocated, readManifestStock(item).allocated);
  assert.equal(
    updated.locations.find((location) => location.locationId === "shop").onHand,
    (item.locations.find((location) => location.locationId === "shop")?.onHand ?? 0) + 7,
  );
  assert.equal(next.movements.at(-1).locationId, "shop");
  assert.strictEqual(applyManifestOrder(next, order.id, "Receive"), next);
  assert.strictEqual(applyManifestOrder(next, order.id, "Cancel"), next);
});
test("Manifest validates every receipt line before returning any inventory change", () => {
  const original = initial();
  const draft = createManifestDraftOrders(original, orderRequest(original));
  const invalid = {
    ...draft,
    orders: [
      {
        ...draft.orders[0],
        lines: [...draft.orders[0].lines, { itemId: "missing", units: 2, unitCostCents: 100 }],
      },
      ...draft.orders.slice(1),
    ],
  };
  const before = structuredClone(invalid);
  assert.throws(
    () => applyManifestOrder(invalid, invalid.orders[0].id, "Receive"),
    /no longer exists/,
  );
  assert.deepEqual(invalid, before);
  const duplicate = {
    ...draft,
    orders: [
      { ...draft.orders[0], lines: [draft.orders[0].lines[0], draft.orders[0].lines[0]] },
      ...draft.orders.slice(1),
    ],
  };
  assert.throws(() => applyManifestOrder(duplicate, duplicate.orders[0].id, "Receive"), /once/);
});
test("Manifest cancellation leaves stock and movement history intact and rejects malformed draft lines", () => {
  const book = initial();
  const draft = createManifestDraftOrders(book, orderRequest(book));
  const next = applyManifestOrder(draft, draft.orders[0].id, "Cancel");
  assert.strictEqual(next.items, draft.items);
  assert.deepEqual(next.movements, draft.movements);
  assert.equal(next.orders[0].status, "Cancelled");
  assert.strictEqual(applyManifestOrder(next, next.orders[0].id, "Receive"), next);
  assert.throws(
    () =>
      createManifestDraftOrders(book, {
        ...orderRequest(book),
        lines: [{ itemId: book.items[0].id, units: -1 }],
      }),
    /positive/,
  );
  assert.throws(
    () => createManifestDraftOrders(book, { ...orderRequest(book), expectedAt: "2026-02-31" }),
    /valid/,
  );
});
test("Manifest owned routes expose all three real inventory pages and preserve raw query encoding", () => {
  const mount = "#/template-preview/manifest";
  const query = "?preset=original&raw=a%20b&raw=a+b";
  for (const [label, path, page] of [
    ["Stock ledger", "/inventory", "Inventory"],
    ["Reorder queue", "/inventory/reorder", "Reorder queue"],
    ["Purchase orders", "/inventory/purchase-orders", "Purchase orders"],
  ]) {
    const href = manifestPageHref(mount + query, label);
    assert.equal(href, mount + path + query);
    assert.equal(readManifestRoute(href).page, page);
  }
  assert.equal(
    manifestPageHref("#/template-preview/surge/inventory?x=1", "Purchase orders"),
    "#/template-preview/surge/inventory?x=1",
  );
  const csv = manifestReorderCsv(initial(), initial().items.slice(0, 1));
  assert.ok(csv.endsWith("\r\n"));
  assert.match(csv, /Suggested PO/);
  assert.match(csv, /LOCAL-1/);
});

const catalogProduct = (name, rows) => ({
  name,
  vendor: "Original local supplier",
  category: "Bags",
  stock: rows.reduce((n, row) => n + Number(row.inventory), 0),
  variants: rows.length,
  price: "$20",
  status: "Active",
  image: "original-local-artwork.svg",
  variantRows: rows,
});
const variant = (sku, units) => ({
  color: "Olive",
  size: "M",
  sku,
  price: "20",
  inventory: String(units),
});

test("Manifest canonical state preserves catalog variants, featured rows and every seeded PO reference", () => {
  const catalog = [
    catalogProduct(products[0].name, [variant("CAT-BAG", 42)]),
    catalogProduct("Catalog-only coat", [variant("CAT-COAT-S", 10), variant("CAT-COAT-M", 20)]),
  ];
  const state = createManifestCommerceState(products, catalog);
  assert.equal(state.products.length, 2);
  assert.equal(state.catalog.length, 2);
  assert.deepEqual(
    state.catalog.map((p) => p.variantRows),
    catalog.map((p) => p.variantRows),
  );
  assert.equal(manifestInventoryProducts(state.book, state.products)[0].stock, 42);
  assert.equal(readManifestInventorySummary(state.book).onHand, 42 + 24 + 10 + 20);
  assert.deepEqual(
    manifestInventoryCatalog(state.book, state.catalog).map((p) => p.stock),
    [42, 30],
  );
  assert.equal(new Set(state.book.items.map((item) => item.sku)).size, state.book.items.length);
  for (const order of state.book.orders)
    for (const line of order.lines)
      assert.ok(state.book.items.some((item) => item.id === line.itemId));
  assert.equal(
    manifestInventoryProducts(state.book, [{ ...products[0], sku: "not-yet-linked", stock: 99 }])[0]
      .stock,
    99,
  );
});

test("Manifest catalog creation, editing, dashboard restock and PO receiving share one immutable ledger", () => {
  const state = createManifestCommerceState(products, []);
  const original = structuredClone(state);
  const product = catalogProduct("New local travel pouch", [
    variant("NEW-LOCAL-S", 4),
    variant("NEW-LOCAL-M", 7),
  ]);
  const created = saveManifestCatalogProduct(state, product, undefined, "new-product");
  assert.deepEqual(state, original);
  assert.strictEqual(
    saveManifestCatalogProduct(created, product, undefined, "new-product"),
    created,
  );
  const entry = manifestInventoryCatalog(created.book, created.catalog)[0];
  assert.equal(entry.stock, 11);
  assert.equal(manifestInventoryProducts(created.book, created.products)[0].stock, 11);
  const editedProduct = {
    ...entry,
    name: "Renamed local pouch",
    stock: 16,
    variantRows: [variant("NEW-LOCAL-RENAMED", 9), variant("NEW-LOCAL-M", 7)],
  };
  const edited = saveManifestCatalogProduct(created, editedProduct, entry, "edit-product");
  const editedEntry = manifestInventoryCatalog(edited.book, edited.catalog)[0];
  assert.equal(editedEntry.stock, 16);
  assert.equal(editedEntry.variantRows[0].inventory, "9");
  assert.equal(
    manifestInventoryProducts(edited.book, edited.products)[0].name,
    "Renamed local pouch",
  );
  const restocked = restockManifestProduct(
    edited,
    editedEntry.inventoryProductSku,
    10,
    "dashboard-plus-ten",
  );
  assert.equal(manifestInventoryCatalog(restocked.book, restocked.catalog)[0].stock, 26);
  assert.strictEqual(
    restockManifestProduct(restocked, editedEntry.inventoryProductSku, 10, "dashboard-plus-ten")
      .book,
    restocked.book,
  );
  const item = restocked.book.items.find((item) => item.sku === "NEW-LOCAL-RENAMED");
  const drafted = createManifestDraftOrders(restocked.book, {
    id: "new-item-po",
    locationId: "east",
    expectedAt: "",
    note: "",
    lines: [{ itemId: item.id, units: 4 }],
  });
  const order = drafted.orders.find((order) => order.id.startsWith("new-item-po"));
  const received = applyManifestOrder(drafted, order.id, "Receive");
  assert.equal(manifestInventoryCatalog(received, restocked.catalog)[0].stock, 30);
  assert.equal(manifestInventoryProducts(received, restocked.products)[0].stock, 30);
  assert.equal(
    received.items
      .find((entry) => entry.id === item.id)
      .locations.find((location) => location.locationId === "east").onHand,
    4,
  );
  assert.strictEqual(applyManifestOrder(received, order.id, "Receive"), received);
  const bad = { ...editedEntry, variantRows: [variant("NEW-LOCAL-RENAMED", -1)] };
  assert.throws(() => saveManifestCatalogProduct(edited, bad, editedEntry, "bad-edit"), /whole/);
  assert.deepEqual(state, original);
});
