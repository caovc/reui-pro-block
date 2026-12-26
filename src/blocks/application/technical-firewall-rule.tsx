import { useId, useRef, useState, type FormEvent } from "react";
import {
  Ban,
  Check,
  CircleCheck,
  FileText,
  Plus,
  ShieldQuestion,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertAction, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/reui/code-block/code-block";
import {
  collectFilterIssues,
  createFilterQuery,
  createFilterRule,
  DEFAULT_FILTER_LABELS,
  DEFAULT_FILTER_OPERATORS,
  Filters,
  type FilterField,
  type FilterQuery,
} from "@/components/reui/filters/filters";
import { filterIssueLabel } from "@/components/reui/filters/filters-i18n";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyValue } from "./technical-inspector";
import {
  fieldDefinitions,
  previewCondition,
  recentTraffic,
  requestDecision,
  sampledLog,
  savedRule,
  validateCondition,
  type FirewallEvent,
  type RuleAction,
  type RuleDraft,
} from "./technical-firewall-model";

const choices = [
  { action: "Block", description: "Reject matching traffic with a 403.", icon: Ban },
  { action: "Challenge", description: "Ask for human verification.", icon: ShieldQuestion },
  { action: "Allow", description: "Skip the remaining protections.", icon: CircleCheck },
  { action: "Log", description: "Record the match and continue.", icon: FileText },
] as const;
const fields: FilterField[] = fieldDefinitions.map((field) => ({
  ...field,
  operators: DEFAULT_FILTER_OPERATORS[field.type!].filter((item) => {
    if (field.id === "ip") return ["is", "is_not"].includes(item.value);
    return field.id === "lists" || item.arity !== "none";
  }),
  validate: ({ rule }) => validateCondition(rule),
}));

function firstIssue(query: FilterQuery) {
  return collectFilterIssues(
    query,
    (rule) => {
      const operators = fields.find((field) => field.id === rule.path[0])?.operators;
      return Array.isArray(operators)
        ? (operators.find((op) => op.value === rule.operator)?.arity ?? "one")
        : null;
    },
    validateCondition,
  )[0];
}

function ruleDraft(ip?: string): RuleDraft {
  return {
    name: ip ? "Review traffic from " + ip : "",
    description: "",
    enabled: true,
    expiry: "Never",
    priority: "Top of the list",
    action: "Block",
    query: createFilterQuery(
      ip ? [createFilterRule({ id: "client", path: ["ip"], operator: "is", value: ip })] : [],
    ),
  };
}

function RulesPicker({
  label,
  values,
  value,
  change,
}: {
  label: string;
  values: string[];
  value: string;
  change: (value: string) => void;
}) {
  const id = useId();
  return (
    <Field className="min-w-0 gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={change}>
        <SelectTrigger id={id} aria-label={label} className="w-full min-w-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {values.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function TrafficRows({ events, history = false }: { events: FirewallEvent[]; history?: boolean }) {
  return (
    <ul className="divide-y text-xs">
      {events.map((event) => (
        <li
          key={event.ray}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0"
        >
          <time dateTime={event.timestamp} className="text-muted-foreground tabular-nums">
            {event.timestamp.slice(11, 19)}
          </time>
          {history && (
            <Badge variant="destructive-light" size="sm">
              Blocked
            </Badge>
          )}
          <code>{event.ip}</code>
          <code className="wrap-anywhere">
            {event.method} {event.path}
          </code>
        </li>
      ))}
    </ul>
  );
}

function Activity({ onClose }: { onClose: () => void }) {
  // The log records the decision at the time of each event, independently of unsaved edits.
  const events = sampledLog.filter(
    (event) => requestDecision(event).match.label === savedRule.name,
  );
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <h3 className="font-medium">Activity</h3>
      <dl className="grid grid-cols-[7rem_1fr] items-center gap-2.5">
        <dt className="text-muted-foreground">Hits 24h</dt>
        <dd className="tabular-nums">14,906</dd>
        <dt className="text-muted-foreground">Last hit</dt>
        <dd>23s ago</dd>
        <dt className="text-muted-foreground">Created by</dt>
        <dd className="flex items-center gap-2">
          <Avatar className="size-6">
            <AvatarFallback className="text-xs">ME</AvatarFallback>
          </Avatar>
          Maya Ellis
        </dd>
        <dt className="text-muted-foreground">Updated</dt>
        <dd className="flex flex-wrap items-center gap-2">
          <Avatar className="size-6">
            <AvatarFallback className="text-xs">LG</AvatarFallback>
          </Avatar>
          Leila Grant <span className="text-muted-foreground">6d ago</span>
        </dd>
      </dl>
      <Frame spacing="sm">
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <FrameTitle>In the sampled log, {events.length} events</FrameTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              toast.info(events.length + " matching events in the sample log");
              onClose();
            }}
          >
            Show in Log
          </Button>
        </FrameHeader>
        <FramePanel>
          <TrafficRows events={events} history />
        </FramePanel>
      </Frame>
    </div>
  );
}

export function RuleEditor({
  editing = false,
  ip,
  onClose,
}: {
  editing?: boolean;
  ip?: string;
  onClose: () => void;
}) {
  const id = useId();
  const name = useRef<HTMLInputElement>(null);
  const conditions = useRef<HTMLDivElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState("rule");
  const [saved, setSaved] = useState(savedRule);
  const [draft, setDraft] = useState(() => (editing ? savedRule : ruleDraft(ip)));
  const [previous, setPrevious] = useState<RuleDraft | null>(null);
  const [deleted, setDeleted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const patch = (next: Partial<RuleDraft>) => setDraft((current) => ({ ...current, ...next }));
  const issue = firstIssue(draft.query);
  const result = issue ? null : previewCondition(draft.query);
  const problem = issue
    ? filterIssueLabel(issue, DEFAULT_FILTER_LABELS)
    : !draft.query.rules.length
      ? "No conditions yet"
      : "Check the condition values.";
  const recent = result ? recentTraffic.filter(result.matches) : [];
  const summary = !result
    ? problem
    : !draft.enabled
      ? "Rule disabled"
      : "Meets " + recent.length + " of the last " + recentTraffic.length + " requests";
  const nameError = submitted && !draft.name.trim();
  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTab("rule");
    setSubmitted(true);
    if (!draft.name.trim()) {
      requestAnimationFrame(() => name.current?.focus());
      return;
    }
    if (!result) {
      requestAnimationFrame(() => {
        const panel = conditions.current;
        const row = Array.from(panel?.querySelectorAll<HTMLElement>("[data-node-id]") ?? []).find(
          (item) => item.dataset.nodeId === issue?.nodeId,
        );
        const column = issue?.column === "group" ? "add" : issue?.column;
        const target =
          row?.querySelector<HTMLElement>('[data-filter-cell="' + column + '"]') ??
          panel?.querySelector<HTMLElement>('[data-slot="filters-advanced-footer"] button');
        target?.focus();
      });
      return;
    }
    const next = { ...draft, name: draft.name.trim(), description: draft.description.trim() };
    if (editing) {
      setPrevious(saved);
      setSaved(next);
      setDraft(next);
      setSubmitted(false);
      requestAnimationFrame(() => undo.current?.focus());
    } else {
      toast.success(next.name + " created in preview");
      onClose();
    }
  }

  function restore() {
    if (previous) {
      setSaved(previous);
      setDraft(previous);
    }
    setDeleted(false);
    setPrevious(null);
    setSubmitted(false);
    setTab("rule");
    requestAnimationFrame(() => name.current?.focus());
  }

  if (deleted)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Rule deleted</EmptyTitle>
          <EmptyDescription className="wrap-anywhere">
            {saved.name} was removed from this preview.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button type="button" ref={undo} onClick={restore}>
            <Undo2 /> Undo
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>
            Done
          </Button>
        </EmptyContent>
      </Empty>
    );

  const form = (
    <div className="@container/firewall grid min-w-0 grid-cols-1 gap-4">
      <form id={id} noValidate onSubmit={submit} className="grid grid-cols-1 gap-4">
        <Field className="gap-1.5" data-invalid={nameError}>
          <FieldLabel htmlFor={id + "name"}>Name</FieldLabel>
          <Input
            id={id + "name"}
            ref={name}
            value={draft.name}
            placeholder="Block unexpected traffic"
            aria-invalid={nameError}
            aria-describedby={nameError ? id + "error" : undefined}
            onChange={(event) => patch({ name: event.currentTarget.value })}
            required
          />
          {nameError && <FieldError id={id + "error"}>Enter a rule name.</FieldError>}
        </Field>
        <Field className="gap-1.5">
          <FieldLabel htmlFor={id + "description"}>Description</FieldLabel>
          <Input
            id={id + "description"}
            value={draft.description}
            placeholder="What this rule protects"
            onChange={(event) => patch({ description: event.currentTarget.value })}
          />
        </Field>
      </form>
      <div className="grid min-w-0 grid-cols-1 gap-2.5" ref={conditions}>
        <h3 className="font-medium">When</h3>
        {/* Inline Filters owns its buttons and edits. Keeping it outside the identity form prevents an Add or Clear control from submitting in Radix. */}
        <Filters
          variant="advanced"
          advancedMode="inline"
          query={draft.query}
          fields={fields}
          onQueryChange={(query) => patch({ query })}
          labels={{
            addCondition: "Add condition",
            builderEmpty: "No conditions yet",
            builderEmptyHint: "Add a condition to preview which requests this rule matches.",
            advancedFilter: "Request conditions",
          }}
          className="
          @max-md/firewall:[&_[data-slot=filter-row]>div:nth-child(2):not([data-slot])]:grid
          @max-md/firewall:[&_[data-slot=filter-row]>div:nth-child(2):not([data-slot])]:grid-cols-2
          @max-md/firewall:[&_[data-slot=filter-row]>div:nth-child(2):not([data-slot])>div:nth-child(3)]:col-span-2
          @max-md/firewall:[&_[data-filter-cell-input]]:h-9"
        />
        {!result && (submitted || issue) && (
          <FieldError>
            {!draft.query.rules.length ? "Add a condition to continue." : problem}
          </FieldError>
        )}
        <CodeBlock
          label="Expression"
          code={result?.expression ?? problem}
          highlight={false}
          wrap
          className="min-w-0"
        >
          <CodeBlockHeader>
            <CodeBlockTitle>Expression</CodeBlockTitle>
            <CodeBlockCopyButton labels={{ copy: "Copy expression" }} disabled={!result} />
          </CodeBlockHeader>
          <CodeBlockContent preserveLineBreaks />
        </CodeBlock>
      </div>
      <div className="grid gap-2">
        <h3 className="font-medium">Then</h3>
        <RadioGroup
          value={draft.action}
          aria-label="Rule action"
          onValueChange={(action) => patch({ action: action as RuleAction })}
          className="grid-cols-1 @sm/firewall:grid-cols-2"
        >
          {choices.map(({ action, description, icon: Icon }) => (
            <FieldLabel
              key={action}
              htmlFor={id + action}
              className="w-full cursor-pointer items-start justify-between gap-2 rounded-lg border p-3 has-[[aria-checked=true]]:border-foreground/40 has-[[aria-checked=true]]:bg-muted/60"
            >
              <span className="grid gap-1">
                <span className="flex items-center gap-1.5">
                  <Icon className="size-4 text-muted-foreground" aria-hidden />
                  {action}
                </span>
                <span className="text-xs font-normal text-muted-foreground">{description}</span>
              </span>
              <RadioGroupItem id={id + action} aria-label={action} value={action} />
            </FieldLabel>
          ))}
        </RadioGroup>
      </div>
      <div
        className={
          editing ? "grid grid-cols-1" : "grid grid-cols-1 gap-3 @2xs/firewall:grid-cols-2"
        }
      >
        <RulesPicker
          label="Expires"
          value={draft.expiry}
          change={(expiry) => patch({ expiry })}
          values={["Never", "In 1 hour", "In 24 hours", "In 7 days", "In 30 days"]}
        />
        {!editing && (
          <RulesPicker
            label="Priority"
            value={draft.priority}
            change={(priority) => patch({ priority })}
            values={["Top of the list", "Bottom of the list"]}
          />
        )}
      </div>
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor={id + "enabled"}>Enabled</FieldLabel>
          <FieldDescription>
            A disabled rule keeps its place and matches no requests.
          </FieldDescription>
        </FieldContent>
        <Switch
          id={id + "enabled"}
          aria-label="Enabled"
          checked={draft.enabled}
          onCheckedChange={(enabled) => patch({ enabled })}
        />
      </Field>
      <Frame spacing="sm">
        <FrameHeader>
          <FrameTitle>Recent Traffic</FrameTitle>
          <FrameDescription role="status">
            {!draft.query.rules.length ? "Add a condition to preview matches" : summary}
          </FrameDescription>
        </FrameHeader>
        {result && draft.enabled && (
          <FramePanel>
            {recent.length ? (
              <TrafficRows events={recent.slice(0, 4)} />
            ) : (
              <p className="text-sm text-muted-foreground">No requests match.</p>
            )}
          </FramePanel>
        )}
      </Frame>
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 text-sm">
      {editing ? (
        <>
          <div className="grid min-w-0 gap-1.5">
            <div className="flex items-center gap-1">
              <code className="text-xs">FW-1004</code>
              <CopyValue value="FW-1004" label="Copy rule ID" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg leading-tight font-medium wrap-anywhere">{saved.name}</h3>
              <Badge variant={saved.action === "Block" ? "destructive-light" : "secondary"}>
                {saved.action}
              </Badge>
              {!saved.enabled && <Badge variant="outline">Disabled</Badge>}
            </div>
            <p className="text-muted-foreground">
              Priority {saved.priority} ·{" "}
              {saved === savedRule ? "Updated by Leila 6d ago" : "Updated in preview"}
            </p>
          </div>
          {previous && (
            <Alert variant="success" role="status">
              <Check />
              <AlertTitle>Rule saved in preview</AlertTitle>
              <AlertAction>
                <Button ref={undo} type="button" variant="outline" size="sm" onClick={restore}>
                  <Undo2 /> Undo
                </Button>
              </AlertAction>
            </Alert>
          )}
          <Tabs value={tab} onValueChange={setTab} className="min-w-0 gap-4">
            <TabsList
              variant="line"
              className="h-10 w-full justify-start border-b px-0"
              aria-label="Firewall rule"
            >
              <TabsTrigger className="flex-none" value="rule">
                Rule
              </TabsTrigger>
              <TabsTrigger className="flex-none" value="matches">
                Matches
              </TabsTrigger>
            </TabsList>
            <TabsContent value="rule" forceMount className="min-w-0 data-[state=inactive]:hidden">
              {form}
            </TabsContent>
            <TabsContent value="matches" className="min-w-0">
              <Activity onClose={onClose} />
            </TabsContent>
          </Tabs>
        </>
      ) : (
        <>
          <p className="text-muted-foreground">
            Rules are checked in priority order before managed protections.
          </p>
          {form}
        </>
      )}
      <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t bg-background py-3">
        {editing ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="destructive" size="sm" className="mr-auto">
                <Trash2 /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete rule?</AlertDialogTitle>
                <AlertDialogDescription className="wrap-anywhere">
                  Remove {saved.name} from this preview? You can undo this before closing.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    setPrevious(saved);
                    setDeleted(true);
                    requestAnimationFrame(() => undo.current?.focus());
                  }}
                >
                  Delete Rule
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : (
          <span className="mr-auto text-xs text-muted-foreground max-sm:w-full">{summary}</span>
        )}
        <Button type="button" size="sm" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" form={id} size="sm" disabled={editing && !changed}>
          {editing ? (
            <>
              <Check /> Save Rule
            </>
          ) : (
            <>
              <Plus /> Create Rule
            </>
          )}
        </Button>
      </footer>
    </div>
  );
}
