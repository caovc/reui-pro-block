import { useMemo, useRef, useState } from "react";
import { Repeat } from "lucide-react";
import { toast } from "sonner";
import {
  EventCalendar,
  type EventCalendarRenderEventProps,
} from "@/components/reui/event-calendar/event-calendar";
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content";
import type {
  CalendarView,
  EventCalendarSlotInfo,
} from "@/components/reui/event-calendar/event-calendar-types";
import type { BlockMeta } from "@/data/types";
import { clock, monthDate, replaceItem, timeZone } from "./agenda-model";
import { MeetingForm } from "./agenda-person-form";
import { hotelBookings, officeMeetings, seedStreams } from "./agenda-personal-data";
import {
  anchor,
  reschedule,
  startMeeting,
  visibleMeetings,
  type Meeting,
  type MeetingData,
  type MeetingDraft,
  type Stream,
} from "./agenda-personal-model";
import { AgendaRail } from "./agenda-rail";
import { Streams } from "./agenda-streams";
import { AgendaFrame, AgendaNav, AvatarStack, NewItem } from "./agenda-ui";
import { useCalendarOpener } from "./agenda-opener";

function meetingChip({ occurrence, view, segment }: EventCalendarRenderEventProps<MeetingData>) {
  if (view !== "month") return;
  const people = occurrence.event.data?.people ?? [];
  return (
    <>
      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-(--ec-event-color)" />
      {occurrence.isRecurring && <Repeat className="size-2.5 shrink-0 opacity-70" />}
      <span className="truncate font-medium">{occurrence.event.title}</span>
      {!occurrence.allDay && segment.isStart && (
        <span className="hidden shrink-0 text-muted-foreground @[6rem]:inline">
          {clock(occurrence.start)}
        </span>
      )}
      {people.length > 0 && (
        <span className="ml-auto hidden shrink-0 @[9rem]:block">
          <AvatarStack people={people} />
        </span>
      )}
    </>
  );
}
function Planner({ block }: { block: BlockMeta }) {
  const hotel = block.id === "event-calendar-3";
  const mini = block.id === "event-calendar-2";
  const showRail = mini || hotel;
  const [streams, setStreams] = useState(() => seedStreams(hotel));
  const [events, setEvents] = useState(() => (hotel ? hotelBookings() : officeMeetings(mini)));
  const [date, setDate] = useState(anchor);
  const [view, setView] = useState<CalendarView>(showRail ? "week" : "month");
  const [draft, setDraft] = useState<MeetingDraft | null>(null);
  const meetings = useMemo(() => visibleMeetings(events, streams), [events, streams]);
  const opener = useCalendarOpener();
  const serial = useRef(0);
  const streamProps = {
    hotel,
    streams,
    events,
    onChange: (next: Stream[], entries: Meeting[]) => {
      setStreams(next);
      setEvents(entries);
    },
  };
  const resources = useMemo(() => streams.filter((stream) => stream.visible), [streams]);
  function openNew(slot?: EventCalendarSlotInfo, source?: EventTarget) {
    opener.remember(source);
    const input = startMeeting(streams, undefined, slot);
    if (!slot) {
      const hour = showRail ? "09" : "12";
      input.from = hour + ":00";
      input.to = hour + ":30";
    }
    setDraft(input);
  }
  function edit(id: string, source: EventTarget) {
    const event = events.find((item) => item.id === id);
    if (!event) return;
    opener.remember(source);
    setDraft(startMeeting(streams, event));
  }
  function close() {
    setDraft(null);
    opener.restore();
  }
  function save(event: Meeting) {
    const item = draft?.id ? event : { ...event, id: "added-" + ++serial.current };
    setEvents((current) => replaceItem(current, item));
    setStreams((current) =>
      current.map((stream) =>
        stream.id === item.resourceId ? { ...stream, visible: true } : stream,
      ),
    );
    setDate(item.start);
    close();
    toast.success((hotel ? "Booking" : "Event") + (draft?.id ? " updated" : " created"));
  }
  return (
    <AgendaFrame
      title={block.name}
      sidebar={
        showRail && (
          <AgendaRail
            {...streamProps}
            date={date}
            changeDate={setDate}
            meetings={meetings}
            onEdit={edit}
          />
        )
      }
    >
      <EventCalendar<MeetingData>
        className="h-full w-full"
        timeZone={timeZone}
        weekStartsOn={1}
        fixedWeeks
        date={date}
        onDateChange={setDate}
        view={view}
        onViewChange={setView}
        views={
          hotel
            ? ["week"]
            : mini
              ? ["month", "week", "day", "agenda"]
              : ["month", "week", "day", "days", "agenda", "resource"]
        }
        resources={resources}
        events={meetings}
        navButtonSize="default"
        scrollToHour={hotel ? 8 : 7}
        interval={60}
        snapDuration={15}
        offDays={{ dates: [monthDate(7, 16)] }}
        showDayAddButton={!hotel}
        onSlotClick={(slot, event) => openNew(slot, event.currentTarget)}
        onSelectSlot={({ start, ...slot }) => openNew({ ...slot, date: start })}
        onEventClick={(occurrence, event) => edit(occurrence.eventId, event.currentTarget)}
        onDragBlocked={() => toast.error("This entry is locked.")}
        onEventUpdate={(update) => {
          const result = reschedule(events, update);
          if (!result.events) {
            toast.error(result.error);
            return false;
          }
          setEvents(result.events);
          return true;
        }}
        renderEvent={meetingChip}
      >
        <AgendaNav showViews={!hotel}>
          <div className={showRail ? "lg:hidden" : undefined}>
            <Streams {...streamProps} />
          </div>
          <NewItem
            label={hotel ? "New booking" : mini ? "New event" : "Add event"}
            opener={opener}
            onCreate={() => openNew()}
            fill={hotel}
          />
        </AgendaNav>
        <EventCalendarContent />
      </EventCalendar>
      {draft && (
        <MeetingForm
          initial={draft}
          hotel={hotel}
          streams={streams}
          events={events}
          onSave={save}
          onClose={close}
          onDelete={(id) => {
            setEvents((current) => current.filter((event) => event.id !== id));
            close();
            toast.success(hotel ? "Booking deleted" : "Event deleted");
          }}
        />
      )}
    </AgendaFrame>
  );
}
export default function PersonalAgenda({ block }: { block: BlockMeta }) {
  return <Planner key={block.id} block={block} />;
}
