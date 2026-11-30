import assert from "node:assert/strict";
import test from "node:test";
import {
  addFourplexLine,
  changeFourplexBasis,
  commitFourplexCells,
  createFourplexBook,
  readFourplex,
  removeFourplexLine,
  resetFourplexLine,
  updateFourplexLine,
} from "../src/blocks/data/grid-advanced-fourplex-model.ts";

const close = (actual, expected, tolerance = 0.000001) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} != ${expected}`);

test("Fourplex original ledger balances NOI, debt, equity and both returns", () => {
  const model = readFourplex(createFourplexBook());
  close(model.income(0), 3950 * 12 * 0.93 + 120 * 12 + 85 * 12);
  close(model.expenses(0), 4680 + 1380 + 3950 * 12 * 0.93 * 0.08 + 2650 + 185 * 12 + 1200);
  close(model.noi(0), 30885.44);
  close(model.loan, 318750);
  close(model.cash, 114750);
  close(model.debtService(0), -24176.60189860592);
  close(model.principal(0), 3562.74993231002);
  close(model.appreciation(0), 12750);
  close(model.totalReturn(0), 23021.5880337041);
  close(model.cashRoi(0), (model.netCashFlow(0) / 114750) * 100);
  close(model.totalRoi(0), 20.062386086016645);
});

test("Fourplex basis conversion preserves annual money, yearly overrides and percent-of-rent dependencies", () => {
  const original = createFourplexBook();
  const annualRent = changeFourplexBasis(original, "rent", "Annual");
  assert.equal(annualRent.lines.find((line) => line.id === "rent").value, 47400);
  for (const year of [0, 1, 9])
    close(readFourplex(annualRent).totalReturn(year), readFourplex(original).totalReturn(year));
  const monthlyTax = changeFourplexBasis(original, "taxes", "Monthly");
  assert.equal(monthlyTax.lines.find((line) => line.id === "taxes").value, 390);
  close(readFourplex(monthlyTax).noi(0), 30885.44);
  const percentTax = changeFourplexBasis(original, "taxes", "% Eff. Rent");
  close(readFourplex(percentTax).noi(0), 30885.44);
  const raisedRent = updateFourplexLine(percentTax, "rent", "Rental Income", 5000);
  close(
    readFourplex(raisedRent).annual(
      raisedRent.lines.find((line) => line.id === "taxes"),
      0,
    ),
    (4680 * 5000) / 3950,
  );
  const override = commitFourplexCells(annualRent, [
    { id: "rent", columnId: "year-2", value: 70000 },
  ]);
  close(readFourplex(changeFourplexBasis(override, "rent", "Monthly")).grossRent(2), 70000);
});

test("Fourplex Cash Flow and Returns added lines flow to their intended totals exactly once", () => {
  let book = addFourplexLine(createFourplexBook(), "CASH FLOW", "cash-item");
  book = updateFourplexLine(book, "cash-item", "Laundry cash", 150);
  book = addFourplexLine(book, "RETURNS", "return-item");
  book = updateFourplexLine(book, "return-item", "Tax credit", 200);
  const baseline = readFourplex(createFourplexBook()),
    model = readFourplex(book);
  close(model.noi(0), baseline.noi(0));
  close(model.cashAvailable(0), baseline.cashAvailable(0) + 1800);
  close(model.netCashFlow(0), baseline.netCashFlow(0) + 1800);
  close(model.totalReturn(0), baseline.totalReturn(0) + 1800 + 2400);
  close(model.cashRoi(0), ((baseline.netCashFlow(0) + 1800) / 114750) * 100);
});

test("Fourplex rename retains dependency IDs; duplicate and remove update actual costs and overrides", () => {
  const baseline = createFourplexBook();
  let book = updateFourplexLine(baseline, "rent", "Apartment rent", 3950);
  close(readFourplex(book).totalReturn(0), readFourplex(baseline).totalReturn(0));
  book = commitFourplexCells(book, [{ id: "repairs", columnId: "year-1", value: 3000 }]);
  book = addFourplexLine(book, "EXPENSES", "repairs-copy", "repairs");
  close(readFourplex(book).expenses(1), readFourplex(baseline).expenses(1) - 2716.25 + 6000);
  book = removeFourplexLine(book, "repairs-copy");
  assert.equal(book.overrides["repairs-copy"], undefined);
  close(readFourplex(book).expenses(1), readFourplex(baseline).expenses(1) - 2716.25 + 3000);
  book = resetFourplexLine(book, "repairs");
  close(readFourplex(book).expenses(1), readFourplex(baseline).expenses(1));
  book = removeFourplexLine(book, "rent");
  assert.equal(readFourplex(book).effectiveRent(0), 0);
  assert.ok(Number.isFinite(readFourplex(book).totalReturn(0)));
});

test("Fourplex loan term, zero-interest amortization and payoff preserve principal", () => {
  const original = createFourplexBook();
  const fifteen = readFourplex({ ...original, term: 15 });
  assert.ok(fifteen.payment > readFourplex(original).payment);
  close(fifteen.balance(15), 0);
  close(fifteen.debtService(15), 0);
  close(fifteen.principal(15), 0);
  close(
    Array.from({ length: 15 }, (_, year) => fifteen.principal(year)).reduce((a, b) => a + b),
    318750,
  );
  const zero = readFourplex({ ...original, rate: 0 });
  close(zero.payment, 318750 / 360);
  close(zero.principal(0), 318750 / 30);
  assert.equal(readFourplex({ ...original, down: 0, closing: 0 }).totalRoi(0), null);
});

test("Fourplex appreciation assumptions feed both focused KPIs and detailed totals", () => {
  const book = updateFourplexLine(
    createFourplexBook(),
    "appreciation-rate",
    "Appreciation Rate",
    5,
  );
  const model = readFourplex(book);
  close(model.appreciation(0), 21250);
  close(model.appreciation(1), 22312.5);
  close(model.totalReturn(1), model.netCashFlow(1) + model.principal(1) + 22312.5);
  const overridden = commitFourplexCells(book, [
    { id: "appreciation-rate", columnId: "year-1", value: 2 },
  ]);
  close(readFourplex(overridden).appreciation(1), 425000 * 1.05 * 0.02);
});

test("Fourplex range edits are immutable, reject invalid entries and reset line assumptions", () => {
  const original = createFourplexBook();
  const book = commitFourplexCells(original, [
    { id: "rent", columnId: "monthly", value: 5000 },
    { id: "rent", columnId: "year-0", value: 60000 },
    { id: "vacancy", columnId: "monthly", value: 5 },
    { id: "vacancy", columnId: "year-0", value: -3000 },
  ]);
  close(readFourplex(book).effectiveRent(0), 57000);
  assert.equal(original.lines.find((line) => line.id === "rent").value, 3950);
  assert.deepEqual(original.overrides, {});
  const reset = resetFourplexLine(book, "rent");
  assert.equal(reset.lines.find((line) => line.id === "rent").value, 3950);
  assert.equal(reset.overrides.rent, undefined);
  assert.throws(() => updateFourplexLine(book, "rent", "Parking", 5000), /different line/);
  assert.throws(() => updateFourplexLine(book, "vacancy", "Vacancy", 101), /percentage/);
  assert.throws(() => updateFourplexLine(book, "taxes", "Property Taxes", -1), /non-negative/);
});
