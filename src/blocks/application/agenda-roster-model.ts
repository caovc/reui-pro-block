import type {
  EventCalendarProposedUpdate,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import { validStrataCalendarPeriod } from "../../templates/workflow/strata-calendar-model.ts";
import {
  draftPeriod,
  monthDate,
  overlaps,
  parsePeriod,
  type AgendaEntry,
  type PeriodFields,
} from "./agenda-model.ts";
import { colors, type Stream } from "./agenda-personal-model.ts";

export const departments: Stream[] = [
  { id: "dock", title: "Inbound Dock", color: "#00a6f4", visible: true },
  { id: "pick", title: "Pick Line", color: colors.Violet, visible: true },
  { id: "load", title: "Dispatch", color: colors.Emerald, visible: true },
  { id: "cold", title: "Cold Store", color: colors.Rose, visible: true },
  { id: "site", title: "Site Support", color: colors.Indigo, visible: true },
];
export const staff = [
  "Robin Tate",
  "Emery West",
  "Jules Price",
  "Leon Chen",
  "Shay Webb",
  "Jonah Rose",
  "Alexis Wells",
  "Audrey Park",
  "Will Jang",
  "Damian Hart",
  "Ezra King",
  "Mira Lau",
];
export type ShiftData = { area: string; staff: string[]; required: number; notes: string };
export type Shift = AgendaEntry<ShiftData> & { resourceId: string };
export type ShiftDraft = PeriodFields & {
  area: string;
  title: string;
  resourceId: string;
  required: number | null;
  staff: string[];
  notes: string;
};
export const rosterDay = monthDate(9, 14);

function shift(
  department: string,
  title: string,
  day: number,
  start: number,
  end: number,
  required: number,
  indices: number[],
  allDay = false,
): Shift {
  return {
    id: department + "-" + day + "-" + start,
    title,
    resourceId: department,
    allDay,
    start: monthDate(9, day, start),
    end: monthDate(9, day, end),
    data: {
      area: department === "dock" ? "Bays 1–4" : "",
      staff: indices.map((i) => staff[i]),
      required,
      notes: "",
    },
  };
}

export function seedShifts(): Shift[] {
  const weekdays = [14, 15, 16, 17, 18].flatMap((day, index) => [
    shift(
      "dock",
      "Dock AM",
      day,
      6,
      14,
      day === 18 ? 5 : 4,
      day === 15 ? [0, 1, 2] : day === 18 ? [0, 1, 2, 3, 10] : [0, 1, 2, 3],
    ),
    shift("pick", "Pick AM", day, 6, 14, 6, [4, 5, 6, 7, 8, 9].slice(0, [4, 6, 5, 4, 4][index])),
  ]);
  return [
    ...weekdays,
    shift("pick", "Pick PM", 14, 14, 22, 5, [0, 1, 4, 9, 10]),
    shift("pick", "Pick PM", 15, 14, 22, 5, [0, 1, 10]),
    shift("load", "Load Out", 16, 16, 22, 3, []),
    shift("cold", "Cold PM", 17, 14, 22, 2, [10]),
    shift("pick", "Pick PM", 18, 14, 22, 5, [0, 1, 4, 7]),
    shift("pick", "Pick AM", 19, 7, 15, 4, [0, 3, 5]),
    shift("site", "Site Cover", 19, 8, 16, 2, [1, 4]),
    shift("dock", "Dock AM", 20, 8, 14, 3, [1, 9]),
    shift("cold", "Cold AM", 20, 9, 15, 2, [3, 8]),
    shift("site", "On Call", 16, 0, 24, 1, [0], true),
    shift("site", "On Call", 19, 0, 48, 1, [1], true),
  ];
}

export function openCount(data: ShiftData) {
  return Math.max(0, data.required - data.staff.length);
}

export function visibleShifts(shifts: Shift[], groups: Stream[], query: string) {
  const active = new Map(groups.filter((group) => group.visible).map((group) => [group.id, group]));
  const search = query.trim().toLowerCase();
  return shifts
    .filter(
      (item) =>
        active.has(item.resourceId) &&
        [item.title, ...item.data.staff, active.get(item.resourceId)!.title].some((text) =>
          text.toLowerCase().includes(search),
        ),
    )
    .map((item) => ({ ...item, color: active.get(item.resourceId)?.color }));
}

export function startShift(
  groups: Stream[],
  date: Date,
  item?: Shift,
  slot?: EventCalendarSlotInfo,
): ShiftDraft {
  const stream = groups.find((group) => group.visible) ?? groups[0];
  const period = draftPeriod(date, item ?? slot);
  if (!item && !slot) {
    period.from = "06:00";
    period.to = "14:00";
  }
  return {
    ...period,
    area: item?.data.area ?? (stream.id === "dock" ? "Bay 1 to 4" : ""),
    title: item?.title ?? "",
    resourceId: item?.resourceId ?? stream.id,
    staff: item?.data.staff ?? [],
    required: item?.data.required ?? 4,
    notes: item?.data.notes ?? "",
  };
}

function validate(shifts: Shift[], item: Shift): string | undefined {
  if (shifts.some((other) => other.id === item.id && other.readOnly))
    return "Unpublish this shift before changing it.";
  if (!item.title.trim()) return "Enter a shift title.";
  if (!Number.isSafeInteger(item.data.required) || item.data.required < 1)
    return "Enter a positive whole number for headcount.";
  if (item.data.staff.length > item.data.required)
    return "Raise the headcount or remove an assignment.";
  if (
    !validStrataCalendarPeriod(
      new Date(item.start.getTime()),
      new Date(item.end.getTime()),
      !!item.allDay,
    )
  )
    return "Choose an end after the start.";
  if (item.allDay) return;
  for (const other of shifts) {
    if (other.id === item.id || other.allDay || !overlaps(item, other)) continue;
    const person = item.data.staff.find((name) => other.data.staff.includes(name));
    if (person) return person + " is already assigned to " + other.title + " at this time.";
  }
}
type ShiftResult = { error: string; item?: never } | { item: Shift; error?: never };
export function saveShift(shifts: Shift[], draft: ShiftDraft, id: string): ShiftResult {
  const period = parsePeriod(draft);
  if (!period) return { error: "Choose valid dates and an end after the start." } as const;
  const item: Shift = {
    ...period,
    id,
    title: draft.title.trim(),
    resourceId: draft.resourceId,
    data: {
      area: draft.area.trim(),
      staff: draft.staff,
      required: draft.required ?? 0,
      notes: draft.notes.trim(),
    },
  };
  const error = validate(shifts, item);
  return error ? { error } : { item };
}
export function moveShift(
  shifts: Shift[],
  update: EventCalendarProposedUpdate<ShiftData>,
): ShiftResult {
  const original = shifts.find((shift) => shift.id === update.event.id);
  if (!original) return { error: "This shift is unavailable." } as const;
  const item = { ...original, start: update.start, end: update.end, allDay: update.allDay };
  const error = validate(shifts, item);
  return error ? { error } : { item };
}
