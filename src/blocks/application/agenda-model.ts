// Keep one UTC schedule everywhere, including the picker and sidebar summaries.
// Strata's period adapter owns parsing, inclusive UI dates and exclusive calendar ends.
import type {
  CalendarEvent,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import {
  createStrataCalendarDraft,
  strataCalendarInputPeriod,
  validStrataCalendarDate,
  validStrataCalendarPeriod,
  type StrataCalendarInput,
} from "../../templates/workflow/strata-calendar-model.ts";

export type AgendaEntry<T> = CalendarEvent<T> & { data: T };
export type PeriodFields = Pick<
  StrataCalendarInput,
  "startDate" | "endDate" | "from" | "to" | "allDay"
>;
export type Period = { start: Date; end: Date; allDay: boolean };
export const dayMs = 86_400_000;
export const timeZone = "UTC";

export function dateKey(date: Date) {
  return new Date(date.getTime()).toISOString().slice(0, 10);
}
export function clock(date: Date) {
  return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" }).format(
    date,
  );
}
export function dayLabel(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(date);
}
export function monthDate(month: number, day: number, hour = 0, minute = 0) {
  return new Date(Date.UTC(2026, month - 1, day, hour, minute));
}

export function draftPeriod(
  anchor: Date,
  input?: EventCalendarSlotInfo | Pick<CalendarEvent, "start" | "end" | "allDay">,
): PeriodFields {
  const slot =
    input && "start" in input
      ? { date: input.start, end: input.end, allDay: !!input.allDay, view: "day" as const }
      : input;
  const { startDate, endDate, from, to, allDay } = createStrataCalendarDraft(anchor, slot);
  return { startDate, endDate, from, to, allDay };
}

export function moveStart(fields: PeriodFields, startDate: string) {
  // Keep a same-day form editable as the date changes, including keyboard clearing.
  const follows = fields.endDate === fields.startDate || !fields.startDate;
  if (follows || !validStrataCalendarDate(startDate))
    return { startDate, endDate: follows ? startDate : fields.endDate };
  if (!validStrataCalendarDate(fields.startDate) || !validStrataCalendarDate(fields.endDate))
    return { startDate };
  const span = Date.parse(fields.endDate) - Date.parse(fields.startDate);
  return { startDate, endDate: dateKey(new Date(Date.parse(startDate) + Math.max(0, span))) };
}

export function parsePeriod(fields: PeriodFields): Period | null {
  const { start, end } = strataCalendarInputPeriod({ ...createStrataCalendarDraft(), ...fields });
  if (!validStrataCalendarPeriod(start, end, fields.allDay)) return null;
  return { start, end, allDay: fields.allDay };
}

export function overlaps(a: { start: Date; end: Date }, b: { start: Date; end: Date }) {
  return a.start < b.end && a.end > b.start;
}

export function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function replaceItem<T extends { id: string }>(items: T[], item: T) {
  return items.some((row) => row.id === item.id)
    ? items.map((row) => (row.id === item.id ? item : row))
    : [...items, item];
}

export function toggleValue(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}
