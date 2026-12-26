import { useRef, useState } from "react";
import { Check, CircleAlert, History, Link2, ShieldAlert, Undo2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import {
  Timeline,
  TimelineContent,
  TimelineDate,
  TimelineHeader,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineTitle,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { CopyValue, InspectorCode, RecordNavigator } from "./technical-inspector";
import { auditEvents, type AuditEvent } from "./technical-audit-events";

function timestamp(time: string) {
  return time.slice(0, 19).replace("T", " ") + " UTC";
}

function Facts({ title, fields }: { title: string; fields: [string, string, boolean?][] }) {
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">{title}</h3>
      <dl className="grid gap-2">
        {fields.map(([field, value, copy]) => (
          <div
            key={field}
            className="grid min-w-0 grid-cols-[minmax(6.5rem,32%)_minmax(0,1fr)] items-center gap-2"
          >
            <dt className="text-muted-foreground wrap-anywhere">{field}</dt>
            <dd className="flex min-w-0 items-center gap-1">
              <span className={copy ? "font-mono text-xs wrap-anywhere" : "wrap-anywhere"}>
                {value}
              </span>
              {copy && (
                <CopyValue
                  value={value}
                  label={`Copy ${field[0].toLowerCase()}${field.slice(1)}`}
                />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function EventDetails({ event, reviewed }: { event: AuditEvent; reviewed: boolean }) {
  const { actor, request, resource } = event;
  return (
    <div className="space-y-5">
      <Facts
        title="Actor"
        fields={[
          ["Name", actor.name],
          ["Team", actor.team],
          ["Auth", actor.auth],
          ["Session ID", actor.session, true],
          ["IP address", actor.ip],
          ["User agent", actor.agent],
        ]}
      />
      <Separator />
      <Facts
        title="Target"
        fields={[
          ["Resource", resource.name],
          ["Resource ID", resource.id, true],
          ["Environment", resource.environment],
          ["Cluster", resource.cluster],
        ]}
      />
      <Separator />
      <Facts
        title="Request"
        fields={[
          ["Source", request.source],
          ["Request ID", request.id, true],
          ["Trace ID", request.trace, true],
          ["Recorded", timestamp(event.time)],
          [
            "Review",
            reviewed
              ? "Reviewed by Alex Morgan"
              : event.outcome === "Success"
                ? "Not required"
                : "Pending",
          ],
        ]}
      />
    </div>
  );
}

function EventChanges({ event }: { event: AuditEvent }) {
  const change = event.change;
  if (!change) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        {event.outcome === "Success"
          ? "This event has no configuration diff."
          : "No change was applied."}
      </div>
    );
  }
  return (
    <InspectorCode
      title={`${event.resource.name}.yaml`}
      copyLabel="Copy diff"
      language="yaml"
      code={`spec:\n  ${change.field}: ${change.before}\n  ${change.field}: ${change.after}`}
      diff={{ removed: [2], added: [3] }}
      download={false}
    />
  );
}

function RequestHistory({
  events,
  current,
  select,
}: {
  events: AuditEvent[];
  current: AuditEvent;
  select: (event: AuditEvent) => void;
}) {
  return (
    <section aria-label="Request history" className="space-y-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Same request</span>
        <code>{current.request.id}</code>
        <CopyValue label="Copy request ID" value={current.request.id} />
      </div>
      <Timeline value={events.length}>
        {events.map((item, index) => (
          <TimelineItem key={item.id} step={index + 1}>
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineDate dateTime={item.time}>{timestamp(item.time)}</TimelineDate>
              <TimelineTitle className="flex flex-wrap items-center gap-1.5">
                {current.id === item.id ? (
                  <>
                    {item.action}
                    <Badge variant="secondary">This event</Badge>
                  </>
                ) : (
                  <Button
                    className="h-auto p-0"
                    type="button"
                    variant="link"
                    aria-label={`View ${item.id} ${item.action}`}
                    onClick={() => select(item)}
                  >
                    {item.action}
                  </Button>
                )}
              </TimelineTitle>
              <TimelineIndicator />
            </TimelineHeader>
            <TimelineContent>{item.summary}</TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </section>
  );
}

function initialEvent() {
  const id = new URLSearchParams(window.location.search).get("audit-event");
  return auditEvents.find((item) => item.id === id) ?? auditEvents[0];
}

export default function AuditEventDetail() {
  const [event, setEvent] = useState(initialEvent);
  const [scoped, setScoped] = useState(false);
  const [tab, setTab] = useState("details");
  const [reviewed, setReviewed] = useState<Set<string>>(() => new Set());
  const [lastReview, setLastReview] = useState<string>();
  const [linkError, setLinkError] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const all = scoped
    ? auditEvents.filter((item) => item.resource.id === event.resource.id)
    : auditEvents;
  const related = auditEvents.filter((item) => item.request.id === event.request.id).reverse();
  const isReviewed = reviewed.has(event.id);
  const link = new URL(window.location.href);
  link.searchParams.set("audit-event", event.id);
  const raw = JSON.stringify(
    { ...event, review: { reviewedBy: isReviewed ? "Alex Morgan" : null } },
    null,
    2,
  );

  function toggleReview(undo: boolean) {
    setReviewed((previous) => {
      const next = new Set(previous);
      if (next.has(event.id)) next.delete(event.id);
      else next.add(event.id);
      return next;
    });
    setLastReview(undo ? undefined : event.id);
  }
  function select(next: AuditEvent) {
    setEvent(next);
    setLinkError(false);
    setLastReview(undefined);
  }

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="-mx-4 min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-5 sm:-mx-5 sm:px-5">
        <RecordNavigator
          kind="event"
          id={event.id}
          index={all.indexOf(event)}
          count={all.length}
          onSelect={(index) => select(all[index])}
        />
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 ref={heading} tabIndex={-1} className="min-w-0 text-lg font-semibold wrap-anywhere">
              {event.action}
            </h2>
            <Badge variant={event.outcome === "Success" ? "success-light" : "destructive-light"}>
              {event.outcome}
            </Badge>
            {isReviewed && <Badge variant="info-light">Reviewed</Badge>}
          </div>
          <p className="text-xs text-muted-foreground">
            {event.actor.name} · <time dateTime={event.time}>{timestamp(event.time)}</time>
          </p>
          {event.outcome === "Success" ? (
            <p>{event.summary}</p>
          ) : (
            <Alert variant="destructive">
              {event.outcome === "Denied" ? <ShieldAlert /> : <CircleAlert />}
              <AlertTitle>
                {event.outcome === "Denied" ? "Access denied" : "Operation failed"}
              </AlertTitle>
              <AlertDescription>{event.summary}</AlertDescription>
            </Alert>
          )}
        </div>
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
          <TabsList
            variant="line"
            className="w-full max-sm:gap-0 max-sm:px-0 max-sm:[&_[role=tab]]:px-1 max-sm:[&_[role=tab]]:text-xs"
          >
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="changes">Changes</TabsTrigger>
            <TabsTrigger value="raw">Raw</TabsTrigger>
            <TabsTrigger value="related">Related</TabsTrigger>
          </TabsList>
          <TabsContent value="details">
            <EventDetails event={event} reviewed={isReviewed} />
          </TabsContent>
          <TabsContent value="changes">
            <EventChanges event={event} />
          </TabsContent>
          <TabsContent value="raw">
            <InspectorCode
              key={event.id}
              title={`${event.id}.json`}
              copyLabel="Copy JSON"
              language="json"
              code={raw}
              foldable
            />
          </TabsContent>
          <TabsContent value="related">
            <RequestHistory
              current={event}
              events={related}
              select={(next) => {
                select(next);
                setTab("details");
                heading.current?.focus();
              }}
            />
          </TabsContent>
        </Tabs>
      </div>
      <footer className="shrink-0 space-y-2 border-t pt-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={isReviewed ? "outline" : "default"}
            onClick={() => toggleReview(false)}
          >
            <Check /> {isReviewed ? "Mark unreviewed" : "Mark reviewed"}
          </Button>
          <CodeBlockCopyButton
            key={event.id}
            size="sm"
            position="inline"
            value={link.href}
            variant="outline"
            labels={{ copy: "Copy link", copied: "Link copied" }}
            onClickCapture={() => {
              if (!navigator.clipboard?.writeText) setLinkError(true);
            }}
            onCopy={() => setLinkError(false)}
            onCopyError={() => setLinkError(true)}
          >
            <Link2 />
            <span className="in-data-[copied=true]:hidden">Copy link</span>
            <span className="hidden in-data-[copied=true]:inline">Link copied</span>
          </CodeBlockCopyButton>
          <Button
            type="button"
            variant={scoped ? "secondary" : "outline"}
            size="sm"
            aria-pressed={scoped}
            onClick={() => setScoped((value) => !value)}
          >
            <History /> Resource history
          </Button>
        </div>
        {linkError && (
          <label className="grid gap-1 text-xs">
            Copy this event link manually
            <Input readOnly value={link.href} onFocus={(e) => e.target.select()} />
          </label>
        )}
        {lastReview === event.id && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-xs">
            <span role="status">{isReviewed ? "Reviewed by Alex Morgan" : "Review removed"}</span>
            <Button type="button" size="sm" variant="ghost" onClick={() => toggleReview(true)}>
              <Undo2 />
              Undo
            </Button>
          </div>
        )}
      </footer>
    </div>
  );
}
