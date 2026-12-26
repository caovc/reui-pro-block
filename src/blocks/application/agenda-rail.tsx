import { useMemo } from "react";
import { Wrench } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { expandRecurrence } from "@/components/reui/event-calendar/event-calendar-recurrence";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { clock, dateKey, dayLabel, dayMs, initials, timeZone } from "./agenda-model";
import { anchor, deskCounts, type Meeting } from "./agenda-personal-model";
import { Streams, type StreamProps } from "./agenda-streams";

function occurrences(items: Meeting[], start: Date, end: Date) {
  return items
    .flatMap((item) => expandRecurrence(item, { start, end }, { timeZone }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function AgendaRail({
  date,
  changeDate,
  meetings,
  onEdit,
  ...props
}: StreamProps & {
  date: Date;
  changeDate: (date: Date) => void;
  meetings: Meeting[];
  onEdit: (id: string, source: HTMLElement) => void;
}) {
  const { hotel } = props;
  const marked = useMemo(() => {
    const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
    const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
    const days = new Set<string>();
    for (const row of occurrences(meetings, start, end)) {
      for (
        let t = Math.max(start.getTime(), Date.parse(dateKey(row.start)));
        t < Math.min(end.getTime(), row.end.getTime());
        t += dayMs
      )
        days.add(dateKey(new Date(t)));
    }
    return [...days].map((day) => new Date(day));
  }, [meetings, date]);
  const rows = useMemo(() => {
    if (!hotel)
      return occurrences(meetings, anchor, new Date(anchor.getTime() + 366 * dayMs)).slice(0, 4);
    const day = new Date(dateKey(date));
    return occurrences(meetings, day, new Date(day.getTime() + dayMs)).filter((row) => !row.allDay);
  }, [meetings, date, hotel]);
  const { arrivals, departures, jobs } = deskCounts(rows);
  return (
    <aside
      aria-label={hotel ? "Front desk" : "Calendar sidebar"}
      className={
        "hidden h-full shrink-0 flex-col overflow-auto border-r lg:flex " +
        (hotel ? "w-72" : "w-80")
      }
    >
      {hotel && (
        <div className="flex h-12 shrink-0 items-center justify-between border-b px-3">
          <h2 className="font-semibold">Streams</h2>
          <Streams {...props} />
        </div>
      )}
      <CalendarSelect
        mode="single"
        required
        timeZone={timeZone}
        weekStartsOn={1}
        captionLayout="label"
        month={date}
        selected={date}
        onSelect={changeDate}
        onMonthChange={changeDate}
        modifiers={{ events: marked }}
        modifiersClassNames={{ events: "agenda-marked" }}
        className={
          "w-full px-4 [&_.agenda-marked_button]:after:absolute [&_.agenda-marked_button]:after:bottom-[12%] [&_.agenda-marked_button]:after:size-1 [&_.agenda-marked_button]:after:rounded-full [&_.agenda-marked_button]:after:bg-current [&_.agenda-marked_button]:after:opacity-60 " +
          (hotel ? "border-b [--cell-size:2.25rem]" : "[--cell-size:2.5rem]")
        }
        classNames={{
          month_caption: "flex h-8 w-full items-center justify-center text-sm font-medium",
        }}
      />
      <div className={hotel ? "p-3" : "p-4"}>
        {hotel ? (
          <div className="mb-2 rounded-xl border bg-muted px-2.5 py-2">
            <h2 className="text-sm font-medium">{dayLabel(date)}</h2>
            <p className="text-xs text-muted-foreground">
              {arrivals} in · {departures} out · {jobs} jobs
            </p>
          </div>
        ) : (
          <h2 className="mb-2 px-2 text-xs font-medium text-muted-foreground">Up Next</h2>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-1">
          {rows.map(({ event, key, start, allDay }) => {
            const name = event.data?.people[0];
            return (
              <Button
                key={key}
                type="button"
                variant="ghost"
                className={
                  "h-auto w-full min-w-0 justify-start gap-2 py-1.5 text-left " +
                  (hotel ? "px-0" : "px-2")
                }
                onClick={(click) => onEdit(event.id, click.currentTarget)}
              >
                {hotel ? (
                  <Avatar className="size-6 border">
                    <AvatarFallback className="text-[10px] font-normal">
                      {name ? initials(name) : <Wrench className="size-3" />}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <span
                    className="mb-auto mt-1.5 size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: event.color }}
                  />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{event.title}</span>
                  <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
                    {hotel ? (
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: event.color }}
                      />
                    ) : (
                      <>{dayLabel(start)} · </>
                    )}
                    <span className="truncate">
                      {allDay ? "All day" : clock(start)}
                      {hotel && event.data?.place ? " · " + event.data.place : ""}
                    </span>
                  </span>
                </span>
                {event.data?.stay?.status === "Due Out" && (
                  <Badge size="sm" variant="secondary">
                    Due Out
                  </Badge>
                )}
              </Button>
            );
          })}
          {!rows.length && (
            <p className="px-2 py-3 text-xs text-muted-foreground">
              {hotel ? "No scheduled jobs on this day." : "No upcoming events."}
            </p>
          )}
        </div>
        {!hotel && (
          <div className="mt-6">
            <Streams {...props} rail />
          </div>
        )}
      </div>
    </aside>
  );
}
