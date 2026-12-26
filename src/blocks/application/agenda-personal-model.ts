import { validStrataCalendarPeriod } from "../../templates/workflow/strata-calendar-model.ts";
import type {
  EventCalendarProposedUpdate,
  EventCalendarRecurrenceRule,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import {
  draftPeriod,
  monthDate,
  overlaps,
  parsePeriod,
  replaceItem,
  type AgendaEntry,
  type PeriodFields,
} from "./agenda-model.ts";

export type Stream = { id: string; title: string; color: string; visible: boolean };
export type MeetingData = {
  people: string[];
  place: string;
  notes: string;
  stay?: { status: string; plan: string; rate: number; nights: number };
};
export type Meeting = AgendaEntry<MeetingData> & { resourceId: string };
export type MeetingDraft = PeriodFields &
  MeetingData & {
    id: string;
    title: string;
    resourceId: string;
    repeat: "none" | EventCalendarRecurrenceRule["freq"];
  };
export const anchor = monthDate(7, 8);
export const colors = {
  Blue: "#2b7fff",
  Violet: "#8e51ff",
  Amber: "#fe9a00",
  Emerald: "#00bc7d",
  Rose: "#ff2056",
  Teal: "#00bba7",
  Slate: "#62748e",
  Indigo: "#615fff",
};

export function startMeeting(
  streams: Stream[],
  event?: Meeting,
  slot?: EventCalendarSlotInfo,
): MeetingDraft {
  const stream = streams.find((item) => item.visible) ?? streams[0];
  const recurrence = event?.recurrence;
  return {
    ...draftPeriod(anchor, event ?? slot),
    id: event?.id ?? "",
    title: event?.title ?? "",
    resourceId: event?.resourceId ?? slot?.resourceId ?? stream.id,
    repeat: typeof recurrence === "object" ? recurrence.freq : "none",
    people: event?.data.people ?? [],
    place: event?.data.place ?? "",
    notes: event?.data.notes ?? "",
    stay: event?.data.stay,
  };
}

export function saveMeeting(draft: MeetingDraft, id: string, existing?: Meeting): Meeting | null {
  const period = parsePeriod(draft);
  if (!draft.title.trim() || !draft.resourceId || !period || existing?.readOnly) return null;
  const prior = existing?.recurrence;
  const recurrence =
    draft.repeat === "none"
      ? undefined
      : typeof prior === "object" && prior.freq === draft.repeat
        ? prior
        : { freq: draft.repeat };
  return {
    ...period,
    id: existing?.id ?? id,
    title: draft.title.trim(),
    resourceId: draft.resourceId,
    recurrence,
    data: {
      place: draft.place.trim(),
      notes: draft.notes.trim(),
      people: draft.people,
      stay: existing?.data.stay,
    },
  };
}

export function blockedPeriod(events: Meeting[], event: Meeting) {
  return events.find(
    (item) =>
      item.id !== event.id &&
      item.readOnly &&
      item.resourceId === event.resourceId &&
      overlaps(item, event),
  );
}

export function reschedule(events: Meeting[], update: EventCalendarProposedUpdate<MeetingData>) {
  const event = events.find((item) => item.id === update.event.id);
  if (!event || event.readOnly) return { error: "This entry is locked." } as const;
  if (event.recurrence || update.occurrence?.isRecurring)
    return { error: "Edit the full series to change a repeating event." } as const;
  const { start, end, allDay } = update;
  if (!validStrataCalendarPeriod(new Date(start.getTime()), new Date(end.getTime()), allDay))
    return { error: "Choose a valid start and end." } as const;
  const next = { ...event, start, end, allDay, resourceId: update.resourceId ?? event.resourceId };
  const conflict = blockedPeriod(events, next);
  if (conflict) return { error: "This time is reserved for " + conflict.title + "." } as const;
  return { events: replaceItem(events, next) } as const;
}

export function streamError(streams: Stream[], draft: Stream) {
  const title = draft.title.trim();
  if (!title) return "Enter a name.";
  if (
    streams.some(
      (stream) => stream.id !== draft.id && stream.title.toLowerCase() === title.toLowerCase(),
    )
  )
    return "That name is already in use.";
}
export function deleteStream<T extends { resourceId: string }>(
  streams: Stream[],
  events: T[],
  id: string,
) {
  if (streams.length === 1) return { streams, events };
  return {
    streams: streams.filter((item) => item.id !== id),
    events: events.filter((item) => item.resourceId !== id),
  };
}
export function visibleMeetings(events: Meeting[], streams: Stream[]) {
  const active = new Map(
    streams.filter((stream) => stream.visible).map((stream) => [stream.id, stream.color]),
  );
  return events
    .filter((item) => active.has(item.resourceId))
    .map((event) => ({ ...event, color: active.get(event.resourceId) }));
}
export function deskCounts(rows: { event: { resourceId?: string } }[]) {
  const arrivals = rows.filter((row) => row.event.resourceId === "arrivals").length;
  const departures = rows.filter((row) => row.event.resourceId === "departures").length;
  return { arrivals, departures, jobs: rows.length - arrivals - departures };
}
