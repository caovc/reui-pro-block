// The free ReUI calendar, checkbox menu, Item and c-chart compact bar adapter
// share the same sample team as the existing agenda attendees popover.
import { useState } from "react";
import { format, isSameDay } from "date-fns";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
} from "@/components/ui/dropdown-menu";
import { Item, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import type { BlockMeta } from "@/data/types";
import { MiniTrend } from "../data/sparkline-primitives";
import { Attendees } from "./schedule-agendas";
import { BookingStage } from "./booking-shared";
import { BookingCalendar } from "./booking-calendar";
import {
  attendanceToday,
  attendanceMembers,
  membersByStatus,
  statuses,
  type Presence,
} from "./booking-model";

const headcount = attendanceMembers([...statuses]).length;
const reports = [
  {
    status: "Present",
    name: "Attendance",
    variant: "success-light",
    tone: "30%",
    values: [6, 7, 5, 8, 7, 4, 3, 6, 8, 5, 7, 6, 4, 6, 7, 8, 6, 5, 7, 8],
  },
  {
    status: "Absent",
    name: "Absences",
    variant: "focus-light",
    tone: "65%",
    values: [1, 2, 1, 3, 1, 2, 1, 2, 1, 1, 3, 2, 1, 2, 1, 1, 2, 1, 2, 1],
  },
  {
    status: "Delayed",
    name: "Delayed",
    variant: "warning-light",
    tone: "85%",
    values: [1, 2, 1, 2, 1, 3, 1, 2, 1, 2, 2, 1, 3, 1, 1, 2, 1, 2, 1, 1],
  },
] as const;

export default function Attendance({ block }: { block: BlockMeta }) {
  const [month, setMonth] = useState(attendanceToday);
  const [day, setDay] = useState(attendanceToday);
  const [active, setActive] = useState<Presence[]>([...statuses]);
  const people = attendanceMembers(active);
  return (
    <BookingStage block={block}>
      <Frame className="min-w-0">
        <FramePanel className="min-w-0 p-0">
          <div className="p-5 max-[350px]:p-3">
            <BookingCalendar
              today={attendanceToday}
              month={month}
              onMonthChange={setMonth}
              selected={day}
              onSelect={setDay}
              filter={
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full gap-1.5 text-[13px] font-medium"
                    >
                      Filter{" "}
                      <Badge size="xs" variant="outline">
                        {active.length}
                      </Badge>
                      <ChevronDown className="ml-auto size-3.5 text-muted-foreground" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="reui-reference">
                    {statuses.map((status) => (
                      <DropdownMenuCheckboxItem
                        key={status}
                        checked={active.includes(status)}
                        onCheckedChange={(checked) =>
                          setActive((current) =>
                            checked
                              ? [...current, status]
                              : current.filter((item) => item !== status),
                          )
                        }
                      >
                        {status}
                      </DropdownMenuCheckboxItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              }
            />
          </div>
          <Separator />
          <div className="grid min-w-0 gap-1 px-5 pt-2.5 pb-3.5 text-xs max-[350px]:px-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-semibold">
                Birch Studio · {isSameDay(day, attendanceToday) ? "Today" : format(day, "MMM d")}
              </h2>
              <Button
                variant="outline"
                size="xs"
                onClick={() => setActive([...statuses])}
                className="text-muted-foreground"
              >
                All
              </Button>
            </div>
            <div aria-live="polite" className="min-h-6">
              <span className="sr-only">
                {people.length} of {headcount} people shown. {active.join(", ")}
              </span>
              {people.length ? (
                <Attendees team people={people} alignment="start" />
              ) : (
                <p className="leading-6 text-muted-foreground">No statuses selected.</p>
              )}
            </div>
          </div>
          <Separator />
          <div
            className="grid min-w-0 gap-2.5 p-4 max-[350px]:p-3"
            aria-label="Team totals"
            role="group"
          >
            {reports.map((report) => (
              <Item
                key={report.status}
                size="sm"
                variant="outline"
                className="min-w-0 flex-nowrap gap-1.5"
              >
                <ItemTitle className="text-xs font-semibold">{report.name}</ItemTitle>
                <Badge size="xs" variant={report.variant}>
                  {membersByStatus[report.status].length}/{headcount}
                </Badge>
                <div className="ml-auto w-[min(6.25rem,42%)] min-w-0">
                  <MiniTrend
                    bars
                    height={20}
                    label={report.name + " trend"}
                    values={[...report.values]}
                    domain={[0, "dataMax"]}
                    color={"color-mix(in oklab,var(--foreground) " + report.tone + ",transparent)"}
                  />
                </div>
              </Item>
            ))}
          </div>
        </FramePanel>
      </Frame>
    </BookingStage>
  );
}
