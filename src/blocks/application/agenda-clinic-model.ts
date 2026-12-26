import type {
  EventCalendarProposedUpdate,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import {
  clock,
  dateKey,
  draftPeriod,
  monthDate,
  overlaps,
  parsePeriod,
  type AgendaEntry,
  type PeriodFields,
} from "./agenda-model.ts";

export const clinicDay = monthDate(5, 14);
export const chairs = [
  ["Dr. Ada Lee", "General Dentistry"],
  ["Dr. Ray Shah", "Endodontics"],
  ["Dr. Erin Brooks", "Orthodontics"],
  ["Dr. James Novak", "Oral Surgery"],
  ["Dr. Meg Lin", "Hygiene"],
  ["Dr. Owen Vale", "Periodontics"],
  ["Dr. Nia Long", "Pediatrics"],
  ["Dr. Alex Stone", "Implantology"],
  ["Dr. Ana Diaz", "Prosthodontics"],
].map(([title, specialty], index) => ({ id: "chair-" + index, title, specialty }));
export const standardChairs = chairs.slice(0, 5).map((item) => item.id);
export const patients = [
  "Ira Bell",
  "Sam Dyer",
  "Amie Liu",
  "Kira Shah",
  "Mina Cruz",
  "Mateo Wells",
  "Galen Path",
  "Jules Hart",
  "Theo Moss",
  "Owen Smith",
].map((name, index) => ({
  name,
  code: "PT-" + (4150 + index * 11),
}));
export const services = [
  "General Checkup",
  "Scaling",
  "Crown Fitting",
  "Composite Filling",
  "Root Canal",
  "Whitening",
  "Braces Adjustment",
  "Implant Review",
  "Extraction",
];
export const statusColors: Record<string, string> = {
  Booked: "#64748b",
  Arrived: "#0ea5e9",
  "In Chair": "#8b5cf6",
  Completed: "#10b981",
  Unpaid: "#f59e0b",
  Cancelled: "#fb2c50",
};
export const statuses = Object.keys(statusColors);
export type ClinicData = {
  hold: boolean;
  code: string;
  service: string;
  status: string;
  room: string;
  note: string;
};
export type Visit = AgendaEntry<ClinicData> & { resourceId: string };
export type Appointment = PeriodFields & Omit<ClinicData, "hold"> & { resourceId: string };
export const actions = [
  "Booked",
  "Rescheduled",
  "Status",
  "Cancelled",
  "Updated",
  "Deleted",
] as const;
export type Action = (typeof actions)[number];
export type HistoryRow = { visit: Visit; action: Action; at: Date; message: string };

function scheduled(start: number, minutes: number) {
  const from = monthDate(5, 14, Math.floor(start), Math.round((start % 1) * 60));
  return { start: from, end: new Date(from.getTime() + minutes * 60_000) };
}
function hold(index: number, title: string, from: number, length: number): Visit {
  return {
    id: "hold-" + index + "-" + from,
    title,
    resourceId: chairs[index].id,
    ...scheduled(from, length),
    readOnly: true,
    color: "#94a3b8",
    data: { hold: true, code: "", service: "", status: "", room: "", note: "" },
  };
}
function visit(
  index: number,
  person: number,
  service: number,
  status: number,
  from: number,
  length: number,
): Visit {
  return {
    id: "visit-" + index + "-" + person,
    resourceId: chairs[index].id,
    title: patients[person].name,
    ...scheduled(from, length),
    color: statusColors[statuses[status]],
    data: {
      hold: false,
      code: patients[person].code,
      service: services[service],
      status: statuses[status],
      room: "Op " + (index + 1),
      note: "",
    },
  };
}
export function clinicSeed() {
  return [
    visit(0, 0, 0, 3, 8.5, 30),
    visit(0, 1, 1, 3, 9.5, 45),
    visit(0, 2, 2, 2, 11, 60),
    visit(0, 3, 3, 0, 14.25, 45),
    visit(0, 4, 0, 0, 16, 30),
    visit(1, 5, 4, 3, 9, 90),
    visit(1, 6, 4, 4, 10.75, 90),
    visit(1, 7, 3, 0, 15, 45),
    visit(2, 8, 6, 1, 10.25, 30),
    visit(2, 4, 6, 0, 10.75, 30),
    visit(2, 0, 7, 0, 14, 45),
    visit(2, 5, 6, 5, 16.5, 30),
    visit(3, 1, 8, 0, 14, 60),
    visit(3, 2, 8, 0, 15.5, 60),
    visit(4, 3, 1, 3, 8, 45),
    visit(4, 7, 5, 3, 9.25, 60),
    visit(4, 8, 1, 1, 12.5, 45),
    ...[12, 12.5, 13, 13.25, 11.5].map((start, index) => hold(index, "Lunch", start, 45)),
    hold(2, "Case review", 17.5, 60),
    hold(3, "Theatre list", 8, 300),
    hold(4, "Sterilisation", 16, 180),
  ];
}

export function filterClinic(items: Visit[], selected: string[], enabled: string[]) {
  return items.filter(
    (item) =>
      selected.includes(item.resourceId) && (item.data.hold || enabled.includes(item.data.status)),
  );
}
export function bookedVisits(items: Visit[], range: { start: Date; end: Date }) {
  return items.filter(
    (item) => !item.data.hold && item.data.status !== "Cancelled" && overlaps(item, range),
  );
}
function defaultRoom(resourceId: string) {
  const index = chairs.findIndex((chair) => chair.id === resourceId);
  return index < 0 ? "" : "Op " + (index + 1);
}
export function assignedRoom(room: string, previous: string, next: string) {
  return room === defaultRoom(previous) ? defaultRoom(next) : room;
}

export function appointmentDraft(
  date: Date,
  selected: string[],
  existing?: Visit,
  slot?: EventCalendarSlotInfo,
): Appointment {
  const from = existing ?? (slot?.allDay ? undefined : slot);
  const fields = draftPeriod(slot?.date ?? date, from);
  if (!from) fields.to = "09:30";
  const resourceId = existing?.resourceId ?? slot?.resourceId ?? selected[0] ?? chairs[0].id;
  return {
    ...fields,
    resourceId,
    allDay: false,
    code: existing?.data.code ?? "",
    service: existing?.data.service ?? services[0],
    status: existing?.data.status ?? "Booked",
    room: existing?.data.room ?? defaultRoom(resourceId),
    note: existing?.data.note ?? "",
  };
}

export function appointmentError(
  rows: Visit[],
  period: { resourceId: string; start: Date; end: Date; allDay?: boolean },
) {
  const { resourceId, start, end } = period;
  if (!chairs.some((chair) => chair.id === resourceId)) return "Choose a practitioner.";
  if (
    period.allDay ||
    !(end > start) ||
    dateKey(start) !== dateKey(end) ||
    start.getUTCHours() < 8 ||
    end.getUTCHours() * 60 + end.getUTCMinutes() > 19 * 60
  )
    return "Choose a time between 8 AM and 7 PM on one day.";
  const conflict = rows.find(
    (row) => row.data.hold && row.resourceId === resourceId && overlaps(row, period),
  );
  if (conflict) return conflict.title + " is reserved. Choose another time or chair.";
}

type Outcome = { item: Visit; error?: never } | { error: string; item?: never };
export function saveAppointment(rows: Visit[], draft: Appointment, id: string): Outcome {
  const patient = patients.find((patient) => patient.code === draft.code);
  if (!patient) return { error: "Choose a patient." };
  if (rows.some((row) => row.id === id && row.data.hold))
    return { error: "Reserved times cannot be changed." };
  const period = parsePeriod(draft);
  if (!period) return { error: "Choose an end after the start." };
  const { resourceId, code, service, status, room, note } = draft;
  const error = appointmentError(rows, { resourceId, ...period });
  if (error) return { error };
  return {
    item: {
      ...period,
      id,
      resourceId,
      title: patient.name,
      color: statusColors[status],
      data: { code, service, status, hold: false, room: room.trim(), note: note.trim() },
    },
  };
}
export function moveAppointment(
  rows: Visit[],
  update: EventCalendarProposedUpdate<ClinicData>,
): Outcome {
  const existing = rows.find((row) => row.id === update.event.id);
  if (!existing || existing.data.hold) return { error: "Reserved times cannot be changed." };
  const resourceId = update.resourceId ?? existing.resourceId;
  const { start, end, allDay } = update;
  const room = assignedRoom(existing.data.room, existing.resourceId, resourceId);
  const next = { ...existing, start, end, allDay, resourceId, data: { ...existing.data, room } };
  const error = appointmentError(rows, next);
  return error ? { error } : { item: next };
}

export function noteAction(previous: Visit | undefined, visit: Visit, removed = false): Action {
  if (removed) return "Deleted";
  if (!previous) return "Booked";
  if (previous.data.status !== visit.data.status)
    return visit.data.status === "Cancelled" ? "Cancelled" : "Status";
  if (
    previous.resourceId !== visit.resourceId ||
    previous.start.getTime() !== visit.start.getTime() ||
    previous.end.getTime() !== visit.end.getTime()
  )
    return "Rescheduled";
  return "Updated";
}
export function appendHistory(entries: HistoryRow[], visit: Visit, action: Action): HistoryRow[] {
  const at = new Date((entries[0]?.at ?? monthDate(5, 14, 11, 24)).getTime() + 60000);
  const message =
    action === "Rescheduled"
      ? "Moved to " + clock(visit.start)
      : action === "Booked"
        ? "Scheduled for " + clock(visit.start)
        : action === "Status"
          ? "Marked " + visit.data.status
          : action === "Cancelled"
            ? "Appointment cancelled"
            : action === "Deleted"
              ? "Removed from calendar"
              : "Details updated";
  return [{ action, visit, at, message }, ...entries];
}
export function seedHistory(rows: Visit[]): HistoryRow[] {
  const selected = [
    [6, "Status", 11, 24, "Marked Unpaid"],
    [11, "Cancelled", 10, 38, "Cancelled by phone"],
    [9, "Rescheduled", 9, 5, "Moved to 10:45 AM"],
    [14, "Status", 8, 47, "Marked Completed"],
    [0, "Booked", 8, 12, "Scheduled for 8:30 AM"],
  ] as const;
  return selected.map(([index, action, hour, minute, message]) => ({
    visit: rows[index],
    action,
    at: monthDate(5, 14, hour, minute),
    message,
  }));
}
