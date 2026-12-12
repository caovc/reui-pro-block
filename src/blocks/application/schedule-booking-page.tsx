import { useRef, useState, type ComponentProps } from "react";
import { addDays, format } from "date-fns";
import { CalendarDays, Clock, Globe, Video } from "lucide-react";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { Frame, FrameFooter, FramePanel } from "@/components/reui/frame";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CalendarDayButton } from "@/components/ui/calendar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { demoAvatar } from "@/lib/demo-artwork";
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

function sessionFor(date: Date) {
  if (date < firstDay || date > lastDay) return undefined;
  return sessions.find((session) => session.weekdays.includes(date.getDay()));
}

function AvailabilityDay({
  children,
  modifiers,
  ...props
}: ComponentProps<typeof CalendarDayButton>) {
  const availability = modifiers.available ? "appointments available" : "no appointments";
  return (
    <CalendarDayButton
      {...props}
      modifiers={modifiers}
      aria-label={`${props["aria-label"]}, ${availability}`}
    >
      {children}
      {modifiers.available && (
        <i aria-hidden="true" className="absolute bottom-1 size-1 rounded-full bg-current" />
      )}
    </CalendarDayButton>
  );
}

export default function BookingPage() {
  const [date, setDate] = useState(firstDay);
  const [time, setTime] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const timeButton = useRef<HTMLButtonElement>(null);
  const session = sessionFor(date);
  const fullDate = format(date, "EEEE, MMMM d, yyyy");
  const canConfirm = session?.times.includes(time);

  return (
    <div className="reui-reference px-3 py-10 sm:px-6 md:py-20">
      <Frame role="region" aria-label="Booking page" className="mx-auto w-full max-w-4xl">
        <FramePanel
          fit
          className="grid min-w-0 md:grid-cols-[minmax(12rem,0.85fr)_minmax(17rem,1fr)_minmax(10rem,0.7fr)]"
        >
          <section
            aria-label="Appointment details"
            className="min-w-0 border-b p-4 md:border-r md:border-b-0 md:p-5"
          >
            {session ? (
              <>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={demoAvatar(session.host)} alt="" />
                    <AvatarFallback>{session.initials}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{session.host}</p>
                    <p className="text-xs text-muted-foreground">{session.role}</p>
                  </div>
                </div>
                <h2 className="my-4 text-lg font-semibold">{session.title}</h2>
                <ul className="grid gap-2 text-sm text-muted-foreground [&_li]:flex [&_li]:items-center [&_li]:gap-2 [&_svg]:size-4 [&_svg]:shrink-0">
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
                    Pacific Time (US &amp; Canada)
                  </li>
                </ul>
              </>
            ) : (
              <div className="flex items-start gap-3">
                <CalendarDays
                  aria-hidden="true"
                  className="mt-0.5 size-5 shrink-0 text-muted-foreground"
                />
                <p className="text-sm">
                  Select a marked day to see its host and appointment times.
                </p>
              </div>
            )}
          </section>
          <div className="min-w-0 p-2 sm:p-3">
            <CalendarSelect
              className="w-full"
              mode="single"
              required
              today={firstDay}
              defaultMonth={firstDay}
              startMonth={firstDay}
              endMonth={lastDay}
              selected={date}
              onSelect={(next) => {
                setDate(next);
                setTime("");
                setConfirmed(false);
              }}
              disabled={[{ before: firstDay }, { after: lastDay }]}
              modifiers={{ available: (day) => Boolean(sessionFor(day)) }}
              components={{ DayButton: AvailabilityDay }}
              monthTriggerClassName="min-w-0"
              dropdownNavClassName="justify-center"
              classNames={{
                month_caption: "mx-8 flex min-h-8 items-center justify-center",
                nav: "pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between [&_button]:pointer-events-auto",
              }}
            />
          </div>
          <section
            aria-label="Appointment times"
            className="min-w-0 border-t p-4 md:border-t-0 md:border-l"
          >
            <h3 className="mb-3 text-sm font-semibold">{format(date, "EEEE, MMM d")}</h3>
            {session ? (
              <ScrollArea className="h-40 md:h-60" type="auto">
                <div className="grid grid-cols-2 gap-2 pr-3 md:grid-cols-1">
                  {slotTimes.map((slot) => (
                    <Button
                      key={slot}
                      ref={slot === time ? timeButton : undefined}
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
              <p className="text-sm text-muted-foreground">No slots available</p>
            )}
          </section>
        </FramePanel>
        <FrameFooter className="flex-row flex-wrap items-center justify-between gap-3 py-3">
          <p role="status" className="text-sm">
            {confirmed && session
              ? `Booked with ${session.host} for ${fullDate} at ${time} Pacific Time.`
              : time
                ? `${fullDate} at ${time} Pacific Time`
                : "Select a date and time to continue"}
          </p>
          <div className="flex flex-wrap gap-2">
            {time && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  timeButton.current?.focus();
                  setTime("");
                  setConfirmed(false);
                }}
              >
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
