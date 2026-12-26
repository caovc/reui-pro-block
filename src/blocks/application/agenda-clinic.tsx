// Resource columns follow free c-event-calendar-2. The Miro header composition
// is extended here with UTC holds, mutable chair assignments and a local desk log.
import { useMemo, useRef, useState } from "react";
import { BriefcaseMedical, CalendarDays, Clock3, ListFilter } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  EventCalendar,
  type EventCalendarRenderEventProps,
} from "@/components/reui/event-calendar/event-calendar";
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content";
import { getViewDateRange } from "@/components/reui/event-calendar/event-calendar-lib";
import type {
  CalendarView,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { BlockMeta } from "@/data/types";
import { AppointmentForm } from "./agenda-clinic-form";
import { ClinicHistory } from "./agenda-clinic-log";
import {
  appendHistory,
  appointmentDraft,
  appointmentError,
  bookedVisits,
  chairs,
  clinicDay,
  clinicSeed,
  filterClinic,
  moveAppointment,
  noteAction,
  seedHistory,
  standardChairs,
  statuses,
  type Appointment,
  type ClinicData,
  type Visit,
} from "./agenda-clinic-model";
import { AgendaFilter } from "./agenda-filters";
import { clock, initials, replaceItem, timeZone } from "./agenda-model";
import { useCalendarOpener } from "./agenda-opener";
import { AgendaFrame, AgendaNav, NewItem } from "./agenda-ui";

const chairChoices = chairs.map((chair) => ({
  ...chair,
  caption: chair.specialty,
  initials: initials(chair.title.slice(4)),
}));
const statusChoices = statuses.map((title) => ({ id: title, title }));
function visitChip({ occurrence }: EventCalendarRenderEventProps<ClinicData>) {
  const { event, start, end } = occurrence;
  if (!event.data) return;
  if (event.data.hold)
    return (
      <span className="absolute inset-0 flex items-center justify-center gap-1 text-muted-foreground [background-image:repeating-linear-gradient(135deg,transparent_0,transparent_6px,color-mix(in_srgb,currentColor_10%,transparent)_6px,color-mix(in_srgb,currentColor_10%,transparent)_7px)]">
        <Clock3 className="size-3 shrink-0" />
        <span className="truncate">{event.title}</span>
      </span>
    );
  return (
    <span className="flex h-full min-w-0 flex-col justify-start gap-1">
      <span className="flex min-w-0 shrink-0 items-center gap-1.5 text-xs">
        <span className="grid size-4 shrink-0 place-items-center rounded-full bg-foreground text-[8px] text-background">
          {initials(event.title)}
        </span>
        <span className="truncate font-medium">{event.title}</span>
        <span className="hidden shrink-0 rounded-sm bg-(--ec-event-color)/15 px-1 text-[10px] @[12rem]:inline">
          {event.data.status}
        </span>
      </span>
      {end.getTime() - start.getTime() > 30 * 60000 && (
        <span className="truncate text-muted-foreground">
          {clock(start)} · {event.data.service}
        </span>
      )}
    </span>
  );
}

export default function ClinicBoard({ block }: { block: BlockMeta }) {
  const [rows, setRows] = useState(clinicSeed);
  const [history, setHistory] = useState(() => seedHistory(rows));
  const [view, setView] = useState<CalendarView>("resource");
  const [date, setDate] = useState(clinicDay);
  const [selected, setSelected] = useState(standardChairs);
  const [enabled, setEnabled] = useState(statuses);
  const [panel, setPanel] = useState<{ draft: Appointment; existing?: Visit } | null>(null);
  const opener = useCalendarOpener();
  const serial = useRef(0);
  const activeChairs = useMemo(
    () => chairChoices.filter((item) => selected.includes(item.id)),
    [selected],
  );
  const visible = useMemo(() => filterClinic(rows, selected, enabled), [rows, selected, enabled]);
  const { activeRange } = getViewDateRange(view, date, {
    timeZone,
    weekStartsOn: 1,
    dayCount: 5,
    agendaDayCount: 30,
    fixedWeeks: true,
  });
  const booked = bookedVisits(visible, activeRange);
  function open(existing?: Visit, slot?: EventCalendarSlotInfo, source?: EventTarget) {
    if (existing?.data.hold) {
      toast.info(existing.title + " is reserved for the clinic.");
      return;
    }
    if (slot && !slot.allDay && slot.resourceId) {
      const error = appointmentError(rows, {
        resourceId: slot.resourceId,
        start: slot.date,
        end: slot.end ?? new Date(slot.date.getTime() + 30 * 60_000),
      });
      if (error) {
        toast.error(error);
        return;
      }
    }
    opener.remember(source);
    setPanel({ draft: appointmentDraft(date, selected, existing, slot), existing });
  }
  function close() {
    setPanel(null);
    opener.restore();
  }
  function commit(visit: Visit, previous?: Visit, removed = false) {
    setHistory((current) => appendHistory(current, visit, noteAction(previous, visit, removed)));
    setRows((current) =>
      removed ? current.filter((item) => item.id !== visit.id) : replaceItem(current, visit),
    );
  }
  function save(value: Visit) {
    const item = panel?.existing ? value : { ...value, id: "appointment-" + ++serial.current };
    commit(item, panel?.existing);
    if (!selected.includes(item.resourceId)) setSelected([...selected, item.resourceId]);
    if (!enabled.includes(item.data.status)) setEnabled([...enabled, item.data.status]);
    setDate(item.start);
    close();
    toast.success("Appointment saved");
  }
  return (
    <AgendaFrame title={block.name}>
      <Tabs defaultValue="calendar" className="min-h-0 min-w-0 flex-1 gap-0">
        <div className="flex h-11 shrink-0 items-center justify-between border-b px-4 max-[350px]:px-1">
          <TabsList variant="line" className="h-full gap-4 p-0">
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="history">Log History</TabsTrigger>
          </TabsList>
          <span
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
            aria-live="polite"
          >
            <CalendarDays className="size-3.5" />
            {booked.length}
            <span className="max-sm:sr-only">booked in view</span>
          </span>
        </div>
        <TabsContent value="calendar" className="min-h-0 min-w-0 flex-1">
          <EventCalendar<ClinicData>
            className="h-full w-full"
            timeZone={timeZone}
            weekStartsOn={1}
            views={["resource", "week"]}
            date={date}
            onDateChange={setDate}
            view={view}
            onViewChange={setView}
            events={visible}
            resources={activeChairs}
            dayStartHour={8}
            dayEndHour={19}
            scrollToHour={8}
            snapDuration={15}
            interval={60}
            renderResourceHeader={({ resource }) => {
              const total = booked.filter((item) => item.resourceId === resource.id).length;
              return (
                <div className="flex min-w-0 items-center gap-2 py-0.5 text-left">
                  <Avatar className="size-8">
                    <AvatarFallback className="text-[10px]">
                      {initials(resource.title.slice(4))}
                    </AvatarFallback>
                  </Avatar>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{resource.title}</span>
                    <span className="block truncate font-normal text-muted-foreground">
                      {total} {total === 1 ? "patient" : "patients"}
                    </span>
                  </span>
                </div>
              );
            }}
            renderEvent={visitChip}
            onSlotClick={(slot, event) => open(undefined, slot, event.currentTarget)}
            onSelectSlot={({ start, ...slot }) => open(undefined, { ...slot, date: start })}
            canSelectSlot={(slot) =>
              !slot.resourceId ||
              (!slot.allDay && !appointmentError(rows, { ...slot, resourceId: slot.resourceId }))
            }
            canDropEvent={(update) => !!moveAppointment(rows, update).item}
            onEventClick={(occurrence, event) =>
              open(
                rows.find((item) => item.id === occurrence.eventId),
                undefined,
                event.currentTarget,
              )
            }
            onDragBlocked={() => toast.error("Reserved times cannot be changed.")}
            onEventUpdate={(update) => {
              const result = moveAppointment(rows, update);
              if (result.error !== undefined) {
                toast.error(result.error);
                return false;
              }
              commit(
                result.item,
                rows.find((item) => item.id === result.item.id),
              );
              return true;
            }}
          >
            <AgendaNav showViews={false}>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={0}
                value={view}
                aria-label="Calendar view"
                onValueChange={(next) => {
                  if (next === "week" || next === "resource") setView(next);
                }}
              >
                <ToggleGroupItem value="resource">Day</ToggleGroupItem>
                <ToggleGroupItem value="week">Week</ToggleGroupItem>
              </ToggleGroup>
              <AgendaFilter
                label="Choose chairs"
                title="Chairs"
                items={chairChoices}
                value={selected}
                defaults={standardChairs}
                onChange={setSelected}
              >
                <BriefcaseMedical className="max-[350px]:hidden" />
                {selected.length} of {chairs.length} Chairs
              </AgendaFilter>
              <AgendaFilter
                label="Filter by status"
                title="Status"
                items={statusChoices}
                value={enabled}
                onChange={setEnabled}
              >
                <ListFilter />
                <span className="max-sm:sr-only">Filters</span>
                <Badge size="sm" variant="outline">
                  {enabled.length}
                </Badge>
              </AgendaFilter>
              <NewItem label="New Booking" onCreate={() => open()} opener={opener} fill />
            </AgendaNav>
            {selected.length === 0 ? (
              <p className="m-auto p-6 text-center text-sm text-muted-foreground">
                Select a chair to see appointments.
              </p>
            ) : (
              <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-auto">
                <EventCalendarContent
                  style={{
                    minWidth: view === "resource" ? 4.5 + selected.length * 8 + "rem" : undefined,
                  }}
                />
              </div>
            )}
          </EventCalendar>
        </TabsContent>
        <TabsContent value="history" className="flex min-h-0 min-w-0 flex-1 flex-col">
          <ClinicHistory rows={history} />
        </TabsContent>
      </Tabs>
      {panel && (
        <AppointmentForm
          {...panel}
          rows={rows}
          onSave={save}
          onCancel={close}
          onDelete={(visit) => {
            commit(visit, visit, true);
            close();
            toast.success("Appointment deleted");
          }}
        />
      )}
    </AgendaFrame>
  );
}
