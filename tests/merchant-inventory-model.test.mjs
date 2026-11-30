import assert from "node:assert/strict";
import test from "node:test";
import {
  addMerchantSku,
  createMerchantInventoryBook,
  merchantAsOf,
  merchantSkuStatus,
  newMerchantSkuDraft,
  readMerchantInventorySummary,
  receiveMerchantStock,
  reconcileMerchantStock,
  recordMerchantInbound,
} from "../src/templates/business/merchant-inventory-model.ts";
import {
  createMerchantReorderDraft,
  receiveMerchantOrder,
  transitionMerchantOrder,
} from "../src/templates/business/merchant-buying-model.ts";

function singleSku(onHand = 0, eastOnHand = 0) {
  const book = createMerchantInventoryBook();
  return {
    ...book,
    receipts: [],
    skus: [{ ...book.skus[0], onHand, eastOnHand, reorderPoint: 3, backordered: false }],
  };
}
function inbound(book, id = "inbound-one", units = 10) {
  return {
    id,
    expectedAt: "2026-11-30T12:00:00.000Z",
    lines: [{ skuId: book.skus[0].id, units, unitCostCents: 1200 }],
  };
}

test("Merchant seed zero-stock status derives from three actual open inbound SKUs", () => {
  const book = createMerchantInventoryBook();
  assert.deepEqual(
    book.receipts
      .filter((receipt) => receipt.status === "expected")
      .map((receipt) => receipt.skuId),
    ["merchant-sku-27", "merchant-sku-28", "merchant-sku-29"],
  );
  assert.deepEqual(readMerchantInventorySummary(book).statusCounts, {
    "in-stock": 15,
    "low-stock": 8,
    "out-of-stock": 3,
    backordered: 3,
  });
  assert.equal(readMerchantInventorySummary(book).nextDelivery.skuId, "merchant-sku-27");
  assert.equal(reconcileMerchantStock(book), book);
  for (const sku of book.skus) assert.equal(sku.eastOnHand, Math.floor(sku.onHand / 3));
});

test("Merchant inbound upsert and cancellation reconcile zero stock without erasing receipt history", () => {
  const initial = singleSku();
  const original = structuredClone(initial);
  const one = recordMerchantInbound(initial, inbound(initial));
  assert.equal(merchantSkuStatus(one.skus[0]), "backordered");
  const updated = recordMerchantInbound(one, inbound(one, "inbound-one", 8));
  assert.equal(updated.receipts.length, 1);
  assert.equal(updated.receipts[0].units, 8);
  const two = recordMerchantInbound(updated, inbound(updated, "inbound-two", 4));
  const cancelledOne = recordMerchantInbound(two, inbound(two, "inbound-one", 0));
  assert.equal(merchantSkuStatus(cancelledOne.skus[0]), "backordered");
  const history = { ...cancelledOne.receipts[0], id: "history", status: "received", units: 2 };
  const last = recordMerchantInbound(
    { ...cancelledOne, receipts: [...cancelledOne.receipts, history] },
    { ...inbound(cancelledOne, "inbound-two"), lines: [] },
  );
  assert.equal(merchantSkuStatus(last.skus[0]), "out-of-stock");
  assert.deepEqual(last.receipts, [history]);
  assert.deepEqual(initial, original);
});

test("Merchant stock reconciliation preserves both locations and nonzero stock classifications", () => {
  const initial = singleSku(5, 2);
  const stocked = recordMerchantInbound(initial, inbound(initial));
  assert.equal(merchantSkuStatus(stocked.skus[0]), "in-stock");
  assert.equal(stocked.skus[0].backordered, false);
  assert.equal(stocked.skus[0], initial.skus[0]);
  const low = reconcileMerchantStock({
    ...stocked,
    skus: [{ ...stocked.skus[0], onHand: 2, eastOnHand: 1 }],
  });
  assert.equal(merchantSkuStatus(low.skus[0]), "low-stock");
  assert.equal(low.skus[0].onHand - low.skus[0].eastOnHand, 1);
  const counted = { ...low, skus: [{ ...low.skus[0], onHand: 0, eastOnHand: 0 }] };
  const zero = reconcileMerchantStock(counted);
  assert.equal(merchantSkuStatus(zero.skus[0]), "backordered");
  assert.equal(zero.receipts, counted.receipts);
  assert.deepEqual([zero.skus[0].onHand, zero.skus[0].eastOnHand], [0, 0]);
  const noOpenOrder = reconcileMerchantStock({ ...zero, receipts: [] });
  assert.equal(merchantSkuStatus(noOpenOrder.skus[0]), "out-of-stock");
  assert.equal(reconcileMerchantStock(noOpenOrder), noOpenOrder);
  assert.deepEqual([initial.skus[0].onHand, initial.skus[0].eastOnHand], [5, 2]);
});

test("Merchant receipts update only the selected DC and are idempotent by receipt reference", () => {
  const initial = recordMerchantInbound(singleSku(), inbound(singleSku()));
  const original = structuredClone(initial);
  const eastReceipt = {
    id: "east-receipt",
    receivedAt: merchantAsOf,
    destination: "East DC",
    lines: [{ skuId: initial.skus[0].id, units: 7, unitCostCents: 1200 }],
  };
  const east = receiveMerchantStock(initial, eastReceipt);
  assert.deepEqual([east.skus[0].onHand, east.skus[0].eastOnHand], [7, 7]);
  assert.equal(merchantSkuStatus(east.skus[0]), "in-stock");
  assert.equal(east.receipts.at(-1).destination, "East DC");
  assert.equal(receiveMerchantStock(east, eastReceipt), east);
  const central = receiveMerchantStock(east, {
    ...eastReceipt,
    id: "central-receipt",
    destination: undefined,
  });
  assert.deepEqual([central.skus[0].onHand, central.skus[0].eastOnHand], [14, 7]);
  assert.equal(central.receipts.at(-1).destination, "Central DC");
  assert.deepEqual(initial, original);
});

test("Merchant Add SKU cannot claim a backorder without an actual open order", () => {
  const initial = createMerchantInventoryBook();
  const draft = {
    ...newMerchantSkuDraft(initial),
    name: "Original zero-stock line",
    backordered: true,
  };
  const next = addMerchantSku(initial, draft);
  assert.equal(merchantSkuStatus(next.skus.at(-1)), "out-of-stock");
  assert.equal(next.skus.at(-1).eastOnHand, 0);
  assert.deepEqual([next.skus.at(-1).salesUnits28, next.skus.at(-1).salesUnitsPrior28], [0, 0]);
});

test("Merchant real PO send, cancel, partial receive and cycle count share one backorder rule", () => {
  const initial = createMerchantInventoryBook();
  const book = addMerchantSku(initial, {
    ...newMerchantSkuDraft(initial),
    name: "Original PO stock fixture",
  });
  const sku = book.skus.at(-1);
  const orders = createMerchantReorderDraft(book, [], sku, 6, merchantAsOf);
  const draft = { book, orders };
  const currentSku = (state) => state.book.skus.find((item) => item.id === sku.id);
  assert.equal(merchantSkuStatus(currentSku(draft)), "out-of-stock");
  const sent = transitionMerchantOrder(draft, orders[0].id, "send", merchantAsOf);
  assert.equal(merchantSkuStatus(currentSku(sent)), "backordered");
  const cancelled = transitionMerchantOrder(sent, orders[0].id, "cancel", merchantAsOf);
  assert.equal(merchantSkuStatus(currentSku(cancelled)), "out-of-stock");
  const receipt = {
    orderId: orders[0].id,
    receiptId: "part-one",
    receivedAt: merchantAsOf,
    lines: [{ skuId: sku.id, units: 2 }],
  };
  const partial = receiveMerchantOrder(sent, receipt);
  assert.equal(currentSku(partial).onHand, 2);
  assert.equal(currentSku(partial).eastOnHand, 0);
  assert.equal(merchantSkuStatus(currentSku(partial)), "low-stock");
  assert.equal(receiveMerchantOrder(partial, receipt), partial);
  assert.equal(partial.book.receipts.find((item) => item.batchId === orders[0].inboundId).units, 4);
  const counted = {
    ...partial,
    book: reconcileMerchantStock({
      ...partial.book,
      skus: partial.book.skus.map((item) =>
        item.id === sku.id ? { ...item, onHand: 0, eastOnHand: 0 } : item,
      ),
    }),
  };
  assert.equal(merchantSkuStatus(currentSku(counted)), "backordered");
  const complete = receiveMerchantOrder(counted, {
    ...receipt,
    receiptId: "part-two",
    lines: [{ skuId: sku.id, units: 4 }],
  });
  assert.equal(currentSku(complete).onHand, 4);
  assert.equal(currentSku(complete).backordered, false);
  assert.equal(complete.orders[0].status, "received");
  const zeroAfterCompletion = reconcileMerchantStock({
    ...complete.book,
    skus: complete.book.skus.map((item) => (item.id === sku.id ? { ...item, onHand: 0 } : item)),
  });
  assert.equal(
    merchantSkuStatus(zeroAfterCompletion.skus.find((item) => item.id === sku.id)),
    "out-of-stock",
  );
});
