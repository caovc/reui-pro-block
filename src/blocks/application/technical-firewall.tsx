import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Ban, CircleCheck, Plus, ShieldQuestion } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockExpandButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/reui/code-block/code-block";
import { Button } from "@/components/ui/button";
import { Marker, MarkerContent } from "@/components/ui/marker";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { BlockMeta } from "@/data/types";
import { CopyValue, RecordNavigator } from "./technical-inspector";
import {
  countries,
  requestDecision,
  sampledLog,
  type FirewallEvent,
} from "./technical-firewall-model";
import { RuleEditor } from "./technical-firewall-rule";

const formatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});
const decisions = {
  Blocked: { icon: Ban, variant: "destructive", badge: "destructive-light", response: "Forbidden" },
  Allowed: { icon: CircleCheck, variant: "success", badge: "success-light", response: "OK" },
  Challenged: {
    icon: ShieldQuestion,
    variant: "warning",
    badge: "warning-light",
    response: "Too Many Requests",
  },
} as const;

function RequestFacts({ title, items }: { title: string; items: [string, ReactNode][] }) {
  return (
    <section className="grid min-w-0 gap-2">
      <Marker>
        <MarkerContent className="font-medium">{title}</MarkerContent>
      </Marker>
      <dl className="grid gap-2">
        {items.map(([key, value]) => (
          <div key={key} className="grid min-w-0 grid-cols-[32%_minmax(0,1fr)] items-center gap-2">
            <dt className="text-muted-foreground">{key}</dt>
            <dd className="flex min-w-0 flex-wrap items-center gap-1.5 wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Details({ event }: { event: FirewallEvent }) {
  const { match, expression, status } = requestDecision(event);
  const { icon: Icon, variant, response } = decisions[match.verdict];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Alert variant={variant}>
        <Icon aria-hidden />
        <AlertTitle className="line-clamp-none wrap-anywhere">
          {match.verdict} by {match.label}
        </AlertTitle>
        {expression && (
          <AlertDescription>
            <code className="text-xs wrap-anywhere">{expression}</code>
          </AlertDescription>
        )}
      </Alert>
      <RequestFacts
        title="Client"
        items={[
          [
            "IP address",
            <>
              <code className="text-xs">{event.ip}</code>
              <CopyValue label="Copy IP address" value={event.ip} />
            </>,
          ],
          ["Country", countries[event.country]],
          ["Network", "AS" + event.asn + " · Sample network"],
          ["IP lists", event.lists.join(", ") || "None"],
          [
            "Bot score",
            <>
              {event.botScore}{" "}
              <span className="text-muted-foreground">
                {event.botScore < 30
                  ? "likely automated"
                  : event.botScore > 75
                    ? "likely human"
                    : "uncertain"}
              </span>
            </>,
          ],
          ["Rate", event.rate + " requests a minute"],
        ]}
      />
      <RequestFacts
        title="Request"
        items={[
          [
            "Request",
            <code key="request" className="text-xs">
              {event.method} {event.path}
            </code>,
          ],
          ["Service", event.service],
          [
            "User agent",
            <code key="agent" className="text-xs">
              {event.userAgent}
            </code>,
          ],
          ["Signals", "None"],
          ["Response", status + " " + response],
          ["Time", formatter.format(Date.parse(event.timestamp)) + " UTC"],
        ]}
      />
    </div>
  );
}

function Trace({ event }: { event: FirewallEvent }) {
  const { steps, match, expression } = requestDecision(event);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <p className="text-muted-foreground">
        Rules in effect at {formatter.format(Date.parse(event.timestamp))} UTC.
      </p>
      {["IP lists", "Rules"].map((title, index) => {
        const checks = index === 0 ? steps.slice(0, 2) : steps.slice(2);
        if (!checks.length) return null;
        return (
          <section key={title} className="grid gap-2">
            <Marker>
              <MarkerContent>{title}</MarkerContent>
            </Marker>
            <ol className="grid gap-2">
              {checks.map((step) => (
                <li key={step.label} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{step.label}</span>
                  {step.hit ? (
                    <Badge variant={decisions[step.verdict].badge}>{step.verdict}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">No match</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      {expression && (
        <code className="rounded-md bg-muted p-3 text-xs wrap-anywhere">{expression}</code>
      )}
      <p className="text-xs text-muted-foreground">
        Evaluation stopped at {match.label}. Later checks were skipped.
      </p>
    </div>
  );
}

function RequestPanel() {
  const [index, setIndex] = useState(1);
  const [entries, setEntries] = useState<Record<string, "Blocklist" | "Allowlist">>({});
  const [creating, setCreating] = useState(false);
  const [section, setSection] = useState("details");
  const wasCreating = useRef(false);
  const first = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const event = sampledLog[index];
  const { match, json } = requestDecision(event);
  const current = entries[event.ip];
  useLayoutEffect(() => {
    if (creating) first.current?.focus();
    else if (wasCreating.current) trigger.current?.focus();
    wasCreating.current = creating;
  }, [creating]);
  const update = (entry: "Blocklist" | "Allowlist") =>
    setEntries((previous) => ({ ...previous, [event.ip]: entry }));

  if (creating)
    return (
      <div className="grid min-w-0 grid-cols-1 gap-3">
        <h3 ref={first} className="text-base font-medium outline-none" tabIndex={-1}>
          Create rule from request
        </h3>
        <RuleEditor ip={event.ip} onClose={() => setCreating(false)} />
      </div>
    );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 text-sm">
      <RecordNavigator
        kind="event"
        id={event.ray}
        count={sampledLog.length}
        index={index}
        onSelect={setIndex}
        labels={{ copy: "Copy ray ID", previous: "Newer event", next: "Older event" }}
      />
      <div className="grid min-w-0 gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-mono text-base font-medium wrap-anywhere">
            {event.method} {event.path}
          </h3>
          <Badge variant={decisions[match.verdict].badge}>{match.verdict}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <code>{event.ip}</code>
          <span>{event.service}</span>
          <time dateTime={event.timestamp}>
            {formatter.format(Date.parse(event.timestamp))} UTC
          </time>
        </div>
      </div>
      <Tabs value={section} onValueChange={setSection} className="min-w-0 gap-4">
        <TabsList
          variant="line"
          className="h-10 w-full justify-start border-b px-0"
          aria-label="Request inspection"
        >
          <TabsTrigger className="flex-none" value="details">
            Details
          </TabsTrigger>
          <TabsTrigger className="flex-none" value="trace">
            Trace
          </TabsTrigger>
          <TabsTrigger className="flex-none" value="raw">
            Raw
          </TabsTrigger>
        </TabsList>
        <TabsContent className="min-w-0" value="details">
          <Details event={event} />
        </TabsContent>
        <TabsContent className="min-w-0" value="trace">
          <Trace event={event} />
        </TabsContent>
        <TabsContent className="min-w-0" value="raw">
          <CodeBlock
            key={event.ray}
            label="Request JSON"
            language="json"
            foldable
            wrap
            maxLines={14}
            code={json}
            className="min-w-0"
          >
            <CodeBlockHeader>
              <CodeBlockTitle className="min-w-0 truncate">{event.ray}.json</CodeBlockTitle>
              <CodeBlockCopyButton labels={{ copy: "Copy JSON" }} />
            </CodeBlockHeader>
            <CodeBlockContent preserveLineBreaks />
            <CodeBlockExpandButton />
          </CodeBlock>
        </TabsContent>
      </Tabs>
      <footer className="sticky bottom-0 z-10 grid gap-2 border-t bg-background py-3">
        <p role="status" className="text-xs text-muted-foreground">
          {current
            ? event.ip + " added to the local " + current.toLowerCase() + "."
            : "List changes only affect this preview."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-pressed={current === "Blocklist"}
            onClick={() => update("Blocklist")}
          >
            <Ban /> Block IP
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-pressed={current === "Allowlist"}
            onClick={() => update("Allowlist")}
          >
            <CircleCheck /> Allow IP
          </Button>
          <Button
            type="button"
            size="sm"
            className="ml-auto"
            ref={trigger}
            onClick={() => setCreating(true)}
          >
            <Plus /> Create Rule
          </Button>
        </div>
      </footer>
    </div>
  );
}

export default function TechnicalFirewall({
  block,
  onClose,
}: {
  block: BlockMeta;
  onClose: () => void;
}) {
  return block.id === "sheet-19" ? (
    <RequestPanel />
  ) : (
    <RuleEditor editing={block.id === "sheet-18"} onClose={onClose} />
  );
}
