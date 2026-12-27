// ReUI c-calendar-8 owns month navigation, select menus and roving day focus.
// Keep the existing schedule calendar grid styles without event markers.
import type { ComponentProps, ReactNode } from "react";
import { format, isSameMonth } from "date-fns";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { CalendarDayButton } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import "./schedule-agendas.css";

function BookingDay({ className, ...props }: ComponentProps<typeof CalendarDayButton>) {
  const { outside, today, selected } = props.modifiers;
  return (
    <CalendarDayButton
      {...props}
      className={cn(
        className,
        "sa-day",
        selected && "sa-selected",
        outside && "sa-outside",
        today && !selected && "ring-1 ring-primary/30 ring-inset",
      )}
    />
  );
}

export function BookingCalendar({
  today,
  month,
  onMonthChange,
  selected,
  onSelect,
  filter,
}: {
  today: Date;
  month: Date;
  onMonthChange: (date: Date) => void;
  selected?: Date;
  onSelect: (day: Date) => void;
  filter?: ReactNode;
}) {
  return (
    <div className="sa-calendar relative min-w-0" data-selected-weekday={selected?.getDay()}>
      <CalendarSelect
        mode="single"
        required
        month={month}
        today={today}
        selected={selected}
        onMonthChange={onMonthChange}
        onSelect={(date) => {
          onSelect(date);
          if (!isSameMonth(month, date)) onMonthChange(date);
        }}
        startMonth={new Date(2016, 0)}
        endMonth={new Date(2036, 11)}
        hideNavigation={Boolean(filter)}
        captionLayout={filter ? "dropdown-months" : "dropdown"}
        monthTriggerClassName="sa-month-select"
        yearTriggerClassName="sa-year-select"
        dropdownNavClassName={cn("sa-calendar-dropdowns", Boolean(filter) && "[&>span]:hidden")}
        labels={{ labelDayButton: (day) => format(day, "EEEE, MMMM d, yyyy") }}
        formatters={{
          formatWeekdayName: (day) => format(day, "EEE").toUpperCase(),
          formatMonthDropdown: (day) => format(day, "MMMM"),
        }}
        classNames={{
          root: "sa-native-calendar",
          months: "sa-native-months",
          month: "sa-native-month",
          nav: "sa-native-nav",
          month_caption: filter
            ? "flex h-7 w-[48%] max-w-[7.5rem] items-center"
            : "sa-native-caption",
          button_previous: "sa-calendar-previous",
          button_next: "sa-calendar-next",
          month_grid: "sa-native-grid",
          weekdays: "sa-weekdays",
          weekday: "sa-weekday",
          weeks: "sa-native-weeks",
          week: "sa-native-week",
          day: "sa-day-cell",
          today: "",
          outside: "sa-outside",
        }}
        components={{ DayButton: BookingDay }}
      />
      {filter && <div className="absolute top-0 right-0 w-[48%] max-w-[7.5rem]">{filter}</div>}
    </div>
  );
}
