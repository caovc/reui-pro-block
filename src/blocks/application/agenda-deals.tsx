import { useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { EventCalendar } from "@/components/reui/event-calendar/event-calendar";
import { EventCalendarContent } from "@/components/reui/event-calendar/event-calendar-content";
import type { CalendarView } from "@/components/reui/event-calendar/event-calendar-types";
import type { BlockMeta } from "@/data/types";
import { useIsMobile } from "@/hooks/use-mobile";
import { DealChip, DealPreview } from "./agenda-deals-card";
import { seedDeals } from "./agenda-deals-data";
import { DealForm, type DealPanel } from "./agenda-deals-form";
import {
  categories,
  dealDay,
  dealHours,
  moveDeal,
  owners,
  strataCalendarDefaultView,
  STRATA_CALENDAR_VIEWS,
  visibleDeals,
  type DealData,
} from "./agenda-deals-model";
import { AgendaFilter } from "./agenda-filters";
import { replaceItem, timeZone } from "./agenda-model";
import { useCalendarOpener } from "./agenda-opener";
import { AgendaFrame, AgendaNav, NewItem } from "./agenda-ui";

const weekday = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short" });
function reveal(items: string[], id: string) {
  return items.includes(id) ? items : [...items, id];
}
export default function DealCalendar({ block }: { block: BlockMeta }) {
  const narrow = useIsMobile();
  const [date, setDate] = useState(dealDay);
  const [choice, setView] = useState<CalendarView | null>(null);
  const view = choice ?? strataCalendarDefaultView(narrow);
  const [items, setItems] = useState(seedDeals);
  const [types, setTypes] = useState(() => categories.map((item) => item.id));
  const [people, setPeople] = useState(() => owners.map((item) => item.id));
  const [panel, setPanel] = useState<DealPanel | null>(null);
  const serial = useRef(0);
  const opener = useCalendarOpener();
  const filtered = useMemo(() => visibleDeals(items, types, people), [items, types, people]);
  const { startHour, endHour } = dealHours(filtered);
  function open(next: DealPanel, source?: EventTarget) {
    opener.remember(source);
    setPanel(next);
  }
  function close() {
    setPanel(null);
    opener.restore();
  }
  return (
    <AgendaFrame title={block.name}>
      <header className="flex min-w-0 items-center justify-between gap-2 border-b px-4 py-3 max-[350px]:px-2">
        <h2 className="min-w-0 truncate text-base font-semibold">Deal Calendar</h2>
        <NewItem label="New event" opener={opener} onCreate={() => open({})} />
      </header>
      <EventCalendar<DealData>
        className="min-h-0 w-full flex-1"
        timeZone={timeZone}
        weekStartsOn={1}
        date={date}
        onDateChange={setDate}
        view={view}
        views={[...STRATA_CALENDAR_VIEWS]}
        onViewChange={setView}
        events={filtered}
        dayStartHour={startHour}
        dayEndHour={endHour}
        scrollToHour={9}
        snapDuration={15}
        interval={60}
        renderDayHeader={({ day, view }) =>
          view === "month" ? weekday.format(day) : weekday.format(day) + " " + day.getUTCDate()
        }
        renderEvent={DealChip}
        renderAgendaEvent={DealChip}
        eventTooltip={{ delay: 180, side: "bottom" }}
        renderEventTooltip={({ occurrence: { event } }) =>
          event.data && <DealPreview title={event.title} data={event.data} />
        }
        classNames={{
          timeGrid:
            "[--ec-month-bar-h:6.25rem] **:data-[slot=event-calendar-day-header]:py-1.5 **:data-[slot=event-calendar-day-header]:font-normal",
          event:
            "data-all-day:items-start data-all-day:pt-1.5 data-[view=month]:items-center data-[view=month]:py-0",
          timedChip: "py-1.5",
          eventTooltip:
            "reui-reference w-[min(24rem,calc(100vw-1rem))] max-w-none rounded-lg bg-popover p-2.5 text-popover-foreground shadow-md ring-1 ring-foreground/10 [&>svg]:hidden",
        }}
        onSlotClick={(slot, event) => open({ slot }, event.currentTarget)}
        onSelectSlot={({ start, ...slot }) => open({ slot: { ...slot, date: start } })}
        onEventClick={(occurrence, event) => {
          const entry = items.find((item) => item.id === occurrence.eventId);
          if (entry) open({ entry }, event.currentTarget);
        }}
        onEventUpdate={(update) => {
          const item = moveDeal(items, update);
          if (!item) {
            toast.error("Choose a valid period.");
            return false;
          }
          setItems((current) => replaceItem(current, item));
          toast.success("Event rescheduled locally");
          return true;
        }}
      >
        <AgendaNav>
          <AgendaFilter
            label="Category filter"
            title="Category"
            items={categories}
            value={types}
            onChange={setTypes}
          >
            Category <span className="text-muted-foreground">{types.length}</span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </AgendaFilter>
          <AgendaFilter
            label="Ownership filter"
            title="Ownership"
            items={owners}
            value={people}
            onChange={setPeople}
          >
            Ownership <span className="text-muted-foreground">{people.length}</span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </AgendaFilter>
        </AgendaNav>
        <EventCalendarContent />
      </EventCalendar>
      {panel && (
        <DealForm
          date={date}
          panel={panel}
          onCancel={close}
          onSave={(draft) => {
            const item = panel.entry ? draft : { ...draft, id: "local-deal-" + ++serial.current };
            setItems((current) => replaceItem(current, item));
            setTypes((current) => reveal(current, item.data.category));
            setPeople((current) => reveal(current, item.data.ownerId));
            setDate(item.start);
            close();
            toast.success(panel.entry ? "Event updated locally" : "Event created locally");
          }}
          onDelete={(id) => {
            setItems((current) => current.filter((item) => item.id !== id));
            close();
            toast.success("Event deleted locally");
          }}
        />
      )}
    </AgendaFrame>
  );
}
