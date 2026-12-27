import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { CalendarDays } from "lucide-react";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  callSlots,
  firstCallDay,
  lastCallDay,
  monthOpening,
  validCall,
  type DemoCall,
} from "./invite-model";

function CallPicker({
  initial,
  onSave,
}: {
  initial: DemoCall | null;
  onSave: (call: DemoCall) => void;
}) {
  const [day, setDay] = useState(initial?.day ?? firstCallDay);
  const [time, setTime] = useState(initial?.time ?? "");
  const [month, setMonth] = useState(day);
  return (
    <>
      <CalendarSelect
        mode="single"
        required
        captionLayout="dropdown-months"
        className="mx-auto"
        month={month}
        today={firstCallDay}
        startMonth={firstCallDay}
        endMonth={lastCallDay}
        selected={day}
        onSelect={(next) => {
          setDay(next);
          setTime("");
        }}
        onMonthChange={(next) => {
          const first = monthOpening(next);
          if (first) {
            setMonth(next);
            setDay(first);
            setTime("");
          }
        }}
        showOutsideDays={false}
        disabled={(date) => callSlots(date).length === 0}
        labels={{ labelDayButton: (date) => format(date, "EEEE, MMMM d, yyyy") }}
      />
      <div className="space-y-2">
        <p aria-live="polite" className="text-center text-sm font-medium">
          {format(day, "EEE, MMM d")} · 30 minutes · UTC
        </p>
        <ToggleGroup
          type="single"
          aria-label="Available times"
          variant="outline"
          value={time}
          onValueChange={setTime}
          className="mx-auto"
        >
          {callSlots(day).map((slot) => (
            <ToggleGroupItem key={slot} value={slot}>
              {slot}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cancel
          </Button>
        </DialogClose>
        <Button
          type="button"
          disabled={!validCall({ day, time })}
          onClick={() => {
            if (validCall({ day, time })) onSave({ day, time });
          }}
        >
          Save call
        </Button>
      </DialogFooter>
    </>
  );
}

export function DemoBooking() {
  const [saved, setSaved] = useState<DemoCall | null>(null);
  const [editing, setEditing] = useState(false);
  const selected = saved && !editing;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    // Moving between the summary and picker removes the button that held focus.
    heading.current?.focus();
  }, [selected]);
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) setEditing(false);
      }}
    >
      <DialogTrigger asChild>
        <Button
          size="lg"
          type="button"
          className="bg-neutral-200 text-neutral-900 hover:bg-white focus-visible:ring-white/70"
        >
          <CalendarDays aria-hidden="true" data-icon="inline-start" />
          Book a Call
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle ref={heading} tabIndex={-1} className="outline-none">
            {selected ? "Call saved locally" : "Book a Call"}
          </DialogTitle>
          <DialogDescription>
            Sample availability for March and April 2027. No invitation is sent.
          </DialogDescription>
        </DialogHeader>
        {selected && saved ? (
          <>
            <p role="status" className="rounded-xl border p-4 text-sm">
              {format(saved.day, "EEEE, MMMM d, yyyy")}
              <br />
              {saved.time} UTC · 30 minutes
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Change time
              </Button>
              <DialogClose asChild>
                <Button>Done</Button>
              </DialogClose>
            </DialogFooter>
          </>
        ) : (
          <CallPicker
            initial={saved}
            onSave={(call) => {
              setSaved(call);
              setEditing(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
