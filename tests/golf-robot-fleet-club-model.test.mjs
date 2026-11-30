import assert from "node:assert/strict";
import test from "node:test";
import { createGolfBook, golfMembers } from "../src/templates/workflow/golf-robot-fleet-model.ts";
import {
  addGolfTeePlayer,
  advanceGolfTeeTime,
  bookGolfTeeTime,
  cancelGolfTeeTime,
  chargeGolfHouseAccount,
  departGolfTeeTime,
  golfClubDay,
  golfClubTeeTimes,
  golfMemberId,
  golfTeeParty,
  removeGolfTeePlayer,
  readGolfClubMembers,
  recordGolfHousePayment,
} from "../src/templates/workflow/golf-robot-fleet-club-model.ts";

test("adding a named guest updates the parent raw book without mutating it", () => {
  const book = createGolfBook();
  const original = JSON.stringify(book);
  const time = book.teeTimes.find((row) => row.players > 0 && row.players < 4);
  const player = { id: "local-guest", name: "Casey Green", memberId: null, handicap: 18.2 };
  const next = addGolfTeePlayer(book, time.id, player).book;
  assert.equal(next.teeTimes.find((row) => row.id === time.id).players, time.players + 1);
  assert.deepEqual(
    golfTeeParty(
      next,
      next.teeTimes.find((row) => row.id === time.id),
    ).at(-1),
    player,
  );
  assert.equal(JSON.stringify(book), original);
});

test("removing the lead promotes the next named player and caps caddies at party size", () => {
  const book = createGolfBook();
  const time = book.teeTimes.find((row) => row.players === 3);
  const party = golfTeeParty(book, time);
  const next = removeGolfTeePlayer(book, time.id, party[0].id).book;
  const row = next.teeTimes.find((item) => item.id === time.id);
  assert.equal(row.member, party[1].name);
  assert.equal(row.players, 2);
  assert.equal(row.caddies, Math.min(time.caddies, 2));
  assert.equal(golfTeeParty(next, row).length, 2);
});

test("full groups, duplicate members and invalid handicaps cannot alter the book", () => {
  const book = createGolfBook();
  const original = JSON.stringify(book);
  const full = book.teeTimes.find((row) => row.players === 4);
  const partial = book.teeTimes.find((row) => row.players > 0 && row.players < 4);
  const player = {
    id: "new-player",
    name: partial.member,
    memberId: golfMemberId(partial.member),
    handicap: 18,
  };
  assert.throws(() => addGolfTeePlayer(book, full.id, player), /four players/);
  assert.throws(() => addGolfTeePlayer(book, partial.id, player), /already in/);
  assert.throws(
    () => addGolfTeePlayer(book, partial.id, { ...player, memberId: null, handicap: Infinity }),
    /handicap/,
  );
  assert.equal(JSON.stringify(book), original);
});

test("cancelling frees exactly that tee time, all four places and every assigned caddie", () => {
  const book = createGolfBook();
  const time = book.teeTimes.find((row) => row.players > 0);
  const next = cancelGolfTeeTime(book, time.id).book;
  const row = next.teeTimes.find((item) => item.id === time.id);
  assert.equal(row.players, 0);
  assert.equal(row.caddies, 0);
  assert.equal(row.member, "");
  assert.equal(row.status, "Available");
  assert.deepEqual(golfTeeParty(next, row), []);
  assert.deepEqual(
    next.teeTimes.filter((item) => item.id !== time.id),
    book.teeTimes.filter((item) => item.id !== time.id),
  );
});

test("check-in, send-to-tee and tee-off advance the same group through distinct real states", () => {
  const book = createGolfBook();
  const id = book.teeTimes.find((row) => row.status === "Booked" && row.caddies <= 2).id;
  let next = book;
  for (const status of ["Checked in", "On the tee", "On course"]) {
    next = advanceGolfTeeTime(next, id).book;
    assert.equal(next.teeTimes.find((row) => row.id === id).status, status);
  }
  assert.throws(() => advanceGolfTeeTime(next, id), /no further/);
  assert.equal(
    next.robots.filter(
      (robot) => robot.task === `Following ${next.teeTimes.find((row) => row.id === id).member}`,
    ).length,
    book.teeTimes.find((row) => row.id === id).caddies,
  );
  assert.equal(departGolfTeeTime(next, id).book, next);
});

test("departure refuses a caddie shortage atomically and assigns only the required ready caddies", () => {
  const book = createGolfBook();
  const before = JSON.stringify(book);
  const group = book.teeTimes.find((time) => time.status === "Booked" && time.caddies > 2);
  assert.throws(() => departGolfTeeTime(book, group.id), /only 2 are ready/);
  assert.equal(JSON.stringify(book), before);
  const one = book.teeTimes.find((time) => time.status === "Booked" && time.caddies === 2);
  const singleCaddie = {
    ...book,
    teeTimes: book.teeTimes.map((time) => (time.id === one.id ? { ...time, caddies: 1 } : time)),
  };
  const readyIds = book.robots
    .filter((robot) => robot.group === "Caddies" && robot.status === "Ready")
    .map((robot) => robot.id);
  const next = departGolfTeeTime(singleCaddie, one.id).book;
  assert.equal(next.teeTimes.find((time) => time.id === one.id).status, "On course");
  assert.equal(next.robots.find((robot) => robot.id === readyIds[0]).bay, null);
  assert.equal(next.robots.find((robot) => robot.id === readyIds[0]).status, "Working");
  assert.deepEqual(
    next.robots.find((robot) => robot.id === readyIds[1]),
    book.robots.find((robot) => robot.id === readyIds[1]),
  );
});

test("tomorrow's booking is retained in its own date without changing today's dashboard", () => {
  const book = createGolfBook();
  const date = golfClubDay(1);
  const time = golfClubTeeTimes(book, date).find((row) => row.players === 0);
  const next = bookGolfTeeTime(
    book,
    time.id,
    { member: golfMembers[0], players: 3, holes: 9, caddies: 2 },
    date,
  ).book;
  assert.deepEqual(next.teeTimes, book.teeTimes);
  const booked = golfClubTeeTimes(next, date).find((row) => row.id === time.id);
  assert.equal(booked.players, 3);
  assert.equal(booked.member, golfMembers[0]);
  assert.equal(booked.holes, 9);
  assert.equal(golfTeeParty(next, booked, date).length, 3);
  assert.throws(
    () =>
      bookGolfTeeTime(
        next,
        time.id,
        { member: golfMembers[1], players: 2, holes: 18, caddies: 0 },
        date,
      ),
    /already been booked/,
  );
  assert.equal(book.club, undefined);
});

test("future course settings change new dates while today's tee sheet keeps its original interval", () => {
  const book = createGolfBook();
  const configured = {
    ...book,
    admin: { course: { firstTee: 480, lastTee: 960, teeInterval: 10 } },
  };
  const tomorrow = golfClubTeeTimes(configured, golfClubDay(1));
  assert.equal(tomorrow.length, 49);
  assert.equal(tomorrow[0].minute, 480);
  assert.equal(tomorrow[1].minute - tomorrow[0].minute, 10);
  assert.equal(tomorrow.at(-1).minute, 960);
  assert.equal(golfClubTeeTimes(configured), book.teeTimes);
});

test("an already booked future date retains the agreed times after course settings change", () => {
  const book = createGolfBook();
  const date = golfClubDay(1);
  const available = golfClubTeeTimes(book, date).find((time) => time.players === 0);
  const next = bookGolfTeeTime(
    book,
    available.id,
    { member: golfMembers[0], players: 2, holes: 18, caddies: 1 },
    date,
  ).book;
  const configured = {
    ...next,
    admin: { course: { firstTee: 480, lastTee: 960, teeInterval: 10 } },
  };
  assert.equal(
    golfClubTeeTimes(configured, date).find((time) => time.id === available.id).minute,
    available.minute,
  );
});

test("a delivered request charges exactly one member and adds a matching statement entry", () => {
  const book = createGolfBook();
  const before = JSON.stringify(book);
  const member = readGolfClubMembers(book)[0];
  const next = chargeGolfHouseAccount(
    book,
    member.id,
    1600,
    "request-01",
    "Halfway lodge delivery",
  );
  assert.equal(readGolfClubMembers(next)[0].balanceCents, member.balanceCents + 1600);
  assert.equal(next.club.accountEntries.length, 1);
  assert.deepEqual(next.club.accountEntries[0], {
    id: "request-01",
    memberId: member.id,
    kind: "Charge",
    amountCents: 1600,
    description: "Halfway lodge delivery",
    date: "2026-11-24",
    minute: 920,
  });
  assert.equal(JSON.stringify(book), before);
  assert.deepEqual(readGolfClubMembers(next).slice(1), readGolfClubMembers(book).slice(1));
});

test("delivery transaction references are idempotent and free bag deliveries do not add charges", () => {
  const book = createGolfBook();
  const next = chargeGolfHouseAccount(book, golfMembers[0], 1600, "request-01", "Delivered drinks");
  assert.equal(
    chargeGolfHouseAccount(next, golfMembers[0], 1600, "request-01", "Delivered drinks"),
    next,
  );
  assert.equal(chargeGolfHouseAccount(next, golfMembers[0], 0, "free-bags", "Bag pickup"), next);
  assert.equal(next.club.accountEntries.length, 1);
});

test("recording a payment uses the same statement and can leave a real account credit", () => {
  const book = createGolfBook();
  const member = readGolfClubMembers(book)[0];
  const charged = chargeGolfHouseAccount(book, member.id, 1600, "request-01", "Delivered drinks");
  const paid = recordGolfHousePayment(charged, member.id, 2000, "payment-01", "Card payment");
  assert.equal(readGolfClubMembers(paid)[0].balanceCents, -400);
  assert.deepEqual(
    paid.club.accountEntries.map((entry) => entry.kind),
    ["Charge", "Payment"],
  );
  assert.equal(recordGolfHousePayment(paid, member.id, 2000, "payment-01", "Card payment"), paid);
});

test("invalid charges and payments cannot partly change a member or transaction history", () => {
  const book = createGolfBook();
  const before = JSON.stringify(book);
  for (const amount of [-1, 1.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() =>
      chargeGolfHouseAccount(book, golfMembers[0], amount, "invalid", "Invalid charge"),
    );
  }
  assert.throws(
    () => chargeGolfHouseAccount(book, "Unknown member", 100, "invalid", "A charge"),
    /member/,
  );
  assert.throws(
    () => chargeGolfHouseAccount(book, golfMembers[0], 100, "", "A charge"),
    /reference/,
  );
  assert.throws(
    () => recordGolfHousePayment(book, golfMembers[0], 0, "invalid", "A payment"),
    /greater than zero/,
  );
  assert.equal(JSON.stringify(book), before);
});

test("house-account transactions preserve existing tee parties and every unrelated core ledger", () => {
  const book = createGolfBook();
  const time = book.teeTimes.find((row) => row.players > 0 && row.players < 4);
  const withParty = addGolfTeePlayer(book, time.id, {
    id: "guest",
    name: "Casey Green",
    memberId: null,
    handicap: 18,
  }).book;
  const next = chargeGolfHouseAccount(withParty, golfMembers[0], 2400, "sale-01", "Tour balls");
  assert.equal(next.teeTimes, withParty.teeTimes);
  assert.equal(next.requests, withParty.requests);
  assert.equal(next.robots, withParty.robots);
  assert.equal(next.shopSales, withParty.shopSales);
  assert.deepEqual(next.club.teeParties, withParty.club.teeParties);
  assert.deepEqual(next.club.futureTeeTimes, withParty.club.futureTeeTimes);
});
