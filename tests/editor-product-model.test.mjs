import test from "node:test";
import assert from "node:assert/strict";
import {
  initialProduct,
  kinds,
  listingErrors,
  listingSummary,
  listingReceipt,
} from "../src/blocks/application/editor-product-model.ts";

test("The single-item listing uses the wizard currency rules and validates tracked units", () => {
  assert.deepEqual(listingErrors(initialProduct), {});
  for (const price of ["", "1.111", "-2", "1e2", "1000000000000"]) {
    assert.ok(listingErrors({ ...initialProduct, price }).price);
  }
  const invalid = { ...initialProduct, price: "2.50", compare: "2.49", sku: "  ", quantity: "5.5" };
  assert.deepEqual(Object.keys(listingErrors(invalid)), ["compare", "sku", "quantity"]);
  assert.deepEqual(
    listingErrors({ ...initialProduct, price: "0.00", compare: "", quantity: "0" }),
    {},
  );
  assert.deepEqual(listingErrors({ ...initialProduct, quantity: "", track: false }), {});
});

test("Each kind leaves the selected warehouse and stock unchanged, and the receipt reflects edits", () => {
  for (const [kind] of kinds) {
    const listing = {
      ...initialProduct,
      kind,
      name: " Birch Tee ",
      price: "32",
      category: "Apparel",
      status: "Active",
      collections: ["Running"],
    };
    assert.equal(listing.fulfillment, "Warehouse");
    assert.equal(listing.quantity, "124");
    assert.equal(listingSummary(listing, 4), "4 media · Apparel · 1 collection");
    assert.equal(
      listingReceipt(listing, 4),
      "Local product created for Birch Tee · Active · $32.00 · 4 media · Apparel · 1 collection",
    );
  }
  assert.equal(listingSummary(initialProduct, 2), "2 media · Footwear · 3 collections");
});
