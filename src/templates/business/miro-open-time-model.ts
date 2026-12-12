import { deriveMiroChairEvents, type MiroChairBooking } from "./miro-chair-board-model";
import type { MiroChair } from "./miro-settings-data";
import { miroClinicAsOf, type MiroCalendarHours } from "./miro-settings-integration";

export interface MiroOpenTimeDraft {
  doctor: string;
  date: string;
  start: string;
  end: string;
}

type Interval = readonly [start: number, end: number];

// Bricklane's one-day opening windows, in local minutes after midnight.
// Chair IDs keep the schedule attached to its owner when the list is reordered.
const openings: Record<string, readonly Interval[]> = {
  "chair-1": [
    [480, 510],
    [600, 750],
    [825, 930],
    [990, 1110],
  ],
  "chair-2": [
    [480, 540],
    [630, 735],
    [780, 870],
    [1005, 1110],
  ],
  "chair-3": [
    [480, 615],
    [705, 795],
    [855, 930],
    [1005, 1140],
  ],
  "chair-4": [
    [525, 555],
    [690, 750],
    [945, 1035],
  ],
  "chair-5": [
    [540, 570],
    [645, 765],
    [915, 1035],
  ],
};

export function formatMiroClock(minutes: number, padHour = true) {
  const hour = Math.floor(minutes / 60);
  const displayHour = String(hour % 12 || 12).padStart(padHour ? 2 : 1, "0");
  const minute = String(minutes % 60).padStart(2, "0");
  return `${displayHour}:${minute} ${hour < 12 ? "AM" : "PM"}`;
}

export function formatMiroDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!rest) return `${hours}h`;
  return hours ? `${hours}h ${rest}m` : `${rest}m`;
}

type OpenSlot = {
  chair: MiroChair;
  start: number;
  end: number;
  draft: MiroOpenTimeDraft;
};

const appointmentMinutes = 30;

function remainingTime(windows: readonly Interval[], busy: Interval[], hours: MiroCalendarHours) {
  const free: Interval[] = [];
  const add = (from: number, until: number) => {
    // A partial quarter hour cannot be selected in the booking form.
    const start = Math.ceil(from / 15) * 15;
    const end = Math.floor(until / 15) * 15;
    if (end - start >= appointmentMinutes) free.push([start, end]);
  };
  busy.sort(([a], [b]) => a - b);
  for (const [from, until] of windows) {
    let cursor = Math.max(from, hours.opens * 60);
    const end = Math.min(until, hours.closes * 60);
    for (const [start, finish] of busy) {
      if (start >= end) break;
      if (finish <= cursor) continue;
      add(cursor, start);
      cursor = Math.max(cursor, finish);
    }
    add(cursor, end);
  }
  return free;
}

export function deriveMiroOpenTime(
  chairs: readonly MiroChair[],
  appointments: readonly MiroChairBooking[],
  hours: MiroCalendarHours,
) {
  const today = new Date(`${miroClinicAsOf}T00:00:00`);
  const minute = (value: Date) => value.getHours() * 60 + value.getMinutes();
  const events = deriveMiroChairEvents(
    appointments.filter((booking) => booking.status !== "Cancelled"),
    chairs,
  ).filter((event) => event.start.toDateString() === today.toDateString());
  const slots: OpenSlot[] = [];
  const summary = chairs.map((chair) => {
    const windows = chair.visible ? openings[chair.id] : undefined;
    const busy = events
      .filter((event) => event.resourceId === chair.id)
      .map((event): Interval => [minute(event.start), minute(event.end)]);
    const remaining = remainingTime(windows ?? [], busy, hours);
    let openMinutes = 0;
    for (const [start, end] of remaining) {
      openMinutes += end - start;
      slots.push({
        chair,
        start,
        end,
        draft: {
          date: miroClinicAsOf,
          doctor: chair.name,
          start: formatMiroClock(start),
          end: formatMiroClock(start + appointmentMinutes),
        },
      });
    }
    return { chair, active: Boolean(windows), openMinutes };
  });
  slots.sort((a, b) => a.start - b.start || a.chair.id.localeCompare(b.chair.id));
  const activeCount = summary.filter((item) => item.active).length;
  const capacityMinutes = activeCount * Math.max(0, hours.closes - hours.opens) * 60;
  const openMinutes = summary.reduce((total, item) => total + item.openMinutes, 0);
  const percent = capacityMinutes ? Math.round((openMinutes / capacityMinutes) * 100) : 0;
  return { chairs: summary, slots, openMinutes, capacityMinutes, percent };
}

export type MiroOpenTime = ReturnType<typeof deriveMiroOpenTime>;
