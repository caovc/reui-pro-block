import assert from "node:assert/strict";
import test from "node:test";
import {
  activityYears,
  initialMember,
  memberActivity,
  memberIssues,
  memberProgress,
  normalizeMember,
  reviewAddress,
} from "../src/blocks/application/editor-member-model.ts";

test("Activity uses 52 Sunday-starting weeks, with stable dates and distinct annual totals", () => {
  const totals = [];
  for (const year of activityYears) {
    const cells = memberActivity(Number(year));
    assert.equal(cells.length, 52 * 7);
    assert.deepEqual(cells, memberActivity(Number(year)));
    assert.equal(cells[0].date.getDay(), 0);
    assert.equal(cells.at(-1).date.getDay(), 6);
    const running = cells.filter(({ count }) => count > 0);
    assert.ok(running.every(({ date }) => date.getFullYear() === Number(year)));
    assert.equal(
      running.find(({ date }) => date.getMonth() === 3 && date.getDate() === 22).count,
      14,
    );
    totals.push(running.length);
  }
  assert.deepEqual(totals, [41, 57, 32]);
});

test("Profile errors keep a stable focus order across three tabs and affect completion", () => {
  const member = initialMember();
  assert.deepEqual(memberIssues(member), {});
  assert.equal(memberProgress(member, true, false), 92);
  assert.equal(memberProgress(member, true, true), 100);
  assert.equal(memberProgress(member, false, true), 92);
  const incomplete = {
    ...member,
    first: " ",
    last: "",
    handle: "@iris",
    organization: "\t",
    recovery: "bad",
  };
  assert.deepEqual(Object.keys(memberIssues(incomplete)), [
    "first",
    "last",
    "handle",
    "organization",
    "recovery",
  ]);
  assert.ok(memberProgress(incomplete, true, true) < memberProgress(member, true, false));
  const normalized = normalizeMember({
    ...member,
    first: " Iris ",
    handle: " IRIS-KWON ",
    recovery: " Recovery.iris@Bricklane.example ",
  });
  assert.deepEqual(normalized, member);
});

test("Additional member emails use normalized invite rules and reject case-insensitive duplicates", () => {
  const { emails } = initialMember();
  assert.equal(
    reviewAddress(" IRIS.KWON@Bricklane.example ", emails).error,
    "This email is already linked.",
  );
  assert.equal(reviewAddress("wrong@email", emails).error, "Enter a valid email address.");
  assert.deepEqual(reviewAddress(" Other+work@Bricklane.example ", emails), {
    email: "other+work@bricklane.example",
    error: undefined,
  });
  assert.equal(emails.length, 2);
});
