import assert from "node:assert/strict";
import test from "node:test";
import {
  leadReports,
  leadShare,
  periods,
  subscriptionReports,
  tierParts,
} from "../src/blocks/application/metrics-renewals-model.ts";

test("each period has a complete tier split and distinct reminder accounts", () => {
  for (const period of periods) {
    const { tiers, accounts } = subscriptionReports[period];
    assert.equal(
      tierParts(tiers).reduce((total, part) => total + part.value, 0),
      100,
    );
    assert.equal(new Set(accounts.map((account) => account.company)).size, accounts.length);
    assert.ok(
      accounts.every(
        (account) => Number.isInteger(account.days) && account.days > 0 && account.days <= 7,
      ),
    );
  }
  assert.deepEqual(
    tierParts(subscriptionReports["This Month"].tiers).map((part) => [part.label, part.value]),
    [
      ["Free", 60],
      ["Pro", 30],
      ["Enterprise", 10],
    ],
  );
});

test("the new lead badge and progress bar use the same share, including empty reports", () => {
  assert.deepEqual(leadShare(leadReports["This Month"]), { total: 252, percentage: 21.43 });
  assert.deepEqual(leadShare(leadReports["Last Month"]), { total: 240, percentage: 30 });
  assert.deepEqual(leadShare({ fresh: 0, returning: 0 }), { total: 0, percentage: 0 });
  assert.deepEqual(leadShare({ fresh: 2, returning: 0 }), { total: 2, percentage: 100 });
});
