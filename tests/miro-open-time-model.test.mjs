import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { initialMiroChairs as chairs } from "../src/templates/business/miro-settings-data.ts";

// Resolve the real clinic modules as Vite does, without loading the UI.
const business = new URL("../src/templates/business/", import.meta.url);
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith(business.href)) {
      if (specifier === "@/lib/demo-artwork")
        return nextResolve(new URL("../../lib/demo-artwork.ts", business).href, context);
      if (specifier.startsWith("./miro-") && !specifier.endsWith(".ts"))
        return nextResolve(new URL(`${specifier}.ts`, business).href, context);
    }
    return nextResolve(specifier, context);
  },
});
const { deriveMiroOpenTime, formatMiroClock, formatMiroDuration } =
  await import("../src/templates/business/miro-open-time-model.ts").finally(() =>
    hooks.deregister(),
  );

const hours = { opens: 8, closes: 19 };
const appointment = (overrides = {}) => ({
  doctor: chairs[0].name,
  patient: "Example patient",
  procedure: "General Checkup",
  date: "2026-10-22",
  time: "08:00 AM",
  status: "Booked",
  ...overrides,
});

test("open time sums the actual windows and uses a half-hour draft for a longer opening", () => {
  const day = deriveMiroOpenTime(chairs, [], hours);
  assert.equal(day.slots.length, 18);
  assert.equal(day.capacityMinutes, 55 * 60);
  assert.equal(day.percent, 50);
  assert.equal(day.openMinutes, 1650);
  assert.equal(
    day.slots.reduce((sum, slot) => sum + slot.end - slot.start, 0),
    day.openMinutes,
  );
  assert.deepEqual(
    day.chairs.map(({ openMinutes }) => openMinutes),
    [405, 360, 435, 180, 270, 0, 0, 0, 0],
  );
  assert.equal(day.slots[2].end - day.slots[2].start, 135);
  assert.deepEqual(day.slots[2].draft, {
    doctor: chairs[2].name,
    date: "2026-10-22",
    start: "08:00 AM",
    end: "08:30 AM",
  });
  assert.deepEqual(day.slots[3].draft, {
    doctor: chairs[3].name,
    date: "2026-10-22",
    start: "08:45 AM",
    end: "09:15 AM",
  });
});

test("saving a booking removes only the selected chair and time and respects the clinic day", () => {
  const other = [
    appointment({ status: "Cancelled" }),
    appointment({ date: "2026-10-23" }),
    appointment({ doctor: "Unassigned" }),
    appointment({ time: "08:30", end: "09:00" }),
  ];
  const before = deriveMiroOpenTime(chairs, other, hours);
  assert.equal(before.slots.length, 18);
  const after = deriveMiroOpenTime(chairs, [...other, appointment()], hours);
  assert.deepEqual(after.slots, before.slots.slice(1));
  assert.equal(after.chairs[0].openMinutes, 375);
  assert.equal(after.openMinutes, 1620);
  assert.equal(after.percent, 49);
});

test("overlapping visits split a chair window once and omit fragments shorter than 30 minutes", () => {
  const booked = [
    appointment({ time: "11:30 AM", end: "12:15 PM" }),
    appointment({ time: "11:00 AM", end: "11:45 AM" }),
  ];
  const day = deriveMiroOpenTime([chairs[0]], booked, { opens: 10, closes: 13 });
  assert.deepEqual(
    day.slots.map(({ start, end }) => [start, end]),
    [[600, 660]],
  );
  assert.equal(day.openMinutes, 60);
  const split = deriveMiroOpenTime([chairs[0]], [appointment({ time: "10:50", end: "11:25" })], {
    opens: 10,
    closes: 12,
  });
  assert.deepEqual(
    split.slots.map(({ start, end }) => [start, end]),
    [
      [600, 645],
      [690, 720],
    ],
  );
});

test("chair visibility, stable identity and clinic hours govern open time", () => {
  const day = deriveMiroOpenTime([chairs[3], { ...chairs[0], visible: false }], [], {
    opens: 15,
    closes: 17,
  });
  assert.equal(day.capacityMinutes, 120);
  assert.equal(day.openMinutes, 75);
  assert.equal(day.slots[0].draft.doctor, chairs[3].name);
  assert.equal(day.slots[0].draft.start, "03:45 PM");
  const empty = deriveMiroOpenTime(
    chairs.map((chair) => ({ ...chair, visible: false })),
    [],
    hours,
  );
  assert.deepEqual(empty.slots, []);
  assert.equal(empty.capacityMinutes, 0);
  assert.equal(empty.percent, 0);
});

test("clinic clock and slot duration labels distinguish noon, PM and short openings", () => {
  assert.equal(formatMiroClock(525, false), "8:45 AM");
  assert.equal(formatMiroClock(720), "12:00 PM");
  assert.equal(formatMiroClock(1140), "07:00 PM");
  assert.equal(formatMiroDuration(0), "0h");
  assert.equal(formatMiroDuration(45), "45m");
  assert.equal(formatMiroDuration(1650), "27h 30m");
});
