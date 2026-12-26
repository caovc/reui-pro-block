// The free EventCalendar exposes full-chip hover and keyboard focus through
// renderEventTooltip. Keep its event button as the only interactive element.
import type { ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  Flag,
  LayoutGrid,
  ListChecks,
  MessageSquare,
  Package,
  Video,
} from "lucide-react";
import type { EventCalendarRenderEventProps } from "@/components/reui/event-calendar/event-calendar";
import { Badge } from "@/components/reui/badge";
import { Progress } from "@/components/ui/template-progress";
import { clock, timeZone } from "./agenda-model";
import { categories, owners, priorities, reviewSummary, type DealData } from "./agenda-deals-model";
import { AvatarStack } from "./agenda-ui";

const shortDate = new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric" });
const longDate = new Intl.DateTimeFormat("en-US", {
  timeZone,
  month: "short",
  day: "numeric",
  year: "numeric",
});

function Category({ id }: { id: string }) {
  return (
    <Badge
      className={
        "max-w-full overflow-hidden rounded-md border-0 px-1.5 text-white " +
        categories.find((item) => item.id === id)?.tag
      }
    >
      {id}
    </Badge>
  );
}

export function DealChip({ occurrence, view }: EventCalendarRenderEventProps<DealData>) {
  const { event, allDay, start, end } = occurrence;
  const { data, title } = event;
  const duration = Math.round((end.getTime() - start.getTime()) / 60000);
  const agenda = view === "agenda";
  if (!data || view === "month" || (!agenda && !allDay && duration < 45)) {
    return (
      <>
        <span className="size-1.5 shrink-0 rounded-full bg-(--ec-event-color)" />
        <span className="truncate text-xs font-medium">{title}</span>
      </>
    );
  }
  const { total, complete } = reviewSummary(data.review);
  const hasProgress = total > 0 && data.workstream !== "None";
  const Icon =
    data.workstream === "Deliverables"
      ? Package
      : data.workstream === "Tasks"
        ? ListChecks
        : LayoutGrid;
  const showSummary = allDay || agenda || duration >= 75;
  return (
    <span className="flex w-full min-w-0 flex-col gap-1 text-xs leading-4">
      <span className="flex w-full min-w-0 items-center justify-between gap-1">
        <span className="flex min-w-0 items-center gap-1 text-muted-foreground @max-[7rem]:hidden">
          {allDay && !data.reference && <CalendarDays className="size-3 shrink-0" />}
          <span className="truncate">
            {data.reference
              ? "# " + data.reference
              : allDay
                ? shortDate.format(start)
                : clock(start) + ", " + duration + " min"}
          </span>
        </span>
        <Category id={data.category} />
      </span>
      <span
        className={(allDay ? "line-clamp-2 [overflow-wrap:anywhere]" : "truncate") + " font-medium"}
      >
        {title}
      </span>
      {showSummary &&
        (hasProgress ? (
          <>
            <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{data.workstream}</span>
              <span className="ml-auto shrink-0 tabular-nums">
                {complete}/{total}
              </span>
            </span>
            {allDay && (
              <Progress
                aria-label={data.workstream + " completed"}
                max={total}
                value={complete}
                className="w-full gap-0 **:data-[slot=progress-track]:bg-background/70 **:data-[slot=progress-indicator]:bg-foreground"
              />
            )}
          </>
        ) : (
          <span className="flex min-w-0 items-center gap-1.5">
            <Building2 className="size-3 shrink-0 text-muted-foreground" />
            <span className="truncate">{data.counterparty}</span>
            <span className="ml-auto @max-[8rem]:hidden">
              <AvatarStack people={data.review?.attendees ?? []} />
            </span>
          </span>
        ))}
      {!hasProgress &&
        (allDay || agenda || duration >= 105) &&
        (data.category === "Call" && data.room ? (
          <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <Video className="size-3.5 shrink-0" />
            <span className="truncate">{data.room}</span>
          </span>
        ) : (
          data.stage && <span className="truncate text-muted-foreground">{data.stage}</span>
        ))}
    </span>
  );
}

function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="flex min-w-0 flex-wrap items-center justify-end gap-1 text-right [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  );
}

export function DealPreview({ data, title }: { data: DealData; title: string }) {
  const { review } = data;
  const owner = owners.find((item) => item.id === data.ownerId)?.title;
  const priority = priorities.find((item) => item.id === data.priority)?.title;
  const { complete, failed, pending, status } = reviewSummary(review);
  return (
    <div
      data-slot="deal-details"
      className="flex w-full min-w-0 flex-col gap-2.5 text-xs font-normal leading-4 whitespace-normal"
    >
      <div className="flex items-start justify-between gap-2">
        <strong className="min-w-0 text-sm font-semibold [overflow-wrap:anywhere]">{title}</strong>
        <Category id={data.category} />
      </div>
      <dl className="grid min-w-0 gap-1.5">
        <Line label="Counterparty">{data.counterparty}</Line>
        <Line label="Owner">
          {owner && <AvatarStack people={[owner]} />}
          {owner}
        </Line>
        {data.obligation && <Line label="Obligation">{data.obligation}</Line>}
        <Line label="Due">{longDate.format(new Date(data.dueDate))}</Line>
        {review?.source && (
          <Line label="Source">
            <span className="font-medium">{review.source.clause}</span>
            <span className="text-muted-foreground">
              {longDate.format(new Date(review.source.date))}
            </span>
          </Line>
        )}
        {data.stage && <Line label="Stage">{data.stage}</Line>}
        {(data.status || data.priority !== "none") && (
          <Line label="Status">
            {data.status && (
              <Badge
                variant="outline"
                className="h-auto max-w-full rounded-md px-1.5 text-right whitespace-normal"
              >
                {data.status}
              </Badge>
            )}
            {data.priority !== "none" && (
              <Badge variant="outline" className="rounded-md px-1.5">
                <Flag />
                {priority}
              </Badge>
            )}
          </Line>
        )}
        {!!review?.attendees.length && (
          <Line label="Attendees">
            <AvatarStack people={review.attendees} />
            <span className="text-muted-foreground">{review.attendees.length}</span>
          </Line>
        )}
        {data.room && <Line label="Room">{data.room}</Line>}
      </dl>
      {(status || !!review?.comments) && (
        <div className="flex flex-wrap items-center gap-1 border-t pt-2.5">
          {complete > 0 && (
            <Badge variant="success-light" className="rounded-md px-1.5">
              {complete} Pass
            </Badge>
          )}
          {failed > 0 && (
            <Badge variant="destructive-light" className="rounded-md px-1.5">
              {failed} Fail
            </Badge>
          )}
          {pending > 0 && (
            <Badge variant="outline" className="rounded-md px-1.5">
              {pending} Pending
            </Badge>
          )}
          {!!review?.comments && (
            <span className="ml-auto flex items-center gap-1 px-1 text-muted-foreground">
              <MessageSquare className="size-3.5" />
              {review.comments}
              <span className="sr-only"> comments</span>
            </span>
          )}
          {status && (
            <Badge variant="secondary" className="rounded-md px-1.5">
              {status}
            </Badge>
          )}
        </div>
      )}
    </div>
  );
}
