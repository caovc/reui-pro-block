import type { CalendarEvent } from "@/components/reui/event-calendar/event-calendar-types";
import type { GanttEvent } from "@/components/reui/gantt/gantt-types";
import { invoiceShift } from "./grid-advanced-invoice-manager-model.ts";
import { closed, salesStages } from "./pipeline-record-model.ts";
import { anchor, type Opportunity } from "./pipeline-workspace-data.ts";
import { changeClose, changeTask } from "./pipeline-workspace-model.ts";

export type Entry = { row: Opportunity; kind: "close" | "task" };
type Color = "Priority" | "Stage" | "None";
const colors = ["#0ea5e9", "#8b5cf6", "#f59e0b", "#2563eb", "#10b981", "#f43f5e"];
const priority = { Cold: "#0ea5e9", Warm: "#f59e0b", Hot: "#f43f5e" };
export function eventTone(row: Opportunity, by: Color) {
  if (by === "None") return "#737373";
  if (by === "Priority") return priority[row.priority];
  return colors[salesStages.indexOf(row.stage)];
}
export function instant(day: string, time = "") {
  return new Date(day + "T" + (time || "00:00") + ":00.000Z");
}
export function isoDay(date: Date) {
  return date.toISOString().slice(0, 10);
}
export function rangeForTask(row: Opportunity) {
  const start = instant(row.due, row.time);
  const end = new Date(start.getTime() + row.minutes * 60_000);
  return { start, end, allDay: !row.time };
}
export function calendarEntries(rows: Opportunity[], by: Color) {
  const events: CalendarEvent<Entry>[] = [];
  for (const row of rows) {
    const color = eventTone(row, by);
    const common = { title: row.title, color, readOnly: row.locked };
    events.push({
      ...common,
      id: "close-" + row.id,
      start: instant(row.close),
      end: instant(invoiceShift(row.close, 1)),
      allDay: true,
      resizable: false,
      data: { row, kind: "close" },
    });
    if (!row.next || !row.due || closed(row.stage)) continue;
    events.push({
      ...common,
      ...rangeForTask(row),
      id: "task-" + row.id,
      data: { row, kind: "task" },
    });
  }
  return events;
}
export function shiftedEntry(entry: Entry, start: Date, end: Date, allDay: boolean) {
  const { row, kind } = entry;
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    start >= end ||
    row.locked
  )
    return row;
  if (kind === "close") return changeClose(row, isoDay(start));
  return changeTask(row, start, end, allDay);
}
export function newCalendarDates(date: Date) {
  const close = isoDay(date);
  return { close, opened: close < anchor ? invoiceShift(close, -45) : anchor };
}
export function barFor(row: Opportunity, by: Color): GanttEvent<Opportunity> {
  return {
    id: "bar-" + row.id,
    title: row.title,
    resourceId: row.id,
    color: eventTone(row, by),
    start: instant(row.opened),
    end: instant(invoiceShift(row.close, 1)),
    allDay: true,
    readOnly: row.locked,
    progress: row.confidence,
    data: row,
  };
}
export function moveBar(row: Opportunity, start: Date, end: Date) {
  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    start >= end ||
    row.locked
  )
    return row;
  return changeClose(row, invoiceShift(isoDay(end), -1), isoDay(start));
}
