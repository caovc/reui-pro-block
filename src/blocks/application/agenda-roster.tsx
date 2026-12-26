import { useId, useMemo, useRef, useState } from "react";
import { LockKeyhole, Search } from "lucide-react";
import { toast } from "sonner";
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
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import type { BlockMeta } from "@/data/types";
import { useIsMobile } from "@/hooks/use-mobile";
import { AgendaEditor, PeoplePicker } from "./agenda-editor";
import { clock, overlaps, replaceItem, timeZone } from "./agenda-model";
import { useCalendarOpener } from "./agenda-opener";
import type { Stream } from "./agenda-personal-model";
import {
  departments,
  moveShift,
  openCount,
  rosterDay,
  saveShift,
  seedShifts,
  staff,
  startShift,
  visibleShifts,
  type Shift,
  type ShiftData,
  type ShiftDraft,
} from "./agenda-roster-model";
import { Streams } from "./agenda-streams";
import {
  AgendaFrame,
  AgendaNav,
  AgendaSelect,
  AvatarStack,
  NewItem,
  PeriodEditor,
  RemoveButton,
} from "./agenda-ui";

function shiftChip({ occurrence, view }: EventCalendarRenderEventProps<ShiftData>) {
  const { event } = occurrence;
  const data = event.data;
  if (!data) return;
  const missing = openCount(data);
  const compact = view === "month" || occurrence.allDay;
  const coverage = (
    <span
      className={
        missing ? "shrink-0 text-amber-800 dark:text-amber-300" : "shrink-0 text-muted-foreground"
      }
    >
      {missing ? missing + " open" : data.staff.length + "/" + data.required}
    </span>
  );
  return (
    <span
      className={
        compact
          ? "flex w-full min-w-0 items-center gap-1"
          : "flex h-full w-full min-w-0 flex-col items-start gap-0.5"
      }
    >
      {compact && <span className="size-1.5 shrink-0 rounded-full bg-(--ec-event-color)" />}
      <span className="flex min-w-0 max-w-full items-center gap-1 font-medium">
        {event.readOnly && <LockKeyhole aria-label="Published" className="size-3 shrink-0" />}
        <span className="truncate">{event.title}</span>
      </span>
      {!compact && (
        <>
          <span className="hidden max-w-full truncate text-muted-foreground @[10rem]:block">
            {clock(occurrence.start)} – {clock(occurrence.end)}
          </span>
          <span className="max-w-full overflow-hidden">
            <AvatarStack people={data.staff} />
          </span>
        </>
      )}
      <span className={compact ? "ml-auto" : "max-w-full truncate"}>{coverage}</span>
      {!compact && (
        <span className="hidden max-w-full truncate text-muted-foreground @[15rem]:block">
          {data.staff.map((name) => name.split(" ")[0]).join(", ")}
        </span>
      )}
    </span>
  );
}

type ShiftPanel = { entry?: Shift; slot?: EventCalendarSlotInfo };
function ShiftEditor({
  panel,
  items,
  groups,
  date,
  onClose,
  onSave,
  onDelete,
}: {
  panel: ShiftPanel;
  items: Shift[];
  groups: Stream[];
  date: Date;
  onClose: () => void;
  onSave: (item: Shift) => void;
  onDelete: (id: string) => void;
}) {
  const { entry, slot } = panel;
  const id = useId();
  const [draft, setDraft] = useState(() => startShift(groups, date, entry, slot));
  const [error, setError] = useState("");
  const locked = !!entry?.readOnly;
  const missing = (draft.required ?? 0) - draft.staff.length;
  function patch(change: Partial<ShiftDraft>) {
    setDraft((value) => ({ ...value, ...change }));
    setError("");
  }
  function save(publish = false) {
    if (entry?.readOnly) {
      onSave({ ...entry, readOnly: false });
      return;
    }
    const result = saveShift(items, draft, entry?.id ?? id);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    onSave({ ...result.item, readOnly: publish });
  }
  return (
    <AgendaEditor
      title={locked ? "Published Shift" : entry ? "Edit Shift" : "New Shift"}
      description="Plan coverage for this shift."
      submit={entry ? "Save changes" : "Create Shift"}
      onSave={locked ? undefined : () => save()}
      error={error}
      onCancel={onClose}
      actions={
        entry && (
          <>
            {!locked && (
              <RemoveButton
                label="Delete shift"
                description={"Remove " + entry.title + " and its assignments?"}
                onConfirm={() => onDelete(entry.id)}
              />
            )}
            <Button type="button" variant="secondary" onClick={() => save(true)}>
              {locked ? "Unpublish" : "Publish"}
            </Button>
          </>
        )
      }
    >
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-shift"}>Shift</FieldLabel>
        <Input
          id={id + "-shift"}
          value={draft.title}
          placeholder="Dock AM"
          maxLength={80}
          disabled={locked}
          aria-invalid={!!error && !draft.title.trim()}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </Field>
      <AgendaSelect
        label="Department"
        value={draft.resourceId}
        options={groups}
        disabled={locked}
        onChange={(resourceId) => patch({ resourceId })}
      />
      <PeriodEditor value={draft} onChange={patch} disabled={locked} dayLabel="Standby" />
      {draft.allDay && (
        <p className="text-xs text-muted-foreground">Standby cover can overlap a timed shift.</p>
      )}
      <div className="grid min-w-0 grid-cols-2 gap-3 max-[350px]:grid-cols-1">
        <Field className="min-w-0 gap-1.5">
          <FieldLabel htmlFor={id + "-area"}>Area</FieldLabel>
          <Input
            id={id + "-area"}
            placeholder="Bay 1 to 4"
            disabled={locked}
            value={draft.area}
            onChange={(event) => patch({ area: event.target.value })}
          />
        </Field>
        <Field className="min-w-0 gap-1.5">
          <FieldLabel htmlFor={id + "-count"}>Headcount</FieldLabel>
          <NumberField
            min={1}
            step={1}
            value={draft.required}
            disabled={locked}
            onValueChange={(required) => patch({ required })}
          >
            <NumberFieldGroup>
              <NumberFieldDecrement aria-label="Decrease headcount" />
              <NumberFieldInput id={id + "-count"} aria-label="Headcount" className="min-w-0" />
              <NumberFieldIncrement aria-label="Increase headcount" />
            </NumberFieldGroup>
          </NumberField>
        </Field>
      </div>
      <div className="grid min-w-0 gap-1.5">
        <PeoplePicker
          label="Assigned Staff"
          items={staff}
          placeholder="Search staff…"
          disabled={locked}
          value={draft.staff}
          onChange={(staff) => patch({ staff })}
        />
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {draft.staff.length} of {draft.required ?? 0} filled,{" "}
          {missing >= 0 ? missing + " still open" : -missing + " over capacity"}
        </p>
      </div>
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-note"}>Handover Note</FieldLabel>
        <Textarea
          placeholder="Note for the next shift"
          id={id + "-note"}
          disabled={locked}
          maxLength={2000}
          value={draft.notes}
          onChange={(event) => patch({ notes: event.target.value })}
        />
      </Field>
    </AgendaEditor>
  );
}

export default function ShiftRoster({ block }: { block: BlockMeta }) {
  const narrow = useIsMobile();
  const [date, setDate] = useState(rosterDay);
  const [selectedView, setView] = useState<CalendarView | null>(null);
  const view = selectedView ?? (narrow ? "day" : "week");
  const [groups, setGroups] = useState(departments);
  const [items, setItems] = useState(seedShifts);
  const [search, setSearch] = useState("");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [panel, setPanel] = useState<ShiftPanel | null>(null);
  const opener = useCalendarOpener();
  const serial = useRef(0);
  const filtered = useMemo(() => visibleShifts(items, groups, search), [items, groups, search]);
  const { activeRange } = getViewDateRange(view, date, {
    timeZone,
    weekStartsOn: 1,
    dayCount: 5,
    agendaDayCount: 30,
    fixedWeeks: true,
  });
  const vacancies = filtered
    .filter((item) => overlaps(item, activeRange))
    .reduce((total, item) => total + openCount(item.data), 0);
  const shown = useMemo(
    () => (onlyOpen ? filtered.filter((item) => openCount(item.data) > 0) : filtered),
    [filtered, onlyOpen],
  );
  function open(next: ShiftPanel, source?: EventTarget) {
    opener.remember(source);
    setPanel(next);
  }
  function close() {
    setPanel(null);
    opener.restore();
  }
  return (
    <AgendaFrame title={block.name}>
      <EventCalendar<ShiftData>
        className="h-full w-full"
        timeZone={timeZone}
        weekStartsOn={1}
        views={["day", "week", "month"]}
        events={shown}
        date={date}
        onDateChange={setDate}
        view={view}
        onViewChange={setView}
        dayStartHour={5}
        dayEndHour={24}
        scrollToHour={6}
        interval={60}
        snapDuration={15}
        renderEvent={shiftChip}
        onSlotClick={(slot, event) => open({ slot }, event.currentTarget)}
        onSelectSlot={({ start, ...slot }) => open({ slot: { ...slot, date: start } })}
        onEventClick={(occurrence, event) =>
          open({ entry: items.find((item) => item.id === occurrence.eventId) }, event.currentTarget)
        }
        onDragBlocked={() => toast.error("Unpublish this shift before changing it.")}
        onEventUpdate={(update) => {
          const result = moveShift(items, update);
          if (result.error !== undefined) {
            toast.error(result.error);
            return false;
          }
          setItems((current) => replaceItem(current, result.item));
          return true;
        }}
      >
        <AgendaNav>
          <InputGroup className="min-w-0 max-sm:basis-full sm:w-52">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search shifts or staff"
              placeholder="Search shifts or staff…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>
          <Streams
            streams={groups}
            events={items}
            hotel={false}
            department
            onChange={(departments, shifts) => {
              setGroups(departments);
              setItems(shifts);
            }}
          />
          <Toggle
            variant="outline"
            pressed={onlyOpen}
            onPressedChange={setOnlyOpen}
            className="gap-2 max-[350px]:px-1.5"
          >
            <span className="size-2 rounded-full bg-amber-500" />
            {vacancies} Open
          </Toggle>
          <NewItem label="New shift" opener={opener} onCreate={() => open({})} />
        </AgendaNav>
        <EventCalendarContent />
      </EventCalendar>
      {panel && (
        <ShiftEditor
          panel={panel}
          items={items}
          groups={groups}
          date={date}
          onClose={close}
          onDelete={(id) => {
            setItems((current) => current.filter((item) => item.id !== id));
            close();
            toast.success("Shift deleted");
          }}
          onSave={(shift) => {
            const item = panel.entry ? shift : { ...shift, id: "new-shift-" + ++serial.current };
            setItems((current) => replaceItem(current, item));
            setGroups((current) =>
              current.map((group) =>
                group.id === item.resourceId ? { ...group, visible: true } : group,
              ),
            );
            setSearch("");
            if (!openCount(item.data)) setOnlyOpen(false);
            setDate(item.start);
            close();
            toast.success(
              item.readOnly
                ? "Shift published"
                : panel.entry?.readOnly
                  ? "Shift unpublished"
                  : "Shift saved",
            );
          }}
        />
      )}
    </AgendaFrame>
  );
}
