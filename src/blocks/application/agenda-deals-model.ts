import type {
  EventCalendarProposedUpdate,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import {
  createStrataCalendarDraft,
  STRATA_CALENDAR_COLORS,
  STRATA_CALENDAR_OWNERS,
  STRATA_CALENDAR_PRIORITIES,
  strataCalendarProgress,
  validStrataCalendarDate,
  validStrataCalendarPeriod,
  type StrataCalendarMetadata,
  type StrataCalendarTask,
} from "../../templates/workflow/strata-calendar-model.ts";
import {
  dateKey,
  draftPeriod,
  monthDate,
  parsePeriod,
  type AgendaEntry,
  type PeriodFields,
} from "./agenda-model.ts";

export {
  strataCalendarDefaultView,
  STRATA_CALENDAR_VIEWS,
} from "../../templates/workflow/strata-calendar-model.ts";
export const dealDay = monthDate(1, 12);
const colors = STRATA_CALENDAR_COLORS;
export const categories = [
  { id: "Deal Closing", color: colors.Release, tag: "bg-amber-700" },
  { id: "Task", color: colors.Task, tag: "bg-slate-700" },
  { id: "Compliance", color: colors.Maintenance, tag: "bg-indigo-700" },
  { id: "Call", color: colors["On-call"], tag: "bg-sky-700" },
  { id: "Meeting", color: colors.Meeting, tag: "bg-violet-700" },
  { id: "Email", color: colors.Comms, tag: "bg-emerald-700" },
].map((item) => ({ ...item, title: item.id }));
export const owners = STRATA_CALENDAR_OWNERS.map(({ id, name }) => ({ id, title: name }));
export const priorities = STRATA_CALENDAR_PRIORITIES.map((id) => ({
  id,
  title: id[0].toUpperCase() + id.slice(1),
}));
export const workstreams = ["None", "Tasks", "Deal Pipeline", "Deliverables"].map((id) => ({
  id,
  title: id,
}));
export const counterparties = [
  "Internal",
  "Shoreline Logistics",
  "Gable Row Residences",
  "Fernwick Medical",
  "Alder Cold Storage",
  "Willow Lane Retail",
].map((id) => ({ id, title: id }));

type Attributes = Omit<StrataCalendarMetadata, "priority" | "workstream"> & {
  category: string;
  ownerId: string;
  counterparty: string;
  workstream: string;
  priority: string;
  note: string;
};
type Review = {
  attendees: string[];
  source?: { clause: string; date: string };
  comments: number;
  checks?: (StrataCalendarTask & { failed?: boolean })[];
};
export type DealData = Attributes & { review?: Review };
export type Deal = AgendaEntry<DealData>;
export type DealDraft = Attributes & PeriodFields & { title: string };

export function reviewSummary(review?: Review) {
  const items = review?.checks ?? [];
  const { complete, total } = strataCalendarProgress({ kind: "Tasks", items });
  const failed = items.filter((item) => item.failed).length;
  const pending = total - complete - failed;
  const status = failed ? "Needs review" : pending ? "In progress" : total ? "Complete" : "";
  return { total, complete, pending, failed, status };
}

// Expand business hours for both halves of overnight appointments.
export function dealHours(items: Deal[]) {
  let startHour = 8;
  let endHour = 20;
  for (const { start, end, allDay } of items) {
    if (allDay) continue;
    if (dateKey(start) !== dateKey(end)) return { startHour: 0, endHour: 24 };
    startHour = Math.min(startHour, start.getUTCHours());
    endHour = Math.max(endHour, Math.ceil(end.getUTCHours() + end.getUTCMinutes() / 60));
  }
  return { startHour, endHour };
}

export function visibleDeals(items: Deal[], categories: string[], owners: string[]) {
  return items.filter(
    ({ data }) => categories.includes(data.category) && owners.includes(data.ownerId),
  );
}

export function startDeal(date: Date, slot?: EventCalendarSlotInfo, entry?: Deal): DealDraft {
  if (entry) {
    const { review: _review, ...details } = entry.data;
    return { ...draftPeriod(date, entry), ...details, title: entry.title };
  }
  const { serviceId: _service, ...draft } = createStrataCalendarDraft(date, slot);
  return { ...draft, workstream: "None", counterparty: "Internal" };
}

export function saveDeal(
  draft: DealDraft,
  original?: Deal,
): { item: Deal; error?: never } | { error: string; item?: never } {
  const title = draft.title.trim();
  if (!title || title.length > 120) return { error: "Enter a title of up to 120 characters." };
  const period = parsePeriod(draft);
  if (!period) return { error: "Choose a valid start and a later end." };
  if (!validStrataCalendarDate(draft.dueDate)) return { error: "Choose a valid due date." };
  const category = categories.find((item) => item.id === draft.category);
  if (!category) return { error: "Choose a category." };
  if (!owners.some((person) => person.id === draft.ownerId)) return { error: "Choose an owner." };
  if (!counterparties.some((company) => company.id === draft.counterparty))
    return { error: "Choose a counterparty." };
  if (!priorities.some((priority) => priority.id === draft.priority))
    return { error: "Choose a priority." };
  if (!workstreams.some((stream) => stream.id === draft.workstream))
    return { error: "Choose a workstream." };
  if (
    [draft.reference, draft.stage, draft.status, draft.obligation, draft.room].some(
      (value) => value.length > 120,
    )
  )
    return { error: "Use up to 120 characters per field." };
  if (draft.note.length > 2000) return { error: "Keep your note within 2,000 characters." };
  return {
    item: {
      id: original?.id ?? "draft",
      title,
      ...period,
      color: category.color,
      data: {
        category: category.id,
        ownerId: draft.ownerId,
        counterparty: draft.counterparty,
        reference: draft.reference.trim(),
        stage: draft.stage.trim(),
        status: draft.status.trim(),
        priority: draft.priority,
        obligation: draft.obligation.trim(),
        dueDate: draft.dueDate,
        workstream: draft.workstream,
        room: draft.room.trim(),
        note: draft.note.trim(),
        review: original?.data.review,
      },
    },
  };
}

// Moving an appointment never changes the contractual deadline or review history.
export function moveDeal(items: Deal[], update: EventCalendarProposedUpdate<DealData>) {
  const { event, start, end, allDay } = update;
  const item = items.find((entry) => entry.id === event.id);
  if (!item || !validStrataCalendarPeriod(start, end, allDay)) return null;
  return { ...item, start, end, allDay };
}
