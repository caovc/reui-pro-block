// CalendarSelect, Item rows, and the ReUI c-scroll-area-1 slot list keep
// tentative values separate from the last locally applied deadline.
import { useState } from "react";
import { format } from "date-fns";
import { Calendar, CalendarPlus, Clock, Sun, X } from "lucide-react";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Item } from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { BlockMeta } from "@/data/types";
import { BookingCalendar } from "./booking-calendar";
import { timeValue } from "./booking-clock";
import {
  availableMinute,
  buildShortcuts,
  deadlineMinutes,
  defaultDeadline,
  matchesDeadline,
  scheduleToday,
} from "./booking-model";
import { BookingStage } from "./booking-shared";

const shortcuts = buildShortcuts(scheduleToday);
const glyphs = [Sun, Clock, Calendar, CalendarPlus, X];
const tones = [
  "text-foreground",
  "text-warning",
  "text-success",
  "text-violet-500",
  "text-destructive",
];
const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function DeadlinePicker({ block }: { block: BlockMeta }) {
  const [saved, setSaved] = useState(defaultDeadline);
  const [draft, setDraft] = useState(defaultDeadline);
  const [month, setMonth] = useState(scheduleToday);
  const [feedback, setFeedback] = useState("");
  function choose(date?: Date) {
    setDraft((current) => ({ ...current, date }));
    if (date) setMonth(date);
    setFeedback("");
  }
  function cancel() {
    setDraft(saved);
    setMonth(saved.date ?? scheduleToday);
    setFeedback("Changes discarded.");
  }
  function apply() {
    setSaved(draft);
    setFeedback(
      draft.date
        ? "Due " + format(draft.date, "MMM d, yyyy") + " at " + timeValue(draft.minutes)
        : "Deadline removed.",
    );
  }
  return (
    <BookingStage block={block} wide>
      <Frame className="min-w-0">
        <FrameHeader className="px-2 py-1">
          <FrameTitle>{timezone}</FrameTitle>
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          <div
            role="group"
            aria-label="Date shortcuts"
            className="grid min-w-0 grid-cols-1 gap-px p-5 max-[350px]:p-3"
          >
            {shortcuts.map(({ name, date, note }, index) => {
              const Glyph = glyphs[index];
              return (
                <Item asChild key={name} size="xs">
                  <Button
                    variant="ghost"
                    aria-label={name}
                    aria-pressed={matchesDeadline(draft, date)}
                    onClick={() => choose(date)}
                    className="h-auto min-h-9 min-w-0 flex-wrap justify-start gap-x-2 gap-y-0.5 px-2.5 py-2 text-left font-medium whitespace-normal aria-pressed:bg-muted"
                  >
                    <Glyph className={tones[index]} />
                    {name}
                    <span className="ml-auto text-xs font-normal text-muted-foreground">
                      {note}
                    </span>
                  </Button>
                </Item>
              );
            })}
          </div>
          <Separator />
          <div className="grid min-w-0 grid-cols-1 sm:grid-cols-[minmax(0,1fr)_9.875rem]">
            <div className="min-w-0 p-5 max-[350px]:p-3">
              <BookingCalendar
                today={scheduleToday}
                month={month}
                onMonthChange={setMonth}
                selected={draft.date}
                onSelect={choose}
              />
            </div>
            <div className="grid min-w-0 grid-cols-1 content-start gap-5 py-5 pr-1.5 pl-5 max-[350px]:pl-3 sm:border-l">
              <h2 className="flex min-h-8 items-center font-semibold" aria-live="polite">
                {draft.date ? format(draft.date, "EEEE, d") : "Select a date"}
              </h2>
              <ScrollArea
                type="always"
                aria-label="Available times"
                className="h-[17.875rem] min-w-0"
              >
                <div className="grid min-w-0 grid-cols-1 gap-1.5 pr-3.5 pb-1">
                  {deadlineMinutes.map((minutes) => (
                    <Button
                      key={minutes}
                      size="sm"
                      className="w-full min-w-0 text-[13px] tabular-nums"
                      aria-pressed={draft.minutes === minutes}
                      disabled={!availableMinute(minutes)}
                      variant={draft.minutes === minutes ? "default" : "outline"}
                      onClick={() => {
                        setFeedback("");
                        setDraft((current) => ({ ...current, minutes }));
                      }}
                    >
                      {timeValue(minutes)}
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
          <Separator />
          <div className="grid min-w-0 grid-cols-2 gap-x-5 gap-y-2 px-5 py-2.5 max-[350px]:px-3">
            {feedback && (
              <p role="status" className="col-span-full text-sm text-muted-foreground">
                {feedback}
              </p>
            )}
            <Button variant="outline" onClick={cancel}>
              Cancel
            </Button>
            <Button onClick={apply}>Apply</Button>
          </div>
        </FramePanel>
      </Frame>
    </BookingStage>
  );
}
