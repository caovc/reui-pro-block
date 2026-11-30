import assert from "node:assert/strict";
import test from "node:test";
import {
  createMerchantInventoryBook,
  merchantAsOf,
} from "../src/templates/business/merchant-inventory-model.ts";
import {
  initialMerchantPromotions,
  isMerchantPromotion,
  matchesPromoFilter,
  newMerchantPromotion,
  promoIdleDays,
  promoIsStalled,
  promoNeedsChase,
  promoSuppliers,
  promoToday,
  shiftPromoDate,
  summarizePromos,
} from "../src/templates/business/merchant-promo-model.ts";

test("Promo uses the shared six supplier identities and fixed Merchant demo day", () => {
  const inventory = createMerchantInventoryBook();
  const promos = initialMerchantPromotions();
  assert.equal(promoToday, merchantAsOf.slice(0, 10));
  assert.deepEqual(
    promoSuppliers.map(({ id, name }) => ({ id, name })),
    inventory.suppliers,
  );
  assert.equal(new Set(promos.map((promo) => promo.id)).size, 24);
  for (const supplier of inventory.suppliers) {
    assert.equal(promos.filter((promo) => promo.supplierId === supplier.id).length, 4);
    assert.equal(newMerchantPromotion(supplier.id).startDate, "2027-01-08");
  }
  assert.ok(promos.every(isMerchantPromotion));
});

test("Promo funding totals exclude closed stages and weight integer cents before rounding", () => {
  const promos = initialMerchantPromotions();
  const original = structuredClone(promos);
  assert.deepEqual(summarizePromos(promos), {
    count: 24,
    openCount: 19,
    openCents: 14040000,
    weightedCents: 7944000,
    chance: 57,
    approvedCount: 4,
    approvedCents: 780000,
    overdue: 2,
    stalled: 4,
    nextStart: "2026-11-20",
  });
  const penny = { ...promos[1], fundingCents: 1, chance: 50 };
  assert.equal(summarizePromos([penny, { ...penny, id: "second" }]).weightedCents, 1);
  assert.equal(summarizePromos([]).chance, 0);
  assert.deepEqual(promos, original);
});

test("Promo stalls strictly past the observed Brief, Planning and Negotiation limits", () => {
  for (const [stage, limit] of [
    ["Brief", 14],
    ["Planning", 10],
    ["Negotiation", 5],
  ]) {
    const promo = newMerchantPromotion("harborline", stage);
    for (const [idle, expected] of [
      [limit - 1, false],
      [limit, false],
      [limit + 1, true],
    ]) {
      const record = { ...promo, lastActivityDate: shiftPromoDate(promoToday, -idle) };
      assert.equal(promoIdleDays(record), idle);
      assert.equal(promoIsStalled(record), expected, `${stage} idle ${idle} days`);
    }
    assert.equal(promoIsStalled({ ...promo, lastActivityDate: promoToday }), false);
  }
  const old = { ...newMerchantPromotion("harborline"), lastActivityDate: "2026-10-01" };
  assert.equal(promoIsStalled({ ...old, stage: "Approved" }), false);
  assert.equal(promoIsStalled({ ...old, stage: "Declined" }), false);
  assert.equal(promoIsStalled({ ...old, stage: "Proposal" }), false);
});

test("Promo chase candidates include due launches, due next steps and stalled work once", () => {
  const promo = newMerchantPromotion("harborline", "Brief");
  assert.equal(promoNeedsChase(promo), false);
  assert.equal(promoNeedsChase({ ...promo, startDate: "2026-11-23" }), true);
  assert.equal(
    promoNeedsChase({ ...promo, nextStep: "Call supplier", nextDate: "2026-11-23" }),
    true,
  );
  assert.equal(
    promoNeedsChase({ ...promo, nextStep: "Call supplier", nextDate: promoToday }),
    false,
  );
  assert.equal(promoNeedsChase({ ...promo, lastActivityDate: "2026-11-01" }), true);
  assert.equal(promoNeedsChase({ ...promo, stage: "Approved", startDate: "2026-11-01" }), false);
});

test("Promo storage accepts old snapshots and rejects invalid currency, dates and activity", () => {
  const promo = initialMerchantPromotions()[1];
  const { lastActivityDate: _activity, ...old } = promo;
  assert.equal(isMerchantPromotion(old), true);
  assert.equal(promoIdleDays(old), 23);
  for (const invalid of [
    { startDate: "2026-02-31" },
    { nextDate: "not a date" },
    { nextTime: "28:99" },
    { fundingCents: -1 },
    { fundingCents: 12.5 },
    { chance: 101 },
    { position: Infinity },
    { lastActivityDate: "2026-02-31" },
    { lastActivityDate: "2026-11-25" },
    { lastActivityDate: "2026-01-01" },
  ]) {
    assert.equal(isMerchantPromotion({ ...promo, ...invalid }), false, JSON.stringify(invalid));
  }
});

test("Promo advanced filter groups combine text, supplier and currency rules", () => {
  const promo = initialMerchantPromotions()[1];
  const rule = (field, operator, value) => ({
    id: field,
    type: "rule",
    path: [field],
    operator,
    value,
  });
  const query = {
    id: "root",
    type: "group",
    combinator: "and",
    rules: [
      rule("title", "starts_with", "weekend"),
      rule("supplier", "is", "harborline"),
      rule("funding", "between", [12000, 13000]),
    ],
  };
  assert.equal(matchesPromoFilter(promo, query), true);
  assert.equal(matchesPromoFilter({ ...promo, fundingCents: 1199900 }, query), false);
  assert.equal(
    matchesPromoFilter(promo, { ...rule("supplier", "is", "harborline"), negated: true }),
    false,
  );
  assert.equal(
    matchesPromoFilter(promo, {
      ...query,
      combinator: "or",
      rules: [rule("supplier", "is", "mariner"), query],
    }),
    true,
  );
});
