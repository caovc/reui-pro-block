import { useState, useRef, type ReactNode } from "react";
import { Ban, CheckCheck, CreditCard, Ellipsis, FileText, Plus, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupButton,
} from "@/components/ui/input-group";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { MetricMenu } from "../application/metrics-gauge-menu";
import { Initials, PeopleMenu } from "./members-controls";
import { trips, travelTotals, type OrderRow } from "./overview-travel-model";
import type { TravelFlow } from "./overview-travel-state";

export function TravelHeading({
  title,
  detail,
  children,
}: {
  title: string;
  detail?: string;
  children?: ReactNode;
}) {
  return (
    <FrameHeader className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-3 px-4 py-2">
      <div className="min-w-0">
        <FrameTitle>{title}</FrameTitle>
        {detail && <FrameDescription>{detail}</FrameDescription>}
      </div>
      {children}
    </FrameHeader>
  );
}
export function TravelBadge({ order }: { order: OrderRow }) {
  return (
    <Badge
      variant={
        order.cancelled
          ? "destructive-light"
          : order.status === "Pending"
            ? "warning-light"
            : order.status === "Fulfilled"
              ? "success-light"
              : "secondary"
      }
    >
      {order.status}
    </Badge>
  );
}
export function Issued({
  issued,
  items,
  atRisk = false,
}: {
  issued: number;
  items: number;
  atRisk?: boolean;
}) {
  const value = items ? Math.round((100 * issued) / items) : 0;
  return (
    <div className="flex min-w-20 items-center gap-2 tabular-nums">
      <Progress
        className={cn(
          "h-1.5 min-w-10 flex-1",
          value === 100
            ? "[&_[data-slot=progress-indicator]]:bg-emerald-500"
            : atRisk && "[&_[data-slot=progress-indicator]]:bg-destructive",
        )}
        value={value}
        aria-label={issued + " of " + items + " items fulfilled"}
      />
      <span className="text-xs text-muted-foreground">
        {issued}/{items}
      </span>
    </div>
  );
}

export function TripLabel({ trip }: { trip: number }) {
  const event = trips[trip];
  return (
    <span className="grid min-w-0 gap-0.5 text-start text-sm font-normal">
      <span className="truncate font-medium">
        {event.name}
        <span className="sr-only">, {event.country}</span>
      </span>
      <span className="truncate text-xs text-muted-foreground">
        {event.date} ·{" "}
        <span className={event.days <= 7 ? "text-destructive" : ""}>In {event.days} days</span>
      </span>
    </span>
  );
}

export function TravelActions({
  flow,
  order,
  detail = false,
}: {
  flow: TravelFlow;
  order: OrderRow;
  detail?: boolean;
}) {
  const actions = [
    {
      label: "Record Deposit",
      icon: CreditCard,
      disabled: order.status !== "Pending",
      run: () => flow.change(order.id, "deposit"),
    },
    {
      label: "Mark Fulfilled",
      icon: CheckCheck,
      disabled: order.status !== "Confirmed",
      run: () => flow.change(order.id, "fulfill"),
    },
    {
      label: "Cancel Order",
      icon: Ban,
      destructive: true,
      opensPanel: true,
      disabled: order.status === "Fulfilled" || order.cancelled,
      run: (from: HTMLButtonElement | null) => flow.cancel(order.id, detail ? undefined : from),
    },
  ];
  if (detail)
    return (
      <MetricMenu
        label="More order actions"
        triggerIcon={Ellipsis}
        heading={order.id}
        items={actions.map((action) => ({
          ...action,
          name: action.label,
          separator: action.destructive,
          dialog: action.opensPanel,
        }))}
      />
    );
  return (
    <PeopleMenu
      label={"Actions for " + order.id}
      actions={[
        {
          label: "View Order",
          icon: FileText,
          opensPanel: true,
          run: (from) => flow.open(order.id, from),
        },
        ...actions,
      ]}
    />
  );
}

export function Upcoming({ flow }: { flow: TravelFlow }) {
  return (
    <Frame spacing="sm" className="min-w-0">
      <TravelHeading title="Upcoming Events" detail="Readiness for the next 60 days" />
      <FramePanel className="p-0">
        <ul className="divide-y">
          {trips.map((event, trip) => {
            const { orders, readiness } = travelTotals(
              flow.rows.filter((row) => row.trip === trip),
            );
            return (
              <li key={event.name}>
                <Button
                  variant="ghost"
                  className="h-auto w-full justify-between rounded-none px-3 py-2 text-start focus-visible:ring-inset"
                  onClick={(e) => flow.show({ kind: "event", trip }, e.currentTarget)}
                >
                  <TripLabel trip={trip} />
                  <span className="grid w-20 shrink-0 justify-items-end gap-1.5 text-xs">
                    <span>{readiness}% ready</span>
                    <Progress
                      value={readiness}
                      aria-label={readiness + "% of items fulfilled across " + orders + " orders"}
                      className={cn(
                        "h-1.5",
                        event.days <= 7 &&
                          readiness < 100 &&
                          "[&_[data-slot=progress-indicator]]:bg-destructive",
                      )}
                    />
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </FramePanel>
    </Frame>
  );
}

export function TravelTasks({ flow, trip }: { flow: TravelFlow; trip?: number }) {
  const [adding, display] = useState(false);
  const [title, edit] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const tasks = flow.tasks
    .filter((task) => trip === undefined || task.trip === trip)
    .sort((a, b) => Number(a.done) - Number(b.done));
  const done = tasks.filter((task) => task.done).length;
  function close() {
    display(false);
    edit("");
    requestAnimationFrame(() => button.current?.focus());
  }
  return (
    <Frame spacing="sm" className="min-w-0">
      <TravelHeading title="Tasks" detail={tasks.length - done + " open, " + done + " done"}>
        {trip === undefined && (
          <Button
            ref={button}
            aria-expanded={adding}
            variant="outline"
            size="sm"
            onClick={() => (adding ? close() : display(true))}
          >
            {adding ? (
              <>
                <X />
                Close
              </>
            ) : (
              <>
                <Plus />
                Add
              </>
            )}
          </Button>
        )}
      </TravelHeading>
      <FramePanel className="p-0">
        {adding && (
          <form
            className="border-b p-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!title.trim()) return;
              flow.addTask(title);
              close();
            }}
          >
            <InputGroup>
              <InputGroupInput
                aria-label="New task"
                autoFocus
                value={title}
                placeholder="New task for today"
                maxLength={120}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.preventDefault();
                    close();
                  }
                }}
                onChange={(event) => edit(event.target.value)}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton type="submit" variant="default" disabled={!title.trim()}>
                  Add
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
          </form>
        )}
        <ul className="divide-y">
          {tasks.map((task) => (
            <li key={task.id} className="flex min-w-0 items-center gap-2 px-3 py-2 sm:gap-3">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 sm:gap-3">
                <Checkbox
                  aria-label={task.label}
                  checked={task.done}
                  onCheckedChange={() => flow.toggleTask(task.id)}
                />
                <span
                  title={task.label}
                  className={cn(
                    "min-w-0 truncate text-sm",
                    task.done && "text-muted-foreground line-through",
                  )}
                >
                  {task.label}
                </span>
              </label>
              <span
                className={cn(
                  "text-xs text-muted-foreground",
                  !task.done && task.due === "Overdue" && "text-destructive",
                )}
              >
                {task.done ? "Done" : task.due}
              </span>
              <Initials name={task.owner} size="sm" />
            </li>
          ))}
        </ul>
        {!tasks.length && (
          <p className="p-3 text-sm text-muted-foreground">No tasks for this event.</p>
        )}
      </FramePanel>
    </Frame>
  );
}
