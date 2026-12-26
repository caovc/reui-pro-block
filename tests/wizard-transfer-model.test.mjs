import assert from "node:assert/strict";
import test from "node:test";
import {
  findPayees,
  fundingSources,
  money,
  payees,
  newTransfer,
  transferCurrencies,
  transferQuote,
} from "../src/blocks/application/wizard-transfer-model.ts";

test("saved accounts match ordered or mixed words without changing the recent list", () => {
  assert.deepEqual(findPayees(" "), payees);
  assert.deepEqual(findPayees("juniper   MAYA"), [payees[0]]);
  assert.deepEqual(findPayees("2814"), [payees[0]]);
  assert.deepEqual(findPayees("canada", true), [payees[8]]);
  assert.deepEqual(findPayees("canada"), [payees[1], payees[8]]);
  assert.deepEqual(findPayees("consulting", true), []);
  assert.deepEqual(findPayees("not a recipient"), []);
  assert.equal(payees[0].id, "maya");
});

test("amounts use decimal cents, reject extra precision and never round silently", () => {
  const [source] = fundingSources;
  for (const amount of [
    "",
    " ",
    "0",
    "0.00",
    "0.01",
    "1.13",
    "-3",
    "1e3",
    "8.999",
    "NaN",
    "00.0",
    "1,23",
    "1.2.0",
    "$3",
    "123456789123",
  ]) {
    assert.equal(transferQuote(amount, "USD", source), null, amount);
  }
  assert.equal(transferQuote("1,234.5", "USD", source).cents, 123450);
  assert.equal(transferQuote("1.14", "USD", source).received, 1);
  assert.equal(transferQuote(" 85.40 ", "USD", source).cents, 8540);
});

test("sample rates convert recipient amounts before checking funding with cent precision", () => {
  const [source, alternative] = fundingSources;
  const atLimit = transferQuote((source.balance / 100).toFixed(2), "USD", source);
  assert.equal(atLimit.remaining, 0);
  assert.equal(atLimit.shortfall, 0);
  const excess = transferQuote(((source.balance + 1) / 100).toFixed(2), "USD", source);
  assert.equal(excess.shortfall, 1);
  assert.equal(money(excess.shortfall), "$0.01");
  const quote = transferQuote("600", "EUR", source);
  assert.equal(quote.debit, 64800);
  assert.equal(quote.shortfall, 64800 - source.balance);
  assert.equal(transferQuote("600", "EUR", alternative).shortfall, 0);
  for (const { code } of transferCurrencies) {
    const quote = transferQuote("100.00", code, source);
    assert.equal(quote.debit, Math.round(quote.rate * 10000));
  }
});

test("the demo debit includes the fee and preserves the balance shortfall on review", () => {
  const draft = newTransfer();
  const quote = transferQuote(draft.amount, draft.currency, draft.source);
  assert.equal(quote.debit, 184235);
  assert.equal(quote.received, 184122);
  assert.equal(quote.shortfall, 183613);
  assert.equal(transferQuote("101.13", "GBP", draft.source).received, 12600);
});
