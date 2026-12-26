// ReUI c-event-calendar-1 and c-event-calendar-2 use this navigation/toolbar
// composition. The single live store still owns paging and keyboard shortcuts.
import { useId, type ReactNode } from "react";
import type { useCalendarOpener } from "./agenda-opener";
import { Plus, Trash2 } from "lucide-react";
import {
  EventCalendarNav,
  EventCalendarNavNext,
  EventCalendarNavPrev,
  EventCalendarNavToday,
  EventCalendarTitle,
  EventCalendarToolbar,
  EventCalendarViewSwitcher,
} from "@/components/reui/event-calendar/event-calendar-nav";
import { TimePicker } from "@/components/reui/time-picker";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { initials, moveStart, type PeriodFields } from "./agenda-model";

export function AgendaFrame({
  title,
  children,
  sidebar,
}: {
  title: string;
  children: ReactNode;
  sidebar?: ReactNode;
}) {
  return (
    <section className="reui-reference h-svh min-h-[28rem] w-full min-w-0 bg-background p-4 max-[350px]:p-2">
      <h1 className="sr-only">{title}</h1>
      <Card className="h-full min-w-0 flex-row gap-0 py-0">
        {sidebar}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
      </Card>
    </section>
  );
}

export function AgendaNav({
  children,
  showViews = true,
  settings,
}: {
  children: ReactNode;
  showViews?: boolean;
  settings?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 pr-2">
      <EventCalendarNav className="min-w-0 flex-1 basis-[20rem] flex-nowrap max-[370px]:gap-0 max-[370px]:px-0">
        <EventCalendarNavToday className="max-[350px]:px-2" />
        {showViews && <EventCalendarViewSwitcher className="max-[350px]:px-2" />}
        <div className="flex shrink-0 items-center">
          <EventCalendarNavPrev />
          <EventCalendarNavNext />
        </div>
        <EventCalendarTitle className="ms-1 sm:ms-3" />
        {settings}
      </EventCalendarNav>
      <EventCalendarToolbar
        role="toolbar"
        aria-label="Calendar actions"
        className="min-w-0 max-w-full flex-wrap py-2 max-sm:w-full max-sm:pt-0"
      >
        {children}
      </EventCalendarToolbar>
    </div>
  );
}

export function NewItem({
  label,
  onCreate,
  opener: { add, remember },
  fill = false,
}: {
  label: string;
  onCreate: () => void;
  opener: ReturnType<typeof useCalendarOpener>;
  fill?: boolean;
}) {
  return (
    <Button
      type="button"
      ref={add}
      onClick={() => {
        remember();
        onCreate();
      }}
      className={fill ? "max-sm:flex-1" : "max-[350px]:px-2"}
    >
      <Plus />
      {label}
    </Button>
  );
}

export function AgendaSelect({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  options: { id: string; title: string; color?: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Field className="min-w-0 gap-1.5">
      <FieldLabel>{label}</FieldLabel>
      <Select value={value} disabled={disabled} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="w-full min-w-0">
          <span className="flex min-w-0 items-center gap-1.5">
            {options.find((item) => item.id === value)?.color && (
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: options.find((item) => item.id === value)?.color }}
              />
            )}
            <SelectValue />
          </span>
        </SelectTrigger>
        <SelectContent className="reui-reference">
          {options.map((option) => (
            <SelectItem key={option.id} value={option.id}>
              {option.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function PeriodEditor({
  value,
  onChange,
  allowAllDay = true,
  dayLabel = "All day",
  singleDate = false,
  disabled = false,
}: {
  value: PeriodFields;
  onChange: (changes: Partial<PeriodFields>) => void;
  allowAllDay?: boolean;
  dayLabel?: string;
  singleDate?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-5">
      {allowAllDay && (
        <Field orientation="horizontal" className="justify-between gap-3">
          <FieldLabel htmlFor={id + "-day"}>{dayLabel}</FieldLabel>
          <Switch
            id={id + "-day"}
            aria-label={dayLabel}
            checked={value.allDay}
            disabled={disabled}
            onCheckedChange={(allDay) => onChange({ allDay })}
          />
        </Field>
      )}
      {singleDate ? (
        <Field className="min-w-0 gap-1.5">
          <FieldLabel htmlFor={id + "-date"}>Date</FieldLabel>
          <Input
            id={id + "-date"}
            type="date"
            value={value.startDate}
            className="min-w-0 w-full"
            disabled={disabled}
            onChange={(event) =>
              onChange({ startDate: event.target.value, endDate: event.target.value })
            }
          />
        </Field>
      ) : (
        <div className="grid min-w-0 grid-cols-2 gap-2 max-[350px]:grid-cols-1">
          {(["Start", "End"] as const).map((label) => {
            const start = label === "Start";
            const date = start ? "startDate" : "endDate";
            return (
              <Field key={date} className="min-w-0 gap-1.5">
                <FieldLabel htmlFor={id + date}>{label}s</FieldLabel>
                <Input
                  type="date"
                  min="0001-01-01"
                  max="9999-12-31"
                  id={id + date}
                  aria-label={label + " date"}
                  className="min-w-0 w-full px-1.5 text-[13px]"
                  disabled={disabled}
                  value={value[date]}
                  onChange={(event) =>
                    onChange(
                      start
                        ? moveStart(value, event.target.value)
                        : { endDate: event.target.value },
                    )
                  }
                />
              </Field>
            );
          })}
        </div>
      )}
      {!value.allDay && (
        <div className="grid min-w-0 grid-cols-2 gap-2">
          {(["from", "to"] as const).map((time) => {
            const label = time === "from" ? "Start time" : "End time";
            return (
              <Field key={time} className="min-w-0 gap-1.5">
                <FieldLabel htmlFor={id + time}>
                  {singleDate
                    ? time === "from"
                      ? "Start"
                      : "End"
                    : time === "from"
                      ? "From"
                      : "To"}
                </FieldLabel>
                <TimePicker
                  id={id + time}
                  aria-label={label}
                  value={value[time]}
                  onValueChange={(next) => onChange({ [time]: next ?? "" })}
                  minuteStep={5}
                  hourCycle={12}
                  disabled={disabled}
                  className="w-full min-w-0 px-2 text-[13px]"
                />
              </Field>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AvatarStack({ people, limit = 3 }: { people: string[]; limit?: number }) {
  if (!people.length) return null;
  return (
    <span className="ml-auto flex shrink-0 -space-x-1.5" title={people.join(", ")}>
      {people.slice(0, limit).map((person) => (
        <Avatar key={person} className="size-[18px] border-2 border-background">
          <AvatarFallback className="text-[8px] font-normal">{initials(person)}</AvatarFallback>
        </Avatar>
      ))}
      {people.length > limit && (
        <span className="grid size-[18px] place-items-center rounded-full border-2 border-background bg-muted text-[8px]">
          +{people.length - limit}
        </span>
      )}
    </span>
  );
}

export function RemoveButton({
  label,
  description,
  onConfirm,
  disabled,
}: {
  label: string;
  description: string;
  onConfirm: () => void;
  disabled?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          type="button"
          aria-label={label}
          title={label}
          className="mr-auto shrink-0 text-destructive"
          size="icon"
          disabled={disabled}
        >
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="reui-reference w-[calc(100%-2rem)] [overflow-wrap:anywhere]">
        <AlertDialogHeader>
          <AlertDialogTitle>{label}?</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
