import assert from "node:assert/strict";
import test from "node:test";
import {
  createMerchantInventoryBook,
  merchantAsOf,
} from "../src/templates/business/merchant-inventory-model.ts";
import {
  createMerchantOrders,
  createMerchantOrderTransaction,
  createMerchantPurchaseOrders,
  createMerchantReorderDraft,
  coverMerchantOrderOverrun,
  merchantOrderOutstanding,
  readMerchantBuyingBudget,
  receiveMerchantOrder,
  saveMerchantOrder,
  syncMerchantOrderInbound,
  transitionMerchantOrder,
} from "../src/templates/business/merchant-buying-model.ts";

function manualRequest(book, amountCents, id = "reserve-order") {
  const operation = request(book, "draft", id);
  operation.draft.supplierId = book.suppliers[0].id;
  operation.draft.lines = [];
  operation.draft.amountCents = amountCents;
  return operation;
}

function reviseAmount(state, amountCents) {
  const order = state.orders[0];
  return saveMerchantOrder(state, order.id, {
    description: order.description,
    buyerId: order.buyerId,
    expectedAt: order.expectedAt,
    notes: order.notes,
    lines: [],
    amountCents,
  });
}

function fixture() {
  const source = createMerchantInventoryBook();
  return { book: { ...source, skus: source.skus.slice(0, 2), receipts: [] }, orders: [] };
}
function request(book, status = "draft", id = "test-order") {
  return {
    id,
    status,
    createdAt: merchantAsOf,
    draft: {
      supplierId: "split",
      description: "Original fixture replenishment",
      buyerId: book.buyers[0].id,
      deliveryTo: "Central DC",
      sendOn: merchantAsOf,
      leadDays: 14,
      notes: "",
      lines: book.skus.map((sku) => ({
        skuId: sku.id,
        units: 10,
        unitCostCents: sku.unitCostCents,
      })),
    },
  };
}

test("Merchant initial orders adopt existing inbound batches without duplicating stock or receipts", () => {
  const book = createMerchantInventoryBook();
  const original = structuredClone(book);
  const orders = createMerchantOrders(book);
  const synced = syncMerchantOrderInbound(book, orders);
  const totals = (value) =>
    value.receipts
      .filter((receipt) => receipt.status === "expected")
      .map(({ skuId, units, unitCostCents, expectedAt, channel }) => ({
        skuId,
        units,
        unitCostCents,
        expectedAt,
        channel,
      }));
  assert.deepEqual(totals(synced), totals(book));
  assert.deepEqual(synced.skus, book.skus);
  assert.deepEqual(book, original);
  assert.equal(orders.filter((order) => order.status === "confirmed").length, 3);
});

test("Merchant mixed suppliers split into real supplier POs and preserve exact integer totals", () => {
  const state = fixture();
  const original = structuredClone(state);
  const next = createMerchantOrderTransaction(state, request(state.book, "ordered"));
  assert.equal(next.orders.length, 2);
  assert.equal(new Set(next.orders.map((order) => order.supplierId)).size, 2);
  for (const order of next.orders) {
    const sku = next.book.skus.find((row) => row.id === order.lines[0].skuId);
    assert.equal(order.supplierId, sku.supplierId);
    assert.equal(order.amountCents, 10 * sku.unitCostCents);
    assert.equal(order.expectedAt, "2026-12-08T12:00:00.000Z");
  }
  assert.equal(next.book.receipts.filter((receipt) => receipt.status === "expected").length, 2);
  assert.deepEqual(state, original);
  assert.strictEqual(createMerchantOrderTransaction(next, request(next.book, "ordered")), next);
});

test("Merchant draft reserves budget without inbound; sending moves the same cost into expected", () => {
  const state = fixture();
  const draft = createMerchantOrderTransaction(state, request(state.book));
  const reserved = draft.orders.reduce((sum, order) => sum + order.amountCents, 0);
  assert.equal(draft.book.receipts.length, 0);
  const before = readMerchantBuyingBudget(draft.book, draft.orders, 1000000);
  assert.equal(before.draftCents, reserved);
  const sent = transitionMerchantOrder(draft, draft.orders[0].id, "send", merchantAsOf);
  const after = readMerchantBuyingBudget(sent.book, sent.orders, 1000000);
  assert.equal(after.expectedCents, draft.orders[0].amountCents);
  assert.equal(after.draftCents, draft.orders[1].amountCents);
  assert.equal(after.remainingCents, before.remainingCents);
  assert.equal(sent.book.receipts[0].units, 10);
});

test("Merchant partial and complete receipts update shared stock once and conserve committed cost", () => {
  const state = createMerchantOrderTransaction(fixture(), request(fixture().book, "ordered"));
  const order = state.orders[0];
  const sku = state.book.skus.find((row) => row.id === order.lines[0].skuId);
  const before = readMerchantBuyingBudget(state.book, state.orders, 1000000);
  const input = {
    orderId: order.id,
    receiptId: "delivery-1",
    receivedAt: merchantAsOf,
    lines: [{ skuId: sku.id, units: 3 }],
  };
  const partial = receiveMerchantOrder(state, input);
  assert.equal(partial.orders[0].status, "partial");
  assert.equal(partial.book.skus.find((row) => row.id === sku.id).onHand, sku.onHand + 3);
  assert.equal(
    partial.book.receipts.find((receipt) => receipt.batchId === order.inboundId).units,
    7,
  );
  assert.equal(
    readMerchantBuyingBudget(partial.book, partial.orders, 1000000).remainingCents,
    before.remainingCents,
  );
  assert.strictEqual(receiveMerchantOrder(partial, input), partial);
  const complete = receiveMerchantOrder(partial, {
    ...input,
    receiptId: "delivery-2",
    lines: [{ skuId: sku.id, units: 7 }],
  });
  assert.equal(complete.orders[0].status, "received");
  assert.equal(complete.book.skus.find((row) => row.id === sku.id).onHand, sku.onHand + 10);
  assert.equal(
    complete.book.receipts.filter((receipt) => receipt.batchId === order.inboundId).length,
    0,
  );
  assert.equal(
    readMerchantBuyingBudget(complete.book, complete.orders, 1000000).remainingCents,
    before.remainingCents,
  );
  assert.strictEqual(
    receiveMerchantOrder(complete, {
      ...input,
      receiptId: "delivery-2",
      lines: [{ skuId: sku.id, units: 7 }],
    }),
    complete,
  );
});

test("Merchant receipt validates every line before mutating and rejects over-receipt or received-cost changes", () => {
  const state = createMerchantOrderTransaction(fixture(), request(fixture().book, "ordered"));
  const original = structuredClone(state);
  const order = state.orders[0];
  const skuId = order.lines[0].skuId;
  assert.throws(
    () =>
      receiveMerchantOrder(state, {
        orderId: order.id,
        receiptId: "too-many",
        receivedAt: merchantAsOf,
        lines: [{ skuId, units: 11 }],
      }),
    /exceeds/,
  );
  assert.throws(
    () =>
      receiveMerchantOrder(state, {
        orderId: order.id,
        receiptId: "duplicate",
        receivedAt: merchantAsOf,
        lines: [
          { skuId, units: 1 },
          { skuId, units: 1 },
        ],
      }),
    /only once/,
  );
  assert.deepEqual(state, original);
  const partial = receiveMerchantOrder(state, {
    orderId: order.id,
    receiptId: "valid",
    receivedAt: merchantAsOf,
    lines: [{ skuId, units: 3 }],
  });
  const current = partial.orders[0];
  assert.throws(
    () =>
      saveMerchantOrder(partial, current.id, {
        ...current,
        lines: current.lines.map((line) => ({ ...line, units: 2 })),
      }),
    /already received/,
  );
  assert.throws(
    () =>
      saveMerchantOrder(partial, current.id, {
        ...current,
        lines: current.lines.map((line) => ({ ...line, unitCostCents: line.unitCostCents + 1 })),
      }),
    /cost.*received/,
  );
});

test("Merchant cancellation releases only outstanding cost and retains received stock and history", () => {
  const state = createMerchantOrderTransaction(fixture(), request(fixture().book, "ordered"));
  const order = state.orders[0];
  const line = order.lines[0];
  const partial = receiveMerchantOrder(state, {
    orderId: order.id,
    receiptId: "part",
    receivedAt: merchantAsOf,
    lines: [{ skuId: line.skuId, units: 4 }],
  });
  const before = readMerchantBuyingBudget(partial.book, partial.orders, 1000000);
  const cancelled = transitionMerchantOrder(partial, order.id, "cancel", merchantAsOf);
  const after = readMerchantBuyingBudget(cancelled.book, cancelled.orders, 1000000);
  assert.equal(after.remainingCents - before.remainingCents, 6 * line.unitCostCents);
  assert.equal(after.receivedCents, 4 * line.unitCostCents);
  assert.deepEqual(cancelled.book.skus, partial.book.skus);
  assert.equal(
    cancelled.book.receipts.some((receipt) => receipt.batchId === order.inboundId),
    false,
  );
  assert.equal(merchantOrderOutstanding(cancelled.orders[0]), 0);
  assert.throws(
    () =>
      receiveMerchantOrder(cancelled, {
        orderId: order.id,
        receiptId: "later",
        receivedAt: merchantAsOf,
        lines: [{ skuId: line.skuId, units: 1 }],
      }),
    /Send an order/,
  );
});

test("Merchant East DC receipts update the same location in stock and inbound without duplication", () => {
  const initial = fixture();
  const operation = request(initial.book, "ordered", "east-order");
  operation.draft.deliveryTo = "East DC";
  const state = createMerchantOrderTransaction(initial, operation);
  const order = state.orders[0];
  const sku = state.book.skus.find((item) => item.id === order.lines[0].skuId);
  assert.equal(
    state.book.receipts.find((item) => item.batchId === order.inboundId).destination,
    "East DC",
  );
  const receipt = {
    orderId: order.id,
    receiptId: "east-partial",
    receivedAt: merchantAsOf,
    lines: [{ skuId: sku.id, units: 4 }],
  };
  const next = receiveMerchantOrder(state, receipt);
  const updated = next.book.skus.find((item) => item.id === sku.id);
  assert.equal(updated.onHand, sku.onHand + 4);
  assert.equal(updated.eastOnHand, sku.eastOnHand + 4);
  assert.equal(updated.onHand - updated.eastOnHand, sku.onHand - sku.eastOnHand);
  assert.equal(
    next.book.receipts.find((item) => item.status === "received").destination,
    "East DC",
  );
  assert.equal(next.book.receipts.find((item) => item.batchId === order.inboundId).units, 6);
  assert.strictEqual(receiveMerchantOrder(next, receipt), next);
});

test("Merchant remaining budget reports an exact deficit rather than hiding overspend", () => {
  const state = createMerchantOrderTransaction(fixture(), request(fixture().book));
  const total = state.orders.reduce((sum, order) => sum + order.amountCents, 0);
  const budget = readMerchantBuyingBudget(state.book, state.orders, total - 123);
  assert.equal(budget.remainingCents, -123);
  assert.equal(budget.overBudgetCents, 123);
  assert.equal(budget.availableCents, 0);
});

test("Merchant covers an overrun by transferring reserve into allocation without changing forecast or stock", () => {
  const initial = fixture();
  const state = reviseAmount(
    createMerchantOrderTransaction(initial, manualRequest(initial.book, 10000)),
    15000,
  );
  const before = readMerchantBuyingBudget(state.book, state.orders);
  const next = coverMerchantOrderOverrun(state, state.orders[0].id, merchantAsOf);
  const after = readMerchantBuyingBudget(next.book, next.orders);
  assert.strictEqual(next.book, state.book);
  assert.equal(next.orders[0].amountCents, 15000);
  assert.equal(next.orders[0].budgetCents, 15000);
  assert.equal(after.reserveCents, before.reserveCents - 5000);
  assert.equal(after.forecastCents, before.forecastCents);
  assert.equal(after.remainingCents, before.remainingCents);
  assert.strictEqual(coverMerchantOrderOverrun(next, next.orders[0].id, merchantAsOf), next);
});

test("Merchant permits a forecast deficit but atomically refuses to overdraw the season reserve", () => {
  const initial = fixture();
  const capacity = readMerchantBuyingBudget(initial.book, initial.orders).budgetCents;
  const state = reviseAmount(
    createMerchantOrderTransaction(initial, manualRequest(initial.book, capacity - 1)),
    capacity + 1,
  );
  const original = structuredClone(state);
  const budget = readMerchantBuyingBudget(state.book, state.orders);
  assert.equal(budget.remainingCents, -1);
  assert.equal(budget.reserveCents, 1);
  assert.throws(
    () => coverMerchantOrderOverrun(state, state.orders[0].id, merchantAsOf),
    /season reserve/,
  );
  assert.deepEqual(state, original);
});

test("Merchant reserve does not count PO receipts twice and releases only the cancelled allocation", () => {
  const initial = fixture();
  const state = createMerchantOrderTransaction(initial, request(initial.book, "ordered"));
  const order = state.orders[0];
  const before = readMerchantBuyingBudget(state.book, state.orders);
  const received = receiveMerchantOrder(state, {
    orderId: order.id,
    receiptId: "reserve-partial",
    receivedAt: merchantAsOf,
    lines: [{ skuId: order.lines[0].skuId, units: 4 }],
  });
  assert.equal(
    readMerchantBuyingBudget(received.book, received.orders).reserveCents,
    before.reserveCents,
  );
  const cancelled = transitionMerchantOrder(received, order.id, "cancel", merchantAsOf);
  assert.equal(
    readMerchantBuyingBudget(cancelled.book, cancelled.orders).reserveCents,
    before.reserveCents + 6 * order.lines[0].unitCostCents,
  );
});

test("Merchant automatic reorder drafts use the current SKU supplier and cost and never add inbound", () => {
  const state = fixture();
  const sku = state.book.skus[0];
  const orders = createMerchantReorderDraft(
    state.book,
    [],
    { ...sku, unitCostCents: 1 },
    12,
    merchantAsOf,
  );
  assert.equal(orders[0].supplierId, sku.supplierId);
  assert.equal(orders[0].amountCents, 12 * sku.unitCostCents);
  assert.equal(orders[0].status, "draft");
  assert.equal(syncMerchantOrderInbound(state.book, orders).receipts.length, 0);
  assert.strictEqual(createMerchantReorderDraft(state.book, orders, sku, 12, merchantAsOf), orders);
  assert.throws(() => createMerchantReorderDraft(state.book, [], sku, 0, merchantAsOf), /positive/);
});

test("Merchant rejects inconsistent suppliers, fractional units and malformed financial orders", () => {
  const state = fixture();
  const input = request(state.book);
  assert.throws(
    () =>
      createMerchantPurchaseOrders(state.book, [], {
        ...input,
        draft: { ...input.draft, supplierId: state.book.skus[0].supplierId },
      }),
    /belong/,
  );
  assert.throws(
    () =>
      createMerchantPurchaseOrders(state.book, [], {
        ...input,
        draft: { ...input.draft, lines: [{ ...input.draft.lines[0], units: 0.5 }] },
      }),
    /whole/,
  );
  assert.throws(
    () =>
      createMerchantPurchaseOrders(state.book, [], {
        ...input,
        draft: { ...input.draft, sendOn: "not a date" },
      }),
    /valid order date/,
  );
});
