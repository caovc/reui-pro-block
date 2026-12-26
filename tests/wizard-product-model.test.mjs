import { test } from "node:test";
import assert from "node:assert/strict";
import {
  firstVariant,
  productError,
  remapOptions,
  sampleProduct,
  sku,
  variantError,
  variantImage,
} from "../src/blocks/application/wizard-product-model.ts";

test("Product Setup gates each step without blocking navigation back", () => {
  const product = { ...sampleProduct, prefix: " ", price: "-1" };
  assert.equal(productError(sampleProduct, 5), undefined);
  assert.equal(productError({ ...product, name: "  " }, 1)?.step, 1);
  assert.equal(productError(product, 2), undefined);
  assert.equal(productError(product, 3)?.step, 3);
  for (const price of ["-1", "1e6", "10.342", "", "200"]) {
    assert.equal(productError({ ...sampleProduct, price }, 4)?.step, 4);
  }
  assert.equal(productError({ ...sampleProduct, variants: [] }, 5)?.step, 5);
});

test("SKU matrix checks combinations separately from SKU, stock, barcode and price", () => {
  const candidate = firstVariant(sampleProduct, "new");
  const existing = sampleProduct.variants[0];
  assert.equal(variantError(sampleProduct, candidate), undefined);
  assert.match(
    variantError(sampleProduct, { ...candidate, choices: existing.choices, sku: "UNIQUE" }),
    /combination/,
  );
  assert.match(
    variantError(sampleProduct, {
      ...candidate,
      sku: " " + sku(sampleProduct, existing).toLowerCase() + " ",
    }),
    /unique SKU/,
  );
  assert.match(variantError(sampleProduct, { ...candidate, barcode: existing.barcode }), /barcode/);
  assert.match(variantError(sampleProduct, { ...candidate, stock: "1.5" }), /Stock/);
  assert.match(variantError(sampleProduct, { ...candidate, price: "-1" }), /price/);
  assert.equal(
    variantError({ ...sampleProduct, track: false }, { ...candidate, stock: "" }),
    undefined,
  );
});

test("Editing a group keeps inventory tied to IDs and preserves custom codes", () => {
  const [color, ...rest] = sampleProduct.options;
  const changed = {
    ...color,
    values: color.values.map((v, i) => (i === 0 ? { ...v, label: "Brick", handle: "brick" } : v)),
  };
  const next = { ...sampleProduct, ...remapOptions(sampleProduct, [changed, ...rest]) };
  assert.equal(sku(next, next.variants[0]), "DKR-BRICK-8-STANDARD");
  assert.equal(sku(next, { ...next.variants[0], sku: "FIXED" }), "FIXED");
  assert.equal(next.variants[0].stock, sampleProduct.variants[0].stock);
  assert.equal(productError(next, 5), undefined);
  const removed = {
    ...next,
    ...remapOptions(next, [{ ...changed, values: changed.values.slice(1) }, ...rest]),
  };
  assert.equal(removed.variants[0].choices.color, "");
  assert.equal(removed.variants[2].choices.color, "sand");
  assert.match(productError(removed, 5).message, /Color/);
  assert.equal(productError({ ...removed, policy: "Allow partial options" }, 5), undefined);
  const merged = { ...sampleProduct, ...remapOptions(sampleProduct, rest) };
  assert.match(productError(merged, 5).message, /combination/);
});

test("Image rules fall back to available media after removing an override", () => {
  const row = sampleProduct.variants[2];
  const photos = ["hero", "side", "detail"];
  assert.equal(variantImage(sampleProduct, row, photos), "side");
  assert.equal(variantImage(sampleProduct, { ...row, image: "detail" }, photos), "detail");
  assert.equal(variantImage(sampleProduct, { ...row, image: "removed" }, photos), "side");
  assert.equal(
    variantImage(
      { ...sampleProduct, imageRule: "Use primary image", primary: "detail" },
      row,
      photos,
    ),
    "detail",
  );
  assert.equal(variantImage(sampleProduct, row, []), undefined);
});
