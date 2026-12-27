// MIT (c) Keenthemes. ReUI c-calendar-14 time-slot layout and c-calendar-8
// month/year controls. The fixed example date is independent of the system clock.
// https://reui.io/r/radix-nova/c-calendar-14.json
import { format, isSameDay } from "date-fns";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { slots } from "./editor-profile-model";

const buttonClass = "w-full min-w-0 justify-between font-normal";

export function BirthdayPicker({
  id,
  date,
  onPick,
}: {
  id: string;
  date: Date;
  onPick: (date: Date) => void;
}) {
  const [open, setOpen] = useState(false);
  const [today] = useState(() => new Date());
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" className={buttonClass}>
          {format(date, "MMM d, yyyy")}
          <CalendarDays className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        aria-label="Birth date calendar"
        className="reui-reference w-auto p-0"
        align="start"
      >
        <CalendarSelect
          mode="single"
          required
          autoFocus
          hideNavigation
          startMonth={new Date(1900, 0, 1)}
          endMonth={today}
          disabled={{ after: today }}
          defaultMonth={date}
          selected={date}
          onSelect={(next) => {
            onPick(next);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export function AvailabilityPicker({
  id,
  date,
  time,
  onPick,
}: {
  id: string;
  date: Date;
  time: string;
  onPick: (date: Date, time: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState(date);
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        if (value) setDay(date);
        setOpen(value);
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" id={id} variant="outline" className={buttonClass}>
          <span className="truncate">
            {format(date, "MMMM do, yyyy")} - {time}
          </span>
          <CalendarDays className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Availability calendar"
        className="reui-reference max-h-[min(34rem,calc(100dvh-2rem),var(--available-height,100dvh))] w-auto max-w-[calc(100vw-1rem)] overflow-y-auto p-0"
      >
        <div className="flex max-sm:flex-col">
          <Calendar
            mode="single"
            required
            defaultMonth={date}
            selected={day}
            onSelect={setDay}
            autoFocus
          />
          <div className="relative w-full max-sm:h-48 sm:w-40">
            <div className="absolute inset-0 py-4 max-sm:border-t">
              <ScrollArea className="h-full sm:border-s">
                <div className="space-y-3">
                  <div className="flex h-5 shrink-0 items-center px-5">
                    <p className="text-sm font-medium" aria-live="polite">
                      {format(day, "EEEE, d")}
                    </p>
                  </div>
                  <div className="grid gap-1.5 px-5 max-sm:grid-cols-2">
                    {slots.map(({ time: slot, available }) => {
                      const selected = isSameDay(day, date) && time === slot;
                      return (
                        <Button
                          type="button"
                          key={slot}
                          size="sm"
                          className="w-full"
                          variant={selected ? "default" : "outline"}
                          aria-pressed={selected}
                          disabled={!available}
                          onClick={() => {
                            onPick(day, slot);
                            setOpen(false);
                          }}
                        >
                          {slot}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
