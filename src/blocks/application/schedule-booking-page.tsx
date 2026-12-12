import { useRef, useState, type ComponentProps } from "react";
import { addDays, format, parse } from "date-fns";
import { CalendarDays, CircleCheck, Clock, Globe, PanelsTopLeft, Video } from "lucide-react";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { Frame, FrameFooter, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CalendarDayButton } from "@/components/ui/calendar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { demoAvatar } from "@/lib/demo-artwork";
import { cn } from "@/lib/utils";
import "../reference.css";

const firstDay = new Date(2026, 9, 22);
const lastDay = addDays(firstDay, 364);
const sessions = [
  {
    weekdays: [1, 4],
    host: "Alex Morgan",
    initials: "AM",
    role: "Product designer",
    title: "Design consultation",
    platform: "Google Meet",
    minutes: 30,
    times: ["09:00", "09:30", "11:00", "13:00", "15:30"],
  },
  {
    weekdays: [2, 5],
    host: "Mina Patel",
    initials: "MP",
    role: "Product strategist",
    title: "Roadmap review",
    platform: "Zoom",
    minutes: 45,
    times: ["10:00", "10:30", "13:30", "14:30", "16:00"],
  },
];
const slotTimes = [...new Set(sessions.flatMap((session) => session.times))].sort();
const zoneFormatter = new Intl.DateTimeFormat("en-US", { timeZoneName: "short" });

function sessionFor(date: Date) {
  if (date < firstDay || date > lastDay) return undefined;
  return sessions.find((session) => session.weekdays.includes(date.getDay()));
}

function AvailabilityDay({
  children,
  className,
  modifiers,
  ...props
}: ComponentProps<typeof CalendarDayButton>) {
  const availability = modifiers.available ? "appointments available" : "no appointments";
  return (
    <CalendarDayButton
      {...props}
      modifiers={modifiers}
      className={cn(className, "min-h-10.5 min-w-0 rounded-md bg-muted/30")}
      aria-label={`${props["aria-label"]}, ${availability}`}
    >
      {children}
      {modifiers.available && (
        <i aria-hidden="true" className="absolute top-1 size-1 rounded-full bg-current" />
      )}
    </CalendarDayButton>
  );
}

export default function BookingPage() {
  const [date, setDate] = useState(firstDay);
  const [month, setMonth] = useState(firstDay);
  const [time, setTime] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  const session = sessionFor(date);
  const fullDate = format(date, "EEEE, MMMM d, yyyy");
  const zone = zoneFormatter.resolvedOptions().timeZone.replaceAll("_", " ");
  // The local offset can change between midnight and the first appointment.
  const slotTime = time || session?.times[0];
  const appointment = slotTime ? parse(slotTime, "HH:mm", date) : date;
  const abbreviation = zoneFormatter
    .formatToParts(appointment)
    .find((part) => part.type === "timeZoneName")?.value;
  const zoneLabel = abbreviation ? `${zone} (${abbreviation})` : zone;
  const canConfirm = session?.times.includes(time);

  function resetBooking() {
    setDate(firstDay);
    setMonth(firstDay);
    setTime("");
    setConfirmed(false);
    requestAnimationFrame(() => {
      calendar.current
        ?.querySelector<HTMLButtonElement>('button[data-selected-single="true"]')
        ?.focus();
    });
  }

  return (
    <div className="reui-reference px-3 py-10 min-[380px]:px-10 md:px-6 md:py-20">
      <Frame role="region" aria-label="Booking page" className="mx-auto w-full max-w-3xl">
        <FramePanel
          fit
          className="grid min-w-0 p-0 md:min-h-99 md:grid-cols-[minmax(0,1.65fr)_minmax(0,2.35fr)_minmax(0,1fr)]"
        >
          <section
            aria-label="Appointment details"
            className="min-w-0 border-b p-5 md:border-r md:border-b-0"
          >
            {session ? (
              <>
                <div className="flex flex-col items-center gap-2 text-center">
                  <Avatar className="size-14">
                    <AvatarImage src={demoAvatar(session.host)} alt="" />
                    <AvatarFallback>{session.initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{session.host}</p>
                    <p className="text-xs text-muted-foreground">{session.role}</p>
                  </div>
                </div>
                <ul className="mt-5 grid gap-3 text-sm [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
                  <li>
                    <PanelsTopLeft aria-hidden="true" />
                    <h2 className="font-medium">{session.title}</h2>
                  </li>
                  <li>
                    <Video aria-hidden="true" />
                    {session.platform}
                  </li>
                  <li>
                    <Clock aria-hidden="true" />
                    {session.minutes} minutes
                  </li>
                  <li>
                    <Globe aria-hidden="true" />
                    <span className="min-w-0 wrap-anywhere">{zoneLabel}</span>
                  </li>
                </ul>
              </>
            ) : (
              <div className="flex min-h-36 flex-col items-center justify-center gap-2 text-center md:min-h-44">
                <IconTile variant="solid" radius="full" className="bg-muted text-muted-foreground">
                  <CalendarDays aria-hidden="true" />
                </IconTile>
                <h2 className="text-sm font-medium">Select a date</h2>
                <p className="text-xs text-muted-foreground">
                  Choose a marked day to see its host and times.
                </p>
              </div>
            )}
          </section>
          <div ref={calendar} className="min-w-0 px-2 py-5 sm:px-5">
            <CalendarSelect
              className="w-full p-0"
              mode="single"
              required
              today={firstDay}
              month={month}
              onMonthChange={setMonth}
              startMonth={firstDay}
              endMonth={lastDay}
              selected={date}
              onSelect={(next) => {
                setDate(next);
                setMonth(next);
                setTime("");
                setConfirmed(false);
              }}
              disabled={[{ before: firstDay }, { after: lastDay }]}
              modifiers={{ available: (day) => Boolean(sessionFor(day)) }}
              components={{ DayButton: AvailabilityDay }}
              monthTriggerClassName="h-7 min-w-0 px-2"
              yearTriggerClassName="h-7 min-w-0 px-2"
              dropdownNavClassName="justify-center gap-1"
              formatters={{
                formatMonthDropdown: (day) => format(day, "MMMM"),
                formatWeekdayName: (day) => format(day, "EEE"),
              }}
              classNames={{
                month_caption: "mx-8 flex min-h-7 items-center justify-center",
                nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between [&_button]:pointer-events-auto",
                week: "mt-1 grid grid-cols-7 gap-1",
                day: "group/day relative min-w-0 p-0 text-center",
              }}
            />
          </div>
          <section
            aria-label="Appointment times"
            className="min-h-88 min-w-0 border-t p-5 md:min-h-0 md:border-t-0 md:border-l"
          >
            <h3 className="mb-1.5 flex min-h-8 items-center text-sm font-semibold">
              {format(date, "EEEE, d")}
            </h3>
            {session ? (
              <ScrollArea className="h-72" type="auto">
                <div className="grid gap-1.5 pr-1">
                  {slotTimes.map((slot) => (
                    <Button
                      key={slot}
                      className="h-8 w-full"
                      variant={slot === time ? "default" : "outline"}
                      size="sm"
                      aria-pressed={slot === time}
                      disabled={!session.times.includes(slot)}
                      onClick={() => {
                        setTime(slot);
                        setConfirmed(false);
                      }}
                    >
                      {slot}
                    </Button>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="flex flex-col items-center gap-2 py-3 text-center text-muted-foreground">
                <IconTile variant="solid" radius="full" className="bg-muted text-muted-foreground">
                  <Clock aria-hidden="true" />
                </IconTile>
                <p className="text-xs">No slots available</p>
              </div>
            )}
          </section>
        </FramePanel>
        <FrameFooter className="items-center justify-center gap-2 px-2 py-1.5 sm:flex-row sm:justify-between">
          <p
            role="status"
            className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground"
          >
            <CircleCheck aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="wrap-anywhere">
              {confirmed && session
                ? `Booked with ${session.host} for ${fullDate} at ${time} ${zoneLabel}.`
                : time
                  ? `Ready to confirm. ${fullDate} at ${time} ${zoneLabel}`
                  : "Select a date and time to continue"}
            </span>
          </p>
          <div className="flex shrink-0 flex-wrap justify-center gap-2">
            {time && (
              <Button size="sm" variant="ghost" onClick={resetBooking}>
                Reset
              </Button>
            )}
            <Button
              size="sm"
              disabled={!canConfirm || confirmed}
              onClick={() => setConfirmed(true)}
            >
              {confirmed ? "Booked" : "Confirm booking"}
            </Button>
          </div>
        </FrameFooter>
      </Frame>
    </div>
  );
}
