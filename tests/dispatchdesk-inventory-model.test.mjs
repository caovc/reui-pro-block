import { strict as assert } from "node:assert";
import test from "node:test";
import {
  checkVariant,
  variantDraft,
  productTotals,
  variants,
} from "../src/blocks/data/dispatchdesk-product-model.ts";
import {
  firstPackage,
  firstContents,
  itemIssue,
  orderSummary,
  packageQuote,
  shippingIssue,
  shippingLabel,
  updateUnit,
  weigh,
} from "../src/blocks/data/dispatchdesk-parcel-model.ts";

test("A variant cannot duplicate another size/color or invent fractional units", () => {
  const draft = variantDraft(variants[0]);
  for (const changes of [
    { size: "39" },
    { size: "38" },
    { stock: "1.5" },
    { price: "0" },
    { price: "1.004" },
  ]) {
    assert.ok(checkVariant(variants, 0, { ...draft, ...changes }).error);
  }
  const result = checkVariant(variants, 0, { ...draft, price: "81.97", stock: "0" });
  assert.equal(result.variants[0].price, 8197);
  assert.equal(result.variants[0].available, false);
  assert.equal(productTotals(result.variants).count, 102);
  assert.equal(productTotals(variants).count, 126);
});

test("New variants enter storefront only when available, without changing the source catalog", () => {
  const next = checkVariant(variants, variants.length, {
    ...variantDraft(variants[0]),
    size: "45",
  });
  assert.equal(next.variants.length, 7);
  assert.equal(productTotals(next.variants).offered.length, 5);
  assert.equal(
    productTotals(variants.map((row) => ({ ...row, available: false }))).status,
    "On Hold",
  );
  assert.equal(productTotals(variants.map((row) => ({ ...row, stock: 0 }))).status, "Out of Stock");
  assert.equal(variants.length, 6);
});

test("Order tax, volume and quantities use integer cents and hundredths of kilograms", () => {
  const items = firstContents();
  assert.deepEqual(orderSummary(items), {
    subtotal: 32000,
    shipping: 1000,
    tax: 2000,
    total: 35000,
    items: 2,
  });
  const doubled = { ...items, quantity: [2, 1] };
  assert.equal(weigh(doubled), 330);
  assert.equal(orderSummary(doubled).total, 53700);
  assert.equal(packageQuote({ ...firstPackage, weight: "3.3" }, doubled).total, 2499);
  assert.match(itemIssue({ ...items, quantity: [0, 1] }), /quantities/);
  assert.match(itemIssue({ ...items, weights: ["-1", "1"] }), /weight/);
  assert.match(itemIssue({ ...items, weights: ["30", "1"] }), /30 kg/);
});

test("Weight, unit conversion, valid dates, and independent flat-rate caps control label cost", () => {
  const items = firstContents();
  const inches = updateUnit(firstPackage, "in");
  assert.equal(inches.length, "18.9");
  assert.equal(packageQuote(inches, items).total, 2299);
  assert.equal(shippingIssue(firstPackage, items, "2026-10-22"), "");
  assert.match(shippingIssue(firstPackage, items, "2026-10-21"), /shipping date/);
  assert.match(shippingIssue(firstPackage, items, "2026-11-31"), /shipping date/);
  for (const changes of [
    { name: "  " },
    { weight: "2" },
    { height: "-1" },
    { width: "201" },
    { weight: "30.1" },
    { carrier: true },
    { carrier: true, box: "Birch Flat Small" },
  ])
    assert.ok(packageQuote({ ...firstPackage, ...changes }, items).issue);
  const carrier = {
    ...firstPackage,
    carrier: true,
    weight: "",
    length: "",
    box: "Birch Flat Large",
  };
  assert.deepEqual(packageQuote(carrier, items), {
    issue: "",
    subtotal: 2600,
    fee: 399,
    total: 2999,
    weight: 2.1,
  });
  assert.equal(packageQuote(firstPackage, items).total, 2299);
});

test("Labels use the same line items and amount as their own summary", () => {
  const day = "2026-10-22";
  const label = shippingLabel(firstContents(), day, firstPackage);
  assert.match(label, /Label fee: \$22\.99/);
  assert.match(label, /48 x 36 x 20 cm/);
  assert.match(label, /Preview only/);
  const order = shippingLabel(firstContents(), day);
  assert.match(order, /Order total: \$350\.00/);
  assert.doesNotMatch(order, /22\.99/);
});
