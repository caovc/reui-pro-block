import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addHolding,
  findCompanies,
  fundRanking,
  investments,
  movers,
  parseHolding,
  portfolio,
} from "../src/blocks/application/list-model.ts";

test("Portfolio quotes stay attached to the symbol after inserting and aggregating assets", () => {
  const base = portfolio("weekly", {});
  assert.equal(base.find((item) => item.symbol === "BTC").value, 3334.24);
  const first = addHolding({}, "ETH", "0.001");
  const next = addHolding(first, "SOL", ".5");
  const final = addHolding(next, "SOL", "0.7");
  const current = portfolio("weekly", final);
  const sol = current.filter((row) => row.name === "Solana");
  assert.equal(sol.length, 1);
  assert.equal(sol[0].symbol, "SOL");
  assert.equal(sol[0].cents, 14280);
  assert.equal(sol[0].amount, 1.2);
  assert.equal(sol[0].value, 171.36);
  assert.equal(sol[0].change, 4.8);
  const historical = portfolio("all", final).find((row) => row.symbol === "SOL");
  assert.equal(historical.value, 171.36);
  assert.equal(historical.change, 8.4);
  assert.equal(next.SOL, 500000);
  assert.equal(base.length, 4);
});

test("Portfolio quantities use integer millionths with a ceiling across periods", () => {
  for (const raw of ["", "-1", "0.00", "1e3", "1,000", "Infinity", "1.0000001", "100000.1"])
    assert.equal(parseHolding(raw), null, raw);
  assert.equal(parseHolding(" .000001 "), 1);
  assert.equal(parseHolding("100000"), 100000000000);
  assert.equal(addHolding({}, "ALGO", "97500.01"), undefined);
  const precise = addHolding({}, "SOL", "0.000035");
  assert.equal(portfolio("all", precise).find((item) => item.symbol === "SOL").value, 0);
  const rounded = addHolding({}, "SOL", "0.000036");
  assert.equal(portfolio("weekly", rounded).find((item) => item.symbol === "SOL").value, 0.01);
});

test("Fund ranges use descending values, with the same identities at all three cutoffs", () => {
  const all = fundRanking("All funds");
  assert.equal(all.length, 7);
  assert.deepEqual(fundRanking("Top 3 Funds"), all.slice(0, 3));
  assert.deepEqual(fundRanking("Top 5 Funds"), all.slice(0, 5));
  assert.ok(all.every((item, i) => !i || item.value < all[i - 1].value));
});

test("Filtering each company list preserves its amount, sign and metadata", () => {
  assert.deepEqual(findCompanies(investments, "  finance  Feb   5  "), [investments[3]]);
  assert.equal(findCompanies(investments, "kite")[0].change, -92000);
  assert.deepEqual(findCompanies(movers, "HOLD austin"), [movers[3]]);
  assert.deepEqual(findCompanies(movers, ""), movers);
  assert.deepEqual(findCompanies(investments, "xyz"), []);
});
