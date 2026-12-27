// ReUI c-frame-1, c-collapsible-1, c-switch-1 and c-avatar-5.
// Store preferences above the panels so collapsing never discards edits.
import { useId, useState, type ReactNode } from "react";
import { addDays, format } from "date-fns";
import {
  Activity,
  Calendar,
  CalendarCheck,
  ChevronDown,
  Circle,
  CircleCheck,
  Clock,
  Disc,
  Video,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible";
import { Field, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { BlockMeta } from "@/data/types";
import { AvatarStack } from "./agenda-ui";
import { initials } from "./agenda-model";
import { members, presenters, scheduleToday } from "./booking-model";
import { BookingStage } from "./booking-shared";
import { time12 } from "./booking-clock";

function Panel({
  title,
  people,
  children,
}: {
  title: string;
  people?: string[];
  children: ReactNode;
}) {
  return (
    <Collapsible defaultOpen className="min-w-0">
      <FrameHeader className="p-0">
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            aria-label={title}
            className="group/panel h-auto min-h-9 w-full justify-between gap-2 px-4 text-left font-semibold whitespace-normal max-[350px]:px-3"
          >
            {title}
            {people && <AvatarStack people={people} />}
            <ChevronDown className="text-muted-foreground group-aria-expanded/panel:rotate-180" />
          </Button>
        </CollapsibleTrigger>
      </FrameHeader>
      <CollapsibleContent>
        <FramePanel className="grid min-w-0 grid-cols-1 gap-2.5 p-4 max-[350px]:px-3">
          {children}
        </FramePanel>
      </CollapsibleContent>
    </Collapsible>
  );
}

function EventInfo({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <span className="flex items-center gap-1.5">
        <Icon className="size-4 text-muted-foreground" />
        {title}
      </span>
      <span className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-2 text-right text-muted-foreground">
        {children}
      </span>
    </div>
  );
}

function Preference({
  title,
  icon: Icon,
  value,
  onChange,
}: {
  title: string;
  icon: LucideIcon;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <Field orientation="horizontal" className="min-w-0 justify-between">
      <FieldLabel htmlFor={id} className="cursor-pointer gap-1.5 font-normal">
        <Icon className="size-4 text-muted-foreground" />
        {title}
      </FieldLabel>
      <Switch id={id} size="sm" checked={value} onCheckedChange={onChange} />
    </Field>
  );
}

const meeting = addDays(scheduleToday, 1);
const start = time12("16:00", true, false);
const end = time12("17:30", true, false);
export default function Webinar({ block }: { block: BlockMeta }) {
  const [live, setLive] = useState(false);
  const [record, setRecord] = useState(true);
  const [reply, setReply] = useState("");
  return (
    <BookingStage block={block}>
      <Frame className="min-w-0 gap-0">
        <Panel title={format(meeting, "EEEE") + ", " + start} people={members.slice(0, 5)}>
          <EventInfo icon={Calendar} title="Date">
            {format(meeting, "EEEE, MMM d, yyyy")}
          </EventInfo>
          <EventInfo icon={Clock} title="Time">
            <Badge variant="outline" size="xs" className="text-foreground">
              90 min
            </Badge>
            <span>
              {start} - {end}
            </span>
          </EventInfo>
          <EventInfo icon={Video} title="Platform">
            Zoom Webinar
          </EventInfo>
          <EventInfo icon={CalendarCheck} title="Reminder">
            1 hour before
          </EventInfo>
          <Preference icon={Activity} title="Live stream" value={live} onChange={setLive} />
          <Preference icon={Disc} title="Recording" value={record} onChange={setRecord} />
        </Panel>
        <Panel title="Presenters">
          {presenters.map(({ name, role, confirmed }) => (
            <div className="flex min-w-0 items-center gap-2" key={name}>
              <Avatar aria-hidden="true">
                <AvatarFallback className="font-normal">{initials(name)}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0">
                <span className="font-semibold">{name}</span>
                <span className="text-xs text-muted-foreground">{role}</span>
              </div>
              <span
                role="img"
                aria-label={name + (confirmed ? " confirmed" : " pending")}
                className="ml-auto"
              >
                {confirmed ? (
                  <CircleCheck className="size-4 text-success" />
                ) : (
                  <Circle className="size-4 text-muted-foreground/40" />
                )}
              </span>
            </div>
          ))}
        </Panel>
        <Panel title="Agenda">
          <p className="text-muted-foreground">
            Explore how teams use AI to review ideas and plan their work. Bring your questions for a
            live Q&amp;A.
          </p>
          <Separator className="my-0.5" />
          <div
            role="group"
            aria-label="Joining?"
            className="flex min-w-0 flex-wrap items-center gap-1.5"
          >
            <span className="mr-auto font-semibold">Joining?</span>
            {["Yes", "Skip", "Maybe"].map((choice) => (
              <Button
                key={choice}
                variant={reply === choice ? "default" : "outline"}
                size="xs"
                aria-pressed={reply === choice}
                onClick={() => setReply(choice)}
              >
                {choice}
              </Button>
            ))}
          </div>
          <span role="status" className="sr-only">
            {reply ? "Local RSVP saved as " + reply : ""}
          </span>
        </Panel>
      </Frame>
    </BookingStage>
  );
}
