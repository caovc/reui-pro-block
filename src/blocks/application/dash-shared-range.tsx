// ReUI c-calendar-29 (MIT), adapted to the fixed business day with draft/apply behavior.
// The other project picker follows the system clock and commits each partial selection.
import { format, isSameDay } from "date-fns";
import { cn } from "@/lib/utils";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  defaultReport,
  rangePresets,
  rangeText,
  reportEnd,
  reportStart,
  type ReportRange,
} from "./dash-shared-range-model";

export default function ReportRangePicker({
  value,
  onChange,
  minDate = reportStart,
  maxDate = reportEnd,
  initialRange = defaultReport,
  presets = rangePresets(maxDate),
  formatLabel = rangeText,
  ariaLabel,
  className,
}: {
  minDate?: Date;
  maxDate?: Date;
  initialRange?: ReportRange;
  presets?: ReadonlyArray<readonly [string, ReportRange]>;
  formatLabel?: (range: ReportRange) => string;
  ariaLabel?: string;
  className?: string;
  value: ReportRange;
  onChange: (range: ReportRange) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange>(value);
  const [month, setMonth] = useState(value.from);
  const compact = useIsMobile();
  function select(next: ReportRange) {
    setDraft(next);
    setMonth(next.from);
  }
  const label = formatLabel(value);
  return (
    <Popover
      open={open}
      onOpenChange={(show) => {
        if (show) select(value);
        setOpen(show);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          aria-label={ariaLabel ?? label}
          className={cn(
            "w-48 min-w-0 justify-between font-normal min-[370px]:w-[15.625rem]",
            className,
          )}
        >
          <span className="truncate min-[370px]:hidden">
            {formatLabel === rangeText
              ? format(value.from, "MMM d") + " - " + format(value.to, "MMM d, yyyy")
              : label}
          </span>
          <span className="hidden truncate min-[370px]:inline">{label}</span>
          <CalendarDays className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Report date range"
        collisionPadding={10}
        className="reui-reference max-h-[min(85dvh,var(--radix-popover-content-available-height,85dvh))] w-auto max-w-[calc(100vw-1.5rem)] gap-0 overflow-y-auto p-0"
      >
        <div className="flex flex-col md:flex-row">
          <div className="grid grid-cols-2 gap-0.5 p-2 max-md:border-b md:flex md:w-36 md:flex-col md:border-e">
            {presets.map(([name, range]) => (
              <Button
                key={name}
                variant="ghost"
                size="sm"
                aria-pressed={
                  !!(
                    draft.from &&
                    draft.to &&
                    isSameDay(draft.from, range.from) &&
                    isSameDay(draft.to, range.to)
                  )
                }
                className="justify-start aria-pressed:bg-muted"
                onClick={() => select(range)}
              >
                {name}
              </Button>
            ))}
          </div>
          <Calendar
            mode="range"
            className="mx-auto p-3"
            today={maxDate}
            startMonth={minDate}
            endMonth={maxDate}
            disabled={[{ before: minDate }, { after: maxDate }]}
            numberOfMonths={compact ? 1 : 2}
            month={month}
            onMonthChange={setMonth}
            resetOnSelect
            selected={draft}
            onSelect={(range) => setDraft(range ?? { from: undefined })}
          />
        </div>
        <div className="sticky bottom-0 flex flex-wrap items-center gap-2 border-t bg-popover p-2">
          <Button
            size="sm"
            variant="ghost"
            className="me-auto"
            onClick={() => select(initialRange)}
          >
            Reset
          </Button>
          <Button size="sm" variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={!draft.from || !draft.to}
            onClick={() => {
              if (!draft.from || !draft.to) return;
              onChange({ from: draft.from, to: draft.to });
              setOpen(false);
            }}
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
