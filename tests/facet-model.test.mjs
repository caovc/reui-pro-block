import assert from "node:assert/strict";
import { test } from "node:test";
import {
  brands,
  categories,
  clearFacets,
  colors,
  filterChips,
  matchingProducts,
  materials,
  optionCounts,
  priceLabel,
  priceLimit,
  sampleFacets,
  toggleOption,
} from "../src/blocks/commerce/facet-model.ts";
import { localAssortment } from "../src/blocks/commerce/facet-stock.ts";

const full = localAssortment("extended");
const extended = sampleFacets("extended");
const blank = clearFacets();
const names = (items) => items.map((item) => item.name + " " + item.color);

test("both assortments have distinct available sizes, reachable facets and a valid starting query", () => {
  for (const catalog of ["core", "extended"]) {
    const items = localAssortment(catalog);
    assert.equal(items.length, 40);
    assert.equal(new Set(names(items)).size, items.length);
    for (const product of items) {
      assert.ok(categories[catalog].includes(product.category));
      assert.ok(brands.includes(product.brand));
      assert.ok(materials.includes(product.material));
      assert.ok(Object.hasOwn(colors, product.color));
      assert.ok(product.price > 0 && product.price <= priceLimit);
      assert.ok(product.previous === undefined || product.previous > product.price);
      assert.ok(product.sizes.length > 0);
      assert.equal(new Set(product.sizes).size, product.sizes.length);
    }
    for (const field of ["category", "material", "brand"]) {
      const counts = optionCounts(items, blank, field);
      assert.equal(
        [...counts.values()].reduce((a, b) => a + b),
        items.length,
      );
      assert.equal(counts.size, field === "brand" ? 4 : 6);
    }
    const draft = sampleFacets(catalog);
    assert.deepEqual(names(matchingProducts(items, draft)), [
      "Studio Coat Black",
      "Field Jacket Black",
    ]);
    assert.equal(filterChips(draft, catalog).length, catalog === "core" ? 4 : 8);
    assert.equal(filterChips(blank, catalog).length, 0);
  }
});

test("chips remove one value each and count both quick toggles, even on a fully populated draft", () => {
  const query = {
    ...extended,
    category: ["Outerwear", "Knitwear"],
    color: ["Black", "Rust"],
    size: ["S", "M"],
    onSale: true,
  };
  const chips = filterChips(query, "extended", " − ");
  assert.deepEqual(
    chips.map((chip) => chip.label),
    [
      "Women",
      "Outerwear",
      "Knitwear",
      "Cotton",
      "Black",
      "Rust",
      "Size S",
      "Size M",
      "Northline",
      "4★ & up",
      "$40 − $180",
      "In stock",
      "On sale",
    ],
  );
  assert.equal(chips.filter((chip) => chip.group === "quick").length, 2);
  for (const chip of chips) {
    const next = { ...query, ...chip.remove };
    const remaining = filterChips(next, "extended", " − ");
    assert.equal(remaining.length, chips.length - 1);
    assert.ok(!remaining.some((candidate) => candidate.label === chip.label));
  }
  let working = query;
  for (let i = chips.length; i > 0; i--) {
    const current = filterChips(working, "extended");
    assert.equal(current.length, i);
    working = { ...working, ...current[0].remove };
  }
  assert.deepEqual(working, blank);
  assert.deepEqual(toggleOption(query.color, "Black"), ["Rust"]);
  assert.deepEqual(toggleOption(query.color, "Olive"), ["Black", "Rust", "Olive"]);
  assert.deepEqual(query.color, ["Black", "Rust"]);
});

test("matches alternatives within one facet while requiring a single color and size combination", () => {
  const medium = { ...extended, size: ["M"] };
  assert.deepEqual(names(matchingProducts(full, medium)), ["Studio Coat Black"]);
  assert.deepEqual(names(matchingProducts(full, { ...medium, size: ["M", "L"] })), [
    "Studio Coat Black",
    "Field Jacket Black",
  ]);
  assert.deepEqual(names(matchingProducts(full, { ...medium, color: ["Black", "Navy"] })), [
    "Studio Coat Black",
    "Field Jacket Navy",
  ]);
  assert.deepEqual(
    names(matchingProducts(full, { ...medium, category: ["Outerwear", "Knitwear"] })),
    ["Studio Coat Black", "Everyday Knit Black"],
  );
  assert.equal(matchingProducts(full, { ...extended, department: "Men" }).length, 0);
  assert.equal(matchingProducts(full, { ...extended, brand: ["Field Supply"] }).length, 0);
});

test("counts exclude only their own facet and respect ratings, stock and sale", () => {
  const query = { ...blank, color: ["Olive"], size: ["M"] };
  assert.deepEqual(Object.fromEntries(optionCounts(full, query, "category")), {
    Outerwear: 1,
    Knitwear: 1,
    Bottoms: 2,
  });
  assert.equal(matchingProducts(full, { ...query, inStock: true }).length, 3);
  assert.equal(matchingProducts(full, { ...query, rating: 4 }).length, 1);
  const sale = { ...query, rating: 3, onSale: true };
  assert.deepEqual(names(matchingProducts(full, sale)), [
    "Studio Coat Olive",
    "Weekend Shorts Olive",
  ]);
  assert.equal(matchingProducts(full, { ...sale, category: ["Outerwear"] }).length, 1);
  assert.deepEqual(
    Object.fromEntries(optionCounts(full, { ...sale, category: ["Outerwear"] }, "category")),
    { Outerwear: 1, Bottoms: 1 },
  );
  assert.deepEqual(
    Object.fromEntries(optionCounts(full, { ...sale, category: ["Outerwear"] }, "brand")),
    { Northline: 1 },
  );
});

test("prices include both bounds and sorting never modifies the original collection", () => {
  const original = names(full);
  assert.deepEqual(names(matchingProducts(full, { ...extended, price: [118, 145] }, "low")), [
    "Field Jacket Black",
    "Studio Coat Black",
  ]);
  assert.deepEqual(names(matchingProducts(full, { ...extended, price: [145, 145] })), [
    "Studio Coat Black",
  ]);
  assert.deepEqual(names(matchingProducts(full, { ...extended, price: [120, 140] })), []);
  assert.equal(priceLabel(blank.price), "$0 - $240");
  assert.equal(priceLabel(extended.price, "-"), "$40-$180");
  for (const [sort, field, order] of [
    ["low", "price", 1],
    ["high", "price", -1],
    ["rating", "rating", -1],
  ]) {
    const values = matchingProducts(full, blank, sort).map((product) => product[field]);
    assert.ok(values.slice(1).every((value, index) => (value - values[index]) * order >= 0));
  }
  assert.deepEqual(names(full), original);
});
