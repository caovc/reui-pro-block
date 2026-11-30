import assert from "node:assert/strict";
import test from "node:test";
import {
  createMerchantStoresWorkspace,
  readMerchantStorePnl,
  readMerchantStoreReview,
} from "../src/templates/business/merchant-stores-model.ts";

test("store review counts exact target boundaries and keeps no-target stores separate", () => {
  const stores = [10000, 9999, 9500, 9499, null].map((actual, index) => ({
    id: `store-${index}`,
    name: `Store ${index}`,
    region: "North",
    format: "City",
    manager: "Store manager",
    facts: [
      { month: "2026-11", actualCents: actual ?? 10000, targetCents: actual === null ? 0 : 10000 },
      { month: "2026-10", actualCents: 999999, targetCents: 1 },
    ],
  }));
  const result = readMerchantStoreReview(stores, "2026-11");
  assert.deepEqual(
    [result.count, result.onTarget, result.close, result.behind, result.noTarget],
    [5, 1, 2, 1, 1],
  );
  assert.equal(result.actualCents, 48998);
  assert.equal(result.targetCents, 40000);
  assert.match(result.summary, /Nov 2026/);
  assert.match(result.summary, /1 without a target/);
  assert.deepEqual(JSON.parse(result.sourceSignature), { month: "2026-11", stores });
});

test("P&L approval converts recorded sales millions and dollar profit to exact cents", () => {
  const base = createMerchantStoresWorkspace().pnl[0];
  const stores = [
    { ...base, id: 1, sales: 1.25, profit: 200000 },
    { ...base, id: 2, sales: 0.75, profit: -50000 },
  ];
  const result = readMerchantStorePnl(stores);
  assert.equal(result.salesCents, 200000000);
  assert.equal(result.profitCents, 15000000);
  assert.equal(result.margin, 7.5);
  assert.equal(result.losses, 1);
  assert.match(result.summary, /\$2,000,000\.00 net sales and \$150,000\.00 operating profit/);
  const empty = readMerchantStorePnl([]);
  assert.equal(empty.margin, null);
  assert.equal(empty.losses, 0);
  assert.match(empty.summary, /no net sales/);
});

test("new chain workspaces own independent records and approval signatures capture edits", () => {
  const first = createMerchantStoresWorkspace();
  const other = createMerchantStoresWorkspace();
  const initial = readMerchantStoreReview(first.performance.stores, first.month).sourceSignature;
  first.performance.stores[0].facts[0].actualCents += 1;
  first.pnl[0].name = "Changed local store";
  assert.notEqual(
    first.performance.stores[0].facts[0].actualCents,
    other.performance.stores[0].facts[0].actualCents,
  );
  assert.notEqual(first.pnl[0].name, other.pnl[0].name);
  assert.notEqual(
    readMerchantStoreReview(first.performance.stores, first.month).sourceSignature,
    initial,
  );
  assert.equal(first.review, null);
  assert.equal(other.signOff, null);
});
