import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  CalendarClock,
  CircleAlert,
  Copy,
  Database,
  Ellipsis,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  SquareTerminal,
  Trash2,
} from "lucide-react";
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
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { RecordNavigator } from "./technical-inspector";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { BlockMeta } from "@/data/types";
import { STRATA_CRON_PRESETS } from "@/templates/workflow/strata-cron";
import { STRATA_OWNERS, STRATA_SERVICES, strataOwner } from "@/templates/workflow/strata-domain";
import { duration, p95 } from "../data/status-tracker-data";
import { RunBadge, RunCapsules } from "../data/status-tracker-primitives";
import {
  checkDraft,
  cleanDraft,
  duplicateJob,
  failureReason,
  finishRun,
  jobStatus,
  jobZones,
  makeJobs,
  newJobDraft,
  offsetLabel,
  policies,
  previewTimes,
  relativeTime,
  runLog,
  scheduleLabel,
  startRun,
  zoneLabel,
  type Job,
  type JobDraft,
  type JobZone,
} from "./technical-cron-model";

const clusters = [...new Set(STRATA_SERVICES.map((service) => service.cluster))];
const presets = STRATA_CRON_PRESETS.map((preset) => preset.expression);
const dateFormat = (timeZone: JobZone) =>
  new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });
const historyFormat = dateFormat("UTC");

function Upcoming({ times, zone }: { times: number[]; zone: JobZone }) {
  const formatter = dateFormat(zone);
  return (
    <ol className="grid gap-1.5 text-sm tabular-nums">
      {times.map((time) => (
        <li key={time} className="flex flex-wrap items-center justify-between gap-x-2">
          <time dateTime={new Date(time).toISOString()}>
            {formatter.format(time)} {offsetLabel(zone, time)}
          </time>
          <span className="text-xs text-muted-foreground">{relativeTime(time)}</span>
        </li>
      ))}
    </ol>
  );
}

function Owner({ id }: { id: string }) {
  const person = strataOwner(id)!;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Avatar className="size-5 shrink-0" aria-hidden>
        <AvatarFallback className="text-[10px]">
          {person.name
            .split(" ")
            .map((part) => part[0])
            .join("")}
        </AvatarFallback>
      </Avatar>
      <span className="truncate">{person.name}</span>
    </span>
  );
}

function Picker({
  label,
  value,
  options,
  render,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  render?: (option: string) => ReactNode;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <Field className="min-w-0 gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        <SelectTrigger id={id} aria-label={label} className="w-full min-w-0">
          <SelectValue placeholder="Custom schedule" className="min-w-0 truncate" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {render ? render(option) : option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function JobForm({
  settings,
  skipNext,
  onCancel,
  onSave,
}: {
  settings?: JobDraft;
  skipNext?: boolean;
  onCancel: () => void;
  onSave: (draft: JobDraft) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(() => settings ?? newJobDraft());
  const [submitted, setSubmitted] = useState(false);
  const clean = cleanDraft(draft);
  const validation = checkDraft(clean);
  const errors = submitted ? validation : { cron: validation.cron };
  const times = validation.cron
    ? []
    : previewTimes(
        clean.cron,
        3,
        skipNext && clean.cron === settings?.cron && clean.timeZone === settings?.timeZone,
        clean.timeZone,
      );
  const enabled = settings?.enabled ?? draft.enabled;
  const preset = presets.find((expression) => expression === clean.cron) ?? "";
  const change = (patch: Partial<JobDraft>) => setDraft((previous) => ({ ...previous, ...patch }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(validation).length) {
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    onSave({ ...clean, enabled });
  }

  function textField(key: "name" | "command" | "cron", label: string, placeholder: string) {
    const field = id + key;
    const props = {
      id: field,
      value: draft[key],
      placeholder,
      required: true,
      autoComplete: "off",
      "aria-invalid": !!errors[key],
      "aria-describedby": errors[key] ? field + "-error" : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        change({ [key]: event.currentTarget.value }),
    };
    return (
      <Field className="min-w-0 gap-1.5" data-invalid={!!errors[key]}>
        <FieldLabel htmlFor={field}>{label}</FieldLabel>
        {key === "name" ? (
          <Input {...props} />
        ) : (
          <InputGroup>
            <InputGroupAddon>
              {key === "cron" ? <CalendarClock /> : <SquareTerminal />}
            </InputGroupAddon>
            <InputGroupInput {...props} className="font-mono" spellCheck={false} />
          </InputGroup>
        )}
        {errors[key] && <FieldError id={field + "-error"}>{errors[key]}</FieldError>}
      </Field>
    );
  }

  const name = textField("name", "Name", "Nightly ledger reconciliation");
  const command = textField("command", "Command", "bricklane run payments-api -- jobs:sync");
  const owner = (
    <Picker
      label="Owner"
      value={draft.ownerId}
      options={STRATA_OWNERS.map((person) => person.id)}
      render={(value) => <Owner id={value} />}
      onChange={(ownerId) => change({ ownerId })}
    />
  );
  const target = (
    <>
      <Picker
        label="Service"
        value={draft.serviceId}
        options={STRATA_SERVICES.map((service) => service.id)}
        onChange={(serviceId) => change({ serviceId })}
      />
      <Picker
        label="Cluster"
        value={draft.cluster}
        options={clusters}
        onChange={(cluster) => change({ cluster })}
      />
      <Picker
        label="Environment"
        value={draft.environment}
        options={["Production", "Staging", "Sandbox"]}
        render={(option) => (
          <Badge size="sm" variant="outline">
            {option}
          </Badge>
        )}
        onChange={(environment) => change({ environment: environment as JobDraft["environment"] })}
      />
    </>
  );
  const toggle = settings ? "alerts" : "enabled";
  const switchField = (
    <Field orientation="horizontal" className="items-center">
      <FieldContent>
        <FieldLabel htmlFor={id + toggle}>
          {settings ? "Alert on failure" : "Start enabled"}
        </FieldLabel>
        <FieldDescription>
          {settings
            ? "Pages #sre-oncall."
            : draft.enabled
              ? "Runs on schedule once created."
              : "The job starts paused."}
        </FieldDescription>
      </FieldContent>
      <Switch
        id={id + toggle}
        aria-label={settings ? "Alert on failure" : "Start enabled"}
        checked={draft[toggle]}
        onCheckedChange={(checked) => change({ [toggle]: checked })}
      />
    </Field>
  );

  return (
    <form
      noValidate
      onSubmit={submit}
      className="@container/cron grid min-w-0 grid-cols-1 gap-4 text-sm"
    >
      {!settings && (
        <>
          <p className="text-muted-foreground">Schedule a command in the Bricklane preview.</p>
          {name}
          {command}
        </>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-3">
        <div className="hidden @md/cron:grid @md/cron:gap-1.5">
          <h3 className="font-medium">Schedule</h3>
          <ToggleGroup
            aria-label="Schedule preset"
            type="single"
            size="sm"
            variant="outline"
            className="w-full flex-wrap"
            spacing={1}
            value={preset}
            onValueChange={(cron) => {
              if (cron) change({ cron });
            }}
          >
            {STRATA_CRON_PRESETS.map((item) => (
              <ToggleGroupItem
                value={item.expression}
                className="flex-1 px-2 text-xs"
                key={item.label}
              >
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        <div className="@md/cron:hidden">
          <Picker
            label="Schedule"
            value={preset}
            options={presets}
            render={(value) => STRATA_CRON_PRESETS.find((item) => item.expression === value)?.label}
            onChange={(cron) => change({ cron })}
          />
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 @sm/cron:grid-cols-[1fr_11.5rem]">
          {textField("cron", "Cron Expression", "0 2 * * *")}
          <Picker
            label="Timezone"
            value={draft.timeZone}
            options={jobZones}
            render={(value) => zoneLabel(value as JobZone)}
            onChange={(value) => change({ timeZone: value as JobZone })}
          />
        </div>
        {!errors.cron && (
          <div className="grid gap-2" aria-live="polite">
            <p className="text-muted-foreground">
              {scheduleLabel(clean.cron)} {zoneLabel(clean.timeZone)}
            </p>
            <h4 className="text-xs font-medium text-muted-foreground">Next 3 Runs</h4>
            <Upcoming times={times} zone={clean.timeZone} />
          </div>
        )}
      </div>
      {settings && (
        <>
          <h3 className="border-t pt-4 font-medium">Execution</h3>
          {command}
          <Picker
            label="Concurrency"
            value={draft.concurrency}
            options={Object.keys(policies)}
            render={(option) => (
              <span className="flex flex-wrap items-center gap-x-2">
                {option}
                <span className="text-xs text-muted-foreground">
                  {policies[option as keyof typeof policies]}
                </span>
              </span>
            )}
            onChange={(concurrency) =>
              change({ concurrency: concurrency as JobDraft["concurrency"] })
            }
          />
          <div className="grid grid-cols-2 gap-3">
            {(["timeout", "retries"] as const).map((key) => {
              const label = key === "timeout" ? "Timeout (min)" : "Retries";
              return (
                <Field key={key} className="min-w-0 gap-1.5" data-invalid={!!errors[key]}>
                  <FieldLabel htmlFor={id + key}>{label}</FieldLabel>
                  <NumberField
                    id={id + key}
                    value={draft[key]}
                    min={key === "timeout" ? 1 : 0}
                    max={key === "timeout" ? 1440 : 10}
                    step={1}
                    onValueChange={(value) => change({ [key]: value })}
                  >
                    <NumberFieldGroup>
                      <NumberFieldDecrement aria-label={"Decrease " + label} />
                      <NumberFieldInput
                        aria-label={label}
                        aria-invalid={!!errors[key]}
                        aria-describedby={errors[key] ? id + key + "-error" : undefined}
                      />
                      <NumberFieldIncrement aria-label={"Increase " + label} />
                    </NumberFieldGroup>
                  </NumberField>
                  {errors[key] && <FieldError id={id + key + "-error"}>{errors[key]}</FieldError>}
                </Field>
              );
            })}
          </div>
          {switchField}
          <h3 className="border-t pt-4 font-medium">Ownership</h3>
          {name}
        </>
      )}
      <div className="grid min-w-0 grid-cols-1 gap-3 @2xs/cron:grid-cols-2">
        {settings && owner}
        {target}
        {!settings && owner}
      </div>
      {!settings && switchField}
      <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2 border-t bg-background py-3">
        {!settings && (
          <div className="mr-auto text-xs text-muted-foreground @max-2xs/cron:flex @max-2xs/cron:basis-full @max-2xs/cron:justify-between">
            {!enabled ? (
              "Starts paused"
            ) : !times.length ? (
              "Check schedule"
            ) : (
              <>
                First run {relativeTime(times[0])}
                <span className="block font-medium text-foreground">
                  {new Date(times[0]).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hourCycle: "h23",
                    timeZone: draft.timeZone,
                  })}{" "}
                  {offsetLabel(draft.timeZone, times[0])}
                </span>
              </>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            {settings ? "Discard" : "Cancel"}
          </Button>
          <Button type="submit">
            {settings ? (
              "Save Changes"
            ) : (
              <>
                <Plus /> Create Job
              </>
            )}
          </Button>
        </div>
      </footer>
    </form>
  );
}

function CommandBlock({
  title,
  code,
  log = false,
}: {
  title: string;
  code: string;
  log?: boolean;
}) {
  return (
    <CodeBlock
      code={code}
      language={log ? "text" : "shell"}
      wrap
      highlight={!log}
      maxLines={log ? 5 : undefined}
    >
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <CodeBlockCopyButton />
      </CodeBlockHeader>
      <CodeBlockContent />
      {log && <CodeBlockExpandButton />}
    </CodeBlock>
  );
}

function Overview({ job, viewLog }: { job: Job; viewLog: () => void }) {
  const { settings, runs } = job;
  const latest = runs[0];
  const recent = runs.filter((run) => run.status !== "Running").slice(0, 20);
  const upcoming = settings.enabled
    ? previewTimes(settings.cron, 5, job.skipNext, settings.timeZone)
    : [];
  const failing = latest && ["Failed", "Timed Out"].includes(latest.status);
  const streak = runs.findIndex((record) => record.status !== latest.status);
  const failures = streak < 0 ? runs.length : streak;
  const fields = settings.cron.split(" ");
  const details: [string, ReactNode][] = [
    [
      "Runs",
      <>
        {scheduleLabel(settings.cron)}{" "}
        <span className="text-muted-foreground">{zoneLabel(settings.timeZone)}</span>
      </>,
    ],
    [
      "Next Run",
      upcoming.length ? (
        <Upcoming key="upcoming" times={upcoming.slice(0, 1)} zone={settings.timeZone} />
      ) : (
        "Paused"
      ),
    ],
    [
      "Concurrency",
      <>
        {settings.concurrency}{" "}
        <span className="text-muted-foreground">{policies[settings.concurrency]}</span>
      </>,
    ],
    ["Timeout", settings.timeout + " min"],
    ["Retries", settings.retries],
    ["Alerts", settings.alerts ? "Pages #sre-oncall" : "Off"],
    [
      "Target",
      <span key="target" className="flex flex-wrap items-center gap-1.5">
        <Database aria-hidden className="size-3.5" />
        {settings.serviceId}
        <span className="text-muted-foreground">{settings.cluster}</span>
      </span>,
    ],
    [
      "Environment",
      <Badge key="environment" size="sm" variant="outline">
        {settings.environment}
      </Badge>,
    ],
    [
      "Owner",
      <span key="owner" className="flex flex-wrap items-center gap-1.5">
        <Owner id={settings.ownerId} />
        <span className="text-muted-foreground">{strataOwner(settings.ownerId)?.team}</span>
      </span>,
    ],
  ];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      {failing && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertTitle className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono">
              {latest.status === "Failed" ? "Exit 137" : "Timed Out"}
            </span>
            <Button type="button" variant="outline" size="sm" onClick={viewLog}>
              View Log
            </Button>
          </AlertTitle>
          <AlertDescription>
            {failureReason(latest)}
            {failures > 1 &&
              " " +
                failures +
                " consecutive failures since " +
                runs[failures - 1].at.slice(11, 16) +
                " UTC."}
          </AlertDescription>
        </Alert>
      )}
      <Accordion
        type="multiple"
        defaultValue={["schedule", "details", "next", "durations", "command"]}
      >
        <AccordionItem value="schedule">
          <AccordionTrigger>Schedule</AccordionTrigger>
          <AccordionContent>
            <dl className="grid grid-cols-[repeat(4,minmax(0,1fr))_minmax(4rem,1fr)] gap-1">
              {["Minute", "Hour", "Day", "Month", "Weekday"].map((label, index) => (
                <div key={label}>
                  <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
                  <dd className="font-mono break-all">{fields[index]}</dd>
                </div>
              ))}
            </dl>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="details">
          <AccordionTrigger>Details</AccordionTrigger>
          <AccordionContent>
            <dl className="grid grid-cols-[minmax(5rem,28%)_1fr] gap-x-3 gap-y-2.5">
              {details.map(([label, value]) => (
                <div className="contents" key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="min-w-0 break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="next">
          <AccordionTrigger>Next 5 Runs</AccordionTrigger>
          <AccordionContent>
            {upcoming.length ? (
              <Upcoming times={upcoming} zone={settings.timeZone} />
            ) : (
              <p className="text-muted-foreground">Resume to schedule future runs.</p>
            )}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="durations">
          <AccordionTrigger>Run Durations</AccordionTrigger>
          <AccordionContent>
            {recent.length ? (
              <>
                <div className="mb-2 flex flex-wrap justify-between gap-1 text-xs text-muted-foreground">
                  <span>Last {recent.length} runs</span>
                  <span>
                    p95 {duration(p95(recent))} of {settings.timeout}m timeout
                  </span>
                </div>
                <RunCapsules name={settings.name} runs={recent.reverse()} />
              </>
            ) : (
              <span className="text-muted-foreground">No completed runs yet.</span>
            )}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="command">
          <AccordionTrigger>Command</AccordionTrigger>
          <AccordionContent>
            <CommandBlock title="command.sh" code={settings.command} />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

function RunHistory({
  job,
  onRetry,
  selected,
  select,
}: {
  job: Job;
  onRetry: (number: number) => void;
  selected: string;
  select: (value: string) => void;
}) {
  const { runs } = job;
  if (!runs.length)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>No runs yet</EmptyTitle>
          <EmptyDescription>Run Now adds a simulated run to this preview.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return (
    <>
      <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        <span>{runs.length} runs</span>
        <span>{runs.filter((run) => run.status === "Succeeded").length} succeeded</span>
        <span>p95 {duration(p95(runs.filter((run) => run.status !== "Running")))}</span>
      </div>
      <Accordion type="single" collapsible value={selected} onValueChange={select}>
        {runs.map((run) => {
          const failed = run.status === "Failed" || run.status === "Timed Out";
          return (
            <AccordionItem key={run.number} value={String(run.number)}>
              <AccordionTrigger className="items-center py-3 hover:no-underline">
                <span className="grid min-w-0 flex-1 gap-1.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <RunBadge status={run.status} />
                    <span className="font-mono text-xs">RUN-{run.number}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {run.trigger}
                      {run.retryOf && " of RUN-" + run.retryOf}
                    </span>
                    {run.status === "Running" ? (
                      <Spinner />
                    ) : (
                      <span className="ml-auto text-xs tabular-nums">{duration(run.seconds)}</span>
                    )}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-muted-foreground">
                    <time dateTime={run.at}>{historyFormat.format(Date.parse(run.at))} UTC</time>
                    <span>{relativeTime(Date.parse(run.at))}</span>
                    <span>
                      {run.trigger === "Scheduled" ? "Bricklane scheduler" : STRATA_OWNERS[0].name}
                    </span>
                  </span>
                  {failed && (
                    <span className="text-xs font-normal text-destructive">
                      {run.status === "Failed" ? "Exit 137" : "Timed out"} · attempt{" "}
                      {(run.settings.retries ?? 0) + 1} of {(run.settings.retries ?? 0) + 1}
                    </span>
                  )}
                </span>
              </AccordionTrigger>
              <AccordionContent>
                <CommandBlock log title={"RUN-" + run.number + ".log"} code={runLog(job.id, run)} />
                {failed && (
                  <Button
                    type="button"
                    className="mt-2"
                    variant="outline"
                    size="sm"
                    disabled={runs[0].status === "Running"}
                    onClick={() => onRetry(run.number)}
                  >
                    <RotateCcw /> Retry Run
                  </Button>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </>
  );
}

function JobDetail({ onClose }: { onClose: () => void }) {
  const [jobs, setJobs] = useState(makeJobs);
  const [index, setIndex] = useState(1);
  const job = jobs[index];
  const { settings, runs } = job;
  const [tab, setTab] = useState("overview");
  const [selected, setSelected] = useState(String(runs[0]?.number));
  const [editKey, setEditKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState("");
  const overviewTab = useRef<HTMLButtonElement>(null);
  const runsTab = useRef<HTMLButtonElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const status = jobStatus(job);
  const busy = status === "Running";
  const timers = useRef(new Set<number>());
  const nextId = useRef(250);

  useEffect(() => {
    const handles = timers.current;
    return () => handles.forEach((handle) => window.clearTimeout(handle));
  }, []);

  function update(next: Job) {
    setJobs((previous) => previous.map((item) => (item.id === next.id ? next : item)));
  }

  function select(next: number, list = jobs) {
    setFeedback("");
    setIndex(next);
    setTab("overview");
    setSelected(String(list[next].runs[0]?.number));
  }

  function showLog(number: number) {
    setSelected(String(number));
    setTab("runs");
    requestAnimationFrame(() => runsTab.current?.focus());
  }

  function run(retryOf?: number) {
    const next = startRun(job, retryOf);
    if (next === job) return;
    const number = next.runs[0].number;
    update(next);
    showLog(number);
    const handle = window.setTimeout(() => {
      timers.current.delete(handle);
      setJobs((previous) =>
        previous.map((item) => (item.id === job.id ? finishRun(item, number) : item)),
      );
    }, 1500);
    timers.current.add(handle);
  }

  function finishEdit(next?: JobDraft) {
    // Move focus out before replacing the draft. Otherwise removing the
    // focused control lets the sheet reclaim focus at its first button.
    overviewTab.current?.focus();
    if (next) {
      update({
        ...job,
        settings: next,
        skipNext:
          job.skipNext && settings.cron === next.cron && settings.timeZone === next.timeZone,
      });
      setFeedback("Job settings saved in this preview");
    }
    setEditKey((previous) => previous + 1);
    setTab("overview");
  }

  function remove() {
    if (jobs.length === 1) {
      onClose();
      return;
    }
    const remaining = jobs.filter((item) => item.id !== job.id);
    setJobs(remaining);
    select(Math.min(index, remaining.length - 1), remaining);
    setFeedback("Job removed from this preview");
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3 text-sm">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <RecordNavigator
            kind="job"
            id={job.id}
            index={index}
            count={jobs.length}
            onSelect={(next) => select(next)}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              ref={menuTrigger}
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="More job actions"
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem
              disabled={!settings.enabled && !job.skipNext}
              onSelect={() => {
                update({ ...job, skipNext: !job.skipNext });
                setFeedback(job.skipNext ? "Next run restored" : "Next scheduled run skipped");
              }}
            >
              <SkipForward /> {job.skipNext ? "Restore Next Run" : "Skip Next Run"}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                const copy = duplicateJob(job, "JOB-" + nextId.current++);
                const next = [...jobs, copy];
                setJobs(next);
                select(next.length - 1, next);
                setFeedback("Created a paused copy");
              }}
            >
              <Copy /> Duplicate Job
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
              <Trash2 /> Delete Job
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <AlertDialogContent
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              menuTrigger.current?.focus();
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Delete job?</AlertDialogTitle>
              <AlertDialogDescription className="wrap-anywhere">
                This removes {settings.name} and its run history from the current preview.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={remove}>
                Delete Job
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg leading-tight font-medium wrap-anywhere">{settings.name}</h3>
          <span role="status">
            <Badge
              size="sm"
              variant={
                status === "Failing"
                  ? "destructive-light"
                  : status === "Healthy"
                    ? "success-light"
                    : "secondary"
              }
            >
              {status}
            </Badge>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
          <code className="break-all">{settings.cron}</code>
          <span>
            {scheduleLabel(settings.cron)} {zoneLabel(settings.timeZone)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Database aria-hidden className="size-3.5" />
            {settings.serviceId}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" aria-busy={busy} disabled={busy} onClick={() => run()}>
          {busy ? <Spinner aria-hidden /> : <Play />} Run Now
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => update({ ...job, settings: { ...settings, enabled: !settings.enabled } })}
        >
          {settings.enabled ? (
            <>
              <Pause /> Pause
            </>
          ) : (
            <>
              <Play /> Resume
            </>
          )}
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">Local simulation</span>
      </div>
      {feedback && (
        <p role="status" className="text-xs text-muted-foreground">
          {feedback}
        </p>
      )}
      <Tabs
        key={job.id}
        value={tab}
        onValueChange={(next) => {
          setFeedback("");
          setTab(next);
        }}
        className="min-w-0 gap-4"
      >
        <TabsList
          aria-label="Job details"
          className="h-10 w-full justify-start gap-1 border-b px-0"
          variant="line"
        >
          <TabsTrigger className="flex-none px-1.5" value="overview" ref={overviewTab}>
            Overview
          </TabsTrigger>
          <TabsTrigger className="flex-none px-1.5" value="runs" ref={runsTab}>
            Runs{" "}
            <Badge size="sm" variant="outline">
              {runs.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger className="flex-none px-1.5" value="settings">
            Settings
          </TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="min-w-0">
          <Overview job={job} viewLog={() => showLog(runs[0].number)} />
        </TabsContent>
        <TabsContent value="runs" className="min-w-0">
          <RunHistory job={job} selected={selected} select={setSelected} onRetry={run} />
        </TabsContent>
        <TabsContent value="settings" forceMount className="min-w-0 data-[state=inactive]:hidden">
          <JobForm
            key={editKey}
            settings={settings}
            skipNext={job.skipNext}
            onSave={finishEdit}
            onCancel={() => finishEdit()}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function TechnicalCron({
  block,
  onClose,
  onSaved,
}: {
  block: BlockMeta;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  if (block.id === "sheet-13")
    return (
      <JobForm onCancel={onClose} onSave={(draft) => onSaved(draft.name + " created in preview")} />
    );
  return <JobDetail onClose={onClose} />;
}
