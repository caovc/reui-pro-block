import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cleanUpgrade,
  initialUpgrade,
  upgradeErrors,
  upgradeTotals,
} from "../src/blocks/application/wizard-upgrade-model.ts";

test("Full-period estimates separate the annual seat credit from support", () => {
  const draft = initialUpgrade();
  assert.deepEqual(upgradeTotals(draft), {
    subtotal: 36288,
    discount: 5443,
    support: 390,
    due: 31235,
  });
  assert.deepEqual(upgradeTotals({ ...draft, plan: "Team" }), {
    subtotal: 24696,
    discount: 3704,
    support: 390,
    due: 21382,
  });
  assert.deepEqual(upgradeTotals({ ...draft, plan: "Enterprise", cycle: "Monthly", seats: 120 }), {
    subtotal: 11520,
    discount: 0,
    support: 1200,
    due: 12720,
  });
  assert.equal(upgradeTotals({ ...draft, plan: "Team", seats: 31 }).discount, 2734);
  assert.equal(upgradeTotals({ ...draft, cycle: "Monthly", seats: 30 }).due, 2550);
});

test("Upgrade estimates reject partial seats, downgrades and unsupported terms", () => {
  for (const patch of [
    { seats: 29 },
    { seats: 121 },
    { seats: 30.5 },
    { seats: NaN },
    { plan: "Free" },
    { cycle: "Weekly" },
  ]) {
    assert.throws(() => upgradeTotals({ ...initialUpgrade(), ...patch }), RangeError);
  }
});

test("Moving forward validates every earlier contact and trims the local draft", () => {
  const values = { ...initialUpgrade(), owner: "  ", invoice: "x@example", po: "  PO-007  " };
  assert.deepEqual(upgradeErrors(values, 1), {});
  assert.deepEqual(Object.keys(upgradeErrors(values, 2)), ["owner"]);
  assert.deepEqual(Object.keys(upgradeErrors(values, 4)), ["owner", "invoice"]);
  const valid = { ...values, owner: " Alex@example.com ", invoice: " office@example.net " };
  assert.deepEqual(upgradeErrors(valid, 4), {});
  assert.deepEqual(cleanUpgrade(valid), {
    ...valid,
    owner: "Alex@example.com",
    invoice: "office@example.net",
    po: "PO-007",
  });
  assert.equal(valid.po, values.po);
});
