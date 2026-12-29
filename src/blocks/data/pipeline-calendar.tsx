// ReUI c-event-calendar-1 / c-event-calendar-2 navigation and live calendar views.
import { useMemo, useState } from "react";
import { Check, Flag, Lock, TriangleAlert, X } from "lucide-react";
import { EventCalendar } from "@/components/reui/event-calendar/event-calendar";
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content";
import {
  EventCalendarNav,
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarTitle,
} from "@/components/reui/event-calendar/event-calendar-nav";
import type {
  CalendarView,
  EventCalendarOccurrence,
} from "@/components/reui/event-calendar/event-calendar-types";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { useIsMobile } from "@/hooks/use-mobile";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { activityIcons } from "./pipeline-icons";
import type { PipelineState } from "./pipeline-manager";
import {
  calendarEntries,
  instant,
  newCalendarDates,
  shiftedEntry,
  type Entry,
} from "./pipeline-schedule-model";
import { anchor } from "./pipeline-workspace-data";
import { abbreviated, accountFor } from "./pipeline-workspace-model";

const ranges = ["month", "week", "day", "agenda"] as const;
const clock = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});
const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
function Chip({ occurrence }: { occurrence: EventCalendarOccurrence<Entry> }) {
  const item = occurrence.event.data;
  if (!item) return null;
  const { row, kind } = item;
  const closing = kind === "close";
  const Icon = !closing
    ? activityIcons[row.kind]
    : row.locked
      ? Lock
      : row.stage === "Closed Won"
        ? Check
        : row.stage === "Closed Lost"
          ? X
          : Flag;
  return (
    <span className="flex min-w-0 flex-1 items-center gap-1 text-xs">
      <Icon className="size-3 shrink-0 opacity-70" />
      <span className="font-mono opacity-60 max-sm:hidden">{accountFor(row)[1]}</span>
      <span className="min-w-0 flex-1 truncate font-medium">{row.title}</span>
      {!closing && row.due < anchor && (
        <TriangleAlert aria-label="Overdue" className="size-3 shrink-0 text-destructive" />
      )}
      <span className="shrink-0 opacity-70 max-sm:hidden">
        {closing ? abbreviated(row.amount) : !occurrence.allDay && clock.format(occurrence.start)}
      </span>
    </span>
  );
}

export function PipelineCalendar({ state }: { state: PipelineState }) {
  const compact = useIsMobile();
  const [date, change] = useState(() => instant(anchor));
  const [selected, set] = useState<CalendarView | null>(null);
  const view = selected ?? (compact ? "agenda" : "month");
  // A six-week month needs space for all-day lanes and timed deals.
  // ReUI page mode lets each row grow with its events on narrow screens.
  const growMonth = compact && view === "month";
  const entries = useMemo(
    () => calendarEntries(state.rows, state.color),
    [state.rows, state.color],
  );
  function add(date: Date, trigger: EventTarget | null) {
    state.add(
      trigger instanceof HTMLElement ? trigger : null,
      undefined,
      undefined,
      newCalendarDates(date),
    );
  }
  return (
    <EventCalendar<Entry>
      scrollMode={growMonth ? "page" : "contained"}
      className={
        growMonth
          ? "h-auto min-w-0"
          : "h-[clamp(33rem,calc(100dvh-11rem),46.25rem)] min-w-0 sm:h-[46.25rem]"
      }
      timeZone="UTC"
      weekStartsOn={1}
      date={date}
      onDateChange={change}
      view={view}
      views={[...ranges]}
      onViewChange={set}
      events={entries}
      dayStartHour={0}
      dayEndHour={24}
      scrollToHour={9}
      snapDuration={15}
      maxEventsPerCell={3}
      offDays
      renderDayHeader={({ day, view }) =>
        view === "month" ? weekday.format(day) : weekday.format(day) + " " + day.getUTCDate()
      }
      renderEvent={Chip}
      renderAgendaEvent={Chip}
      eventTooltip={{ delay: 180, side: "bottom" }}
      renderEventTooltip={({ occurrence }) => {
        const item = occurrence.event.data;
        if (!item) return null;
        const { row, kind } = item;
        return (
          <div className="max-w-64 space-y-1 text-xs [overflow-wrap:anywhere]">
            <p className="font-semibold">{row.title}</p>
            <p>
              {row.account} · {row.owner}
            </p>
            <p>
              {kind === "task"
                ? row.next + " · " + invoiceDate(row.due)
                : "Closes " + invoiceDate(row.close) + " · " + abbreviated(row.amount)}
            </p>
          </div>
        );
      }}
      onSlotClick={(slot, event) => add(slot.date, event.currentTarget)}
      onSelectSlot={(slot) => add(slot.start, null)}
      onEventClick={(occurrence, event) => {
        const row = occurrence.event.data?.row;
        if (row) state.open("view", row, event.currentTarget as HTMLElement);
      }}
      onEventUpdate={(update) => {
        const item = update.event.data;
        if (!item) return false;
        const next = shiftedEntry(item, update.start, update.end, update.allDay);
        if (next === item.row) return false;
        return state.apply(
          [next],
          item.kind === "task" ? "Activity rescheduled." : "Close date updated.",
        );
      }}
    >
      <EventCalendarNav className="gap-1 px-3 sm:px-4">
        <Button variant="ghost" size="sm" onClick={() => change(instant(anchor))}>
          Today
        </Button>
        <EventCalendarNavPrev />
        <EventCalendarNavNext />
        <EventCalendarTitle className="ms-2" />
        <ButtonGroup
          aria-label="Calendar range"
          className="min-w-0 max-sm:mt-1 max-sm:w-full max-sm:basis-full sm:ms-auto"
        >
          {ranges.map((name) => (
            <Button
              key={name}
              variant="outline"
              size="sm"
              aria-pressed={view === name}
              className="aria-pressed:bg-muted max-sm:min-w-0 max-sm:flex-1 max-sm:px-1! max-sm:text-xs"
              onClick={() => set(name)}
            >
              {name[0].toUpperCase() + name.slice(1)}
            </Button>
          ))}
        </ButtonGroup>
      </EventCalendarNav>
      <EventCalendarContent />
    </EventCalendar>
  );
}
