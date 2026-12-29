import { test } from "node:test";
import assert from "node:assert/strict";
import {
  setupDesk,
  ownerBook,
  totals,
  amountCents,
  filterDesk,
  follow,
  post,
  changeStage,
  stale,
  today,
  age,
  priceLine,
} from "../src/blocks/data/pipeline-desk-model.ts";
test("Line discounts are applied per row in cents, owner rollup includes the active deal once", () => {
  const rows = setupDesk();
  assert.deepEqual(totals(rows[0]), { saving: 540000, total: 4770000 });
  const book = ownerBook(rows, rows[0]);
  assert.equal(book.count, 4);
  assert.equal(book.total, 22578000);
  assert.equal(book.weighted, 12939900);
  assert.equal(book.others[0].account.company, "Orbit Software");
  assert.equal(
    book.others.some((row) => row.id === rows[0].id),
    false,
  );
  assert.deepEqual(priceLine({ qty: 3, price: 101, discount: 5000 }), { saving: 152, total: 151 });
  assert.deepEqual(priceLine({ qty: 3, price: 101, discount: 10000 }), { saving: 303, total: 0 });
  assert.equal(age(book.others[0]), 19);
  assert.ok(stale(book.others[0]));
});
test("Marking a deal won removes it from the open weighted total and stamps its close date", () => {
  const rows = setupDesk();
  const won = changeStage(rows[0], "Closed Won");
  assert.equal(won.close, today);
  assert.equal(won.since, today);
  assert.equal(age(won), 0);
  assert.equal(ownerBook([won, ...rows.slice(1)], won).total, 17808000);
  assert.equal(filterDesk(rows, "Negotiation", "priYA").length, 1);
  assert.equal(filterDesk(rows, "All Stages", "renewaL")[0].account.company, "Cobalt Logistics");
});
test("Local communication and subscriptions stay on the selected record", () => {
  const rows = setupDesk();
  const next = post(follow(rows[0]), "Note", "   Local context  ", "11:30 AM");
  assert.equal(next.messages.at(-1).body, "Local context");
  assert.equal(next.followers.length, 2);
  assert.equal(post(next, "Email", " ", "11:45 AM"), next);
  assert.equal(rows[0].followers.length, 3);
  assert.equal(rows[0].messages.length, 6);
  assert.equal(rows[1].messages.length, 1);
});
test("Deal amount parser checks thousands separators and precision before storing cents", () => {
  for (const bad of [" ", "0", "0.", "1.234", "1,2", "1.0,0", "2e5", "-1", "100000000"])
    assert.equal(amountCents(bad), null);
  assert.equal(amountCents("18,000"), 1800000);
  assert.equal(amountCents("0.01"), 1);
  assert.equal(amountCents("99,999,999.99"), 9999999999);
});
