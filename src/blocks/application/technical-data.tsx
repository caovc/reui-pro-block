import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Columns3,
  Database,
  Ellipsis,
  FileText,
  KeyRound,
  LayoutGrid,
  LockKeyhole,
  Pause,
  Play,
  PlugZap,
  RefreshCw,
  Rows3,
  Search,
  Table2,
  Warehouse,
} from "lucide-react";
import { Bar, BarChart, XAxis, YAxis } from "recharts";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameFooter, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { BlockMeta } from "@/data/types";
import { STRATA_OWNERS, strataOwner } from "@/templates/workflow/strata-domain";
import {
  STRATA_SOURCE_PROVIDERS,
  searchStrataSourceProviders,
} from "@/templates/workflow/strata-source-providers";
import {
  setStrataSourceEnabled,
  strataSourceHealth,
  strataSourcesMetrics,
  syncStrataSources,
} from "@/templates/workflow/strata-sources-model";
import {
  authorization,
  changeDataset,
  configuration,
  configurationErrors,
  createConnections,
  editConnection,
  duplicateConnection,
  removeConnection,
  intervals,
  nextSync,
  sampleData,
  utc,
  type Configuration,
  type Connection,
  type Connections,
  type Dataset,
} from "./technical-data-model";
import { CopyValue, RecordNavigator } from "./technical-inspector";

const environments = ["Production", "Staging", "Sandbox"] as const;
const categories = {
  Databases: Database,
  Warehouses: Warehouse,
  Files: FileText,
  Apps: LayoutGrid,
};
const outcomes = ["Succeeded", "Slow", "Failed"] as const;
const tones = { Succeeded: "var(--success)", Slow: "var(--warning)", Failed: "var(--destructive)" };
const healthBadge = {
  Healthy: "success-light",
  Paused: "secondary",
  Failing: "destructive-light",
  Degraded: "warning-light",
} as const;

function ProviderIcon({ source }: { source: Connection }) {
  const Icon = categories[source.category];
  return (
    <IconTile variant="soft" className="text-info">
      <Icon />
    </IconTile>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="w-full min-w-0">
        <SelectValue className="min-w-0 truncate" />
      </SelectTrigger>
      <SelectContent position="popper">
        {options.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupInput
        aria-label={label}
        placeholder={label + "…"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </InputGroup>
  );
}

function CopyAction({ label, value }: { label: string; value: string }) {
  const [manual, setManual] = useState("");
  return (
    <>
      <CopyValue label={label} value={value} onCopyError={() => setManual(value)} />
      <Dialog
        open={!!manual}
        onOpenChange={(open) => {
          if (!open) setManual("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Copy manually</DialogTitle>
            <DialogDescription>
              Clipboard access is unavailable. Select and copy this text.
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label={label}
            readOnly
            value={manual}
            onFocus={(event) => event.target.select()}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

function SourceHeader({ source }: { source: Connection }) {
  const provider = STRATA_SOURCE_PROVIDERS.find((item) => item.name === source.provider);
  const linked = source.datasets.filter((dataset) => dataset.state !== "unlinked").length;
  const status = strataSourceHealth(source);
  return (
    <header className="space-y-3">
      <div className="flex items-center gap-3">
        <ProviderIcon source={source} />
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 text-base font-semibold wrap-anywhere">{source.name}</h3>
            <Badge variant={healthBadge[status]}>{status}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>
              {source.provider} {provider?.technology}
            </span>
            <Badge variant="outline" size="sm">
              {source.environment}
            </Badge>
            <span>
              {linked} of {source.datasets.length} datasets linked
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

type DatasetUpdate = Parameters<typeof changeDataset>[2];
type UpdateTable = (dataset: Dataset, change: DatasetUpdate) => void;

function DatasetSample({ dataset, update }: { dataset: Dataset; update: UpdateTable }) {
  const [mode, setMode] = useState("Rows");
  const [masked, setMasked] = useState(true);
  const [draw, setDraw] = useState(0);
  const [sampling, setSampling] = useState(false);
  const sample = sampleData(dataset, draw, masked);
  const hasPII = sample.columns.some((column) => column.private);
  useEffect(() => {
    if (!sampling) return;
    const timer = window.setTimeout(() => {
      setDraw((value) => value + 1);
      setSampling(false);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [sampling]);

  if (dataset.state === "unlinked") {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Table2 />
          </EmptyMedia>
          <EmptyTitle>Dataset unlinked</EmptyTitle>
          <EmptyDescription>Link this table to preview its sample and schema.</EmptyDescription>
        </EmptyHeader>
        <Button type="button" onClick={() => update(dataset, { linked: true })}>
          Link dataset
        </Button>
      </Empty>
    );
  }
  return (
    <>
      {dataset.state === "drifted" && (
        <Alert variant="warning">
          <AlertTriangle />
          <AlertTitle>Upstream schema changed</AlertTitle>
          <AlertDescription>
            New column <code>{dataset.upstream}</code>
          </AlertDescription>
          <AlertAction>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => update(dataset, { accepted: true })}
            >
              Accept
            </Button>
          </AlertAction>
        </Alert>
      )}
      {!masked && (
        <Alert variant="warning">
          <LockKeyhole />
          <AlertTitle>PII is visible</AlertTitle>
          <AlertDescription>
            These sample addresses are fictional. A production workspace would audit this access.
          </AlertDescription>
        </Alert>
      )}
      <Frame spacing="sm" className="min-w-0">
        <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
          <ToggleGroup
            type="single"
            aria-label="Sample view"
            value={mode}
            onValueChange={(value) => {
              if (value) setMode(value);
            }}
            variant="outline"
            spacing={0}
            size="sm"
          >
            <ToggleGroupItem value="Rows" aria-label="Rows">
              <Rows3 /> Rows
            </ToggleGroupItem>
            <ToggleGroupItem value="Schema" aria-label="Schema">
              <Columns3 /> Schema
            </ToggleGroupItem>
          </ToggleGroup>
          <div className="flex flex-wrap items-center gap-1">
            {hasPII && (
              <label className="mr-2 flex cursor-pointer items-center gap-2 text-xs font-medium">
                <Switch aria-label="Mask PII" checked={masked} onCheckedChange={setMasked} />
                Mask PII
              </label>
            )}
            <CopyAction label="Copy preview query" value={sample.query} />
            <Button
              type="button"
              aria-label="Draw a new sample"
              title="Draw a new sample"
              size="icon-sm"
              variant="ghost"
              disabled={sampling}
              onClick={() => {
                setMode("Rows");
                setSampling(true);
              }}
            >
              {sampling ? <Spinner /> : <RefreshCw />}
            </Button>
          </div>
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          {mode === "Rows" ? (
            <Table
              aria-label="Sample rows"
              aria-busy={sampling}
              className="font-mono text-xs [&_td]:px-3 [&_th]:px-3"
            >
              <TableHeader>
                <TableRow>
                  {sample.columns.map(({ field, private: sensitive }) => (
                    <TableHead key={field}>
                      {sensitive && <LockKeyhole className="mr-1.5 inline size-3" />}
                      {field}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {sample.rows.map((row) => (
                  <TableRow key={row[0]}>
                    {row.map((value, index) => (
                      <TableCell key={sample.columns[index].field}>{value}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Table aria-label="Dataset schema" className="text-xs [&_td]:px-3 [&_th]:px-3">
              <TableHeader>
                <TableRow>
                  <TableHead>Column</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sample.columns.map((column) => (
                  <TableRow key={column.field}>
                    <TableCell>
                      <code>{column.field}</code>
                    </TableCell>
                    <TableCell>{column.type}</TableCell>
                    <TableCell>
                      {column.private ? (
                        <Badge variant="info-light">PII</Badge>
                      ) : column.field === "id" ? (
                        "Primary key"
                      ) : (
                        "—"
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </FramePanel>
        <FrameFooter className="text-xs text-muted-foreground" aria-live="polite">
          {mode === "Rows"
            ? `${sample.rows.length} sample rows · Draw ${draw + 1}`
            : `${sample.columns.length} columns`}
        </FrameFooter>
      </Frame>
    </>
  );
}

function DatasetPreview({
  source,
  selected,
  select,
  update,
}: {
  source: Connection;
  selected: string;
  select: (id: string) => void;
  update: UpdateTable;
}) {
  const dataset = source.datasets.find((row) => row.id === selected) ?? source.datasets[0];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      <Choice
        label="Dataset to preview"
        value={dataset.id}
        options={source.datasets.map((row) => ({ value: row.id, label: row.name }))}
        onChange={select}
      />
      <DatasetSample
        key={dataset.state === "unlinked" ? "unlinked" : dataset.id}
        dataset={dataset}
        update={update}
      />
    </div>
  );
}
function DatasetLinks({
  source,
  update,
  preview,
  refreshed,
  refresh,
}: {
  refreshed: boolean;
  refresh: () => void;
  source: Connection;
  update: UpdateTable;
  preview: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const datasets = source.datasets.filter((dataset) => {
    const matches = dataset.name.toLowerCase().includes(search.toLowerCase().trim());
    const linked = dataset.state !== "unlinked";
    return matches && (filter === "All" || linked === (filter === "Linked"));
  });
  const changed = source.datasets.filter((dataset) => dataset.state === "drifted").length;
  return (
    <section className="grid min-w-0 grid-cols-1 gap-3" aria-label="Linked datasets">
      <SearchBox label="Search datasets" value={search} onChange={setSearch} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ToggleGroup
          aria-label="Filter datasets"
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={filter}
          onValueChange={(value) => {
            if (value) setFilter(value);
          }}
        >
          {["All", "Linked", "Unlinked"].map((name) => (
            <ToggleGroupItem key={name} aria-label={name} value={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button type="button" variant="outline" size="sm" onClick={refresh}>
          <RefreshCw /> Refresh Schema
        </Button>
      </div>
      {refreshed && (
        <p role="status" className="text-xs text-muted-foreground">
          Checked {source.datasets.length} datasets · {changed} pending changes
        </p>
      )}
      {datasets.length ? (
        <Frame stacked spacing="sm">
          {datasets.map((dataset) => (
            <FramePanel key={dataset.id} className="flex items-center justify-between gap-2">
              <div className="grid min-w-0 gap-1">
                <code className="text-sm font-medium wrap-anywhere">{dataset.name}</code>
                {dataset.state === "drifted" ? (
                  <Badge variant="warning-light">Schema drift</Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {dataset.state === "unlinked" ? "Unlinked" : "Linked"}
                  </span>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Preview ${dataset.name}`}
                  title="Preview"
                  onClick={() => preview(dataset.id)}
                >
                  <Table2 />
                </Button>
                <Switch
                  checked={dataset.state !== "unlinked"}
                  aria-label={`Link ${dataset.name}`}
                  onCheckedChange={(linked) => update(dataset, { linked })}
                />
              </div>
            </FramePanel>
          ))}
        </Frame>
      ) : (
        <p className="py-4 text-center text-sm text-muted-foreground" role="status">
          No matching datasets
        </p>
      )}
    </section>
  );
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[minmax(5.5rem,33%)_1fr] gap-x-3 gap-y-2 text-sm">
      {items.map(([key, value]) => (
        <div key={key} className="contents">
          <dt className="text-muted-foreground">{key}</dt>
          <dd className="min-w-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Overview({
  source,
  ledger,
  rotate,
  showDatasets,
}: {
  source: Connection;
  ledger: Connections;
  rotate: () => void;
  showDatasets: () => void;
}) {
  const runs = ledger.runs
    .filter((run) => run.sourceId === source.id)
    .reverse()
    .sort((a, b) => b.atMs - a.atMs);
  const metrics = strataSourcesMetrics({ ...ledger, sources: [source], runs });
  const series = metrics.hours.map((hour) => ({
    label: hour.label,
    Succeeded: hour.counts[0],
    Slow: hour.counts[1],
    Failed: hour.counts[2],
  }));
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <Frame spacing="sm">
        <FrameHeader className="gap-2">
          <FrameTitle>Last 24 Hours</FrameTitle>
          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
            {outcomes.map((outcome) => (
              <span key={outcome} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ backgroundColor: tones[outcome] }} />
                {outcome}
              </span>
            ))}
          </div>
        </FrameHeader>
        <FramePanel className="px-1">
          <ChartContainer
            aria-label="Sync runs by hour"
            className="h-36 w-full"
            config={{
              Succeeded: { color: tones.Succeeded },
              Slow: { color: tones.Slow },
              Failed: { color: tones.Failed },
            }}
          >
            <BarChart data={series} margin={{ right: 8, top: 4 }}>
              <XAxis dataKey="label" axisLine={false} tickLine={false} minTickGap={16} />
              <YAxis allowDecimals={false} width={24} axisLine={false} tickLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              {outcomes.map((name) => (
                <Bar
                  key={name}
                  stackId="status"
                  dataKey={name}
                  fill={tones[name]}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ChartContainer>
        </FramePanel>
        <FrameFooter className="text-xs text-muted-foreground">
          {metrics.totalRuns} runs · {metrics.rows.toLocaleString("en-US")} rows synced
        </FrameFooter>
      </Frame>
      <section className="grid gap-2">
        <h4 className="text-sm font-medium">Sync</h4>
        <Facts
          items={[
            ["Frequency", source.cadence],
            ["Last attempt", runs.length ? utc(source.lastAttemptMs) : "No runs yet"],
            ["Next sync", nextSync(source)],
            [
              "Datasets",
              <Button
                key="linked"
                type="button"
                variant="link"
                className="h-auto px-0"
                onClick={showDatasets}
              >
                {metrics.linked} of {metrics.totalDatasets} linked
              </Button>,
            ],
          ]}
        />
      </section>
      <section className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-medium">Connection</h4>
          <Button type="button" size="sm" variant="outline" onClick={rotate}>
            <KeyRound /> Rotate
          </Button>
        </div>
        <Facts
          items={[
            [
              "Endpoint",
              <code key="endpoint" className="text-xs">
                {source.endpoint}
              </code>,
            ],
            ["Environment", source.environment],
            [
              authorization(source),
              <code key="credential" className="text-xs">
                ••••{(4187 + (source.rotation ?? 0)).toString().slice(-4)}
              </code>,
            ],
            ["Owner", strataOwner(source.ownerId)?.name],
            ["Failure alerts", source.alertOnFailure === false ? "Off" : "On"],
          ]}
        />
      </section>
      <section className="grid min-w-0 gap-2">
        <h4 className="text-sm font-medium">Recent Runs</h4>
        <ul className="divide-y text-sm">
          {runs.slice(0, 8).map((run) => (
            <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2" key={run.id}>
              <span className="text-xs tabular-nums">{utc(run.atMs)}</span>
              <Badge
                variant={
                  run.outcome === "Failed"
                    ? "destructive-light"
                    : run.outcome === "Slow"
                      ? "warning-light"
                      : "success-light"
                }
              >
                {run.outcome}
              </Badge>
              <span className="ml-auto tabular-nums">{run.rows.toLocaleString("en-US")} rows</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ConfigurationFields({
  source,
  draft,
  edit,
  errors,
  children,
}: {
  source: Connection;
  draft: Configuration;
  edit: (change: Partial<Configuration>) => void;
  errors: ReturnType<typeof configurationErrors>;
  children?: ReactNode;
}) {
  const prefix = useId();
  const cadences = Object.keys(intervals).filter(
    (name) => name !== "Streaming" || source.provider === "Redis",
  );
  return (
    <div className="grid min-w-0 gap-4">
      <Field>
        <FieldLabel htmlFor={prefix + "-name"}>Name</FieldLabel>
        <Input
          id={prefix + "-name"}
          value={draft.name}
          placeholder="Production analytics"
          onChange={(event) => edit({ name: event.target.value })}
          maxLength={80}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? prefix + "-name-error" : undefined}
        />
        <FieldError id={prefix + "-name-error"}>{errors.name}</FieldError>
      </Field>
      <Field>
        <FieldLabel>Environment</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={draft.environment}
          aria-label="Environment"
          className="grid w-full grid-cols-3"
          onValueChange={(value) => {
            const environment = environments.find((item) => item === value);
            if (environment) edit({ environment });
          }}
        >
          {environments.map((name) => (
            <ToggleGroupItem value={name} className="min-w-0 px-1 text-xs" key={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      {source.category === "Databases" && (
        <Field>
          <FieldLabel htmlFor={prefix + "-host"}>Host</FieldLabel>
          <Input
            id={prefix + "-host"}
            value={draft.endpoint}
            placeholder={source.endpoint}
            autoComplete="off"
            onChange={(event) => edit({ endpoint: event.target.value })}
            aria-invalid={!!errors.endpoint}
            aria-describedby={errors.endpoint ? prefix + "-host-error" : undefined}
          />
          <FieldError id={prefix + "-host-error"}>{errors.endpoint}</FieldError>
        </Field>
      )}
      {children}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Frequency</FieldLabel>
          <Choice
            label="Frequency"
            options={cadences.map((name) => ({ value: name, label: name }))}
            value={draft.cadence}
            onChange={(cadence) => edit({ cadence })}
          />
        </Field>
        <Field>
          <FieldLabel>Owner</FieldLabel>
          <Choice
            label="Owner"
            value={draft.ownerId}
            options={STRATA_OWNERS.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={(ownerId) => edit({ ownerId })}
          />
        </Field>
      </div>
      <label className="flex items-center justify-between gap-3 text-sm">
        Alert on failure
        <Switch
          checked={draft.alertOnFailure}
          aria-label="Alert on failure"
          onCheckedChange={(alertOnFailure) => edit({ alertOnFailure })}
        />
      </label>
    </div>
  );
}

type Result = "passed" | "failed" | "idle";

function ConnectionTest({
  source,
  result,
  run,
  disabled,
}: {
  source: Connection;
  result: Result;
  run: () => void;
  disabled: boolean;
}) {
  return (
    <Frame spacing="sm">
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <FrameTitle>Connection Test</FrameTitle>
        <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={run}>
          <PlugZap /> Test Connection
        </Button>
      </FrameHeader>
      <FramePanel>
        <ul className="grid gap-2 text-sm">
          {[`Reach ${source.provider}`, "Authenticate", "Read datasets"].map((name, index) => {
            const skipped = result === "idle" || (result === "failed" && index === 2);
            const failed = result === "failed" && index === 1;
            return (
              <li key={name} className="flex items-center justify-between gap-2">
                {name}
                {skipped ? (
                  <span className="text-xs text-muted-foreground">Not run</span>
                ) : failed ? (
                  <Badge variant="destructive-light">Failed</Badge>
                ) : (
                  <Badge variant="success-light">Passed</Badge>
                )}
              </li>
            );
          })}
        </ul>
      </FramePanel>
      <FrameFooter role="status" className="text-xs text-muted-foreground">
        {result === "idle"
          ? "Local demo checks only"
          : result === "passed"
            ? "Connection verified"
            : "Authentication failed"}
      </FrameFooter>
    </Frame>
  );
}

function ConnectionSettings({
  source,
  sources,
  save,
}: {
  source: Connection;
  sources: Connection[];
  save: (draft: Configuration) => void;
}) {
  const [draft, setDraft] = useState(() => configuration(source));
  const [checked, setChecked] = useState<Result>("idle");
  const [saved, setSaved] = useState(false);
  const errors = configurationErrors(source, draft, sources, false);
  const edit = (patch: Partial<Configuration>) => {
    setChecked("idle");
    setSaved(false);
    setDraft({ ...draft, ...patch });
  };
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (errors.name || errors.endpoint) return;
        const values = { ...draft, name: draft.name.trim(), endpoint: draft.endpoint.trim() };
        save(values);
        setDraft(values);
        setSaved(true);
      }}
    >
      <ConfigurationFields source={source} draft={draft} errors={errors} edit={edit} />
      <ConnectionTest
        source={source}
        disabled={!!errors.name || !!errors.endpoint}
        result={checked}
        run={() => setChecked(source.connectorHealth === "Failing" ? "failed" : "passed")}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {saved && (
          <span role="status" className="mr-auto text-sm text-muted-foreground">
            Settings saved
          </span>
        )}
        <Button type="button" variant="outline" onClick={() => edit(configuration(source))}>
          Discard
        </Button>
        <Button type="submit">Save Changes</Button>
      </div>
    </form>
  );
}
type EditSource = (update: (source: Connection) => Connection) => void;
type Change = { dataset: Dataset; previous: DatasetUpdate; message: string };

function ConnectionDetail({
  ledger,
  source,
  standalone,
  edit,
  sync,
  toggle,
  duplicate,
  remove,
}: {
  ledger: Connections;
  source: Connection;
  standalone: boolean;
  edit: EditSource;
  sync: () => void;
  toggle: () => void;
  duplicate: () => void;
  remove: () => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [dialog, setDialog] = useState<"rotate" | "delete" | null>(null);
  const [refreshed, setRefreshed] = useState(false);
  const [message, setMessage] = useState("");
  const [undo, setUndo] = useState<Change | null>(null);
  const [selected, setSelected] = useState(() => {
    const charges = standalone && source.datasets.find((table) => table.name === "charges");
    return charges ? charges.id : source.datasets[0].id;
  });
  const update: UpdateTable = (dataset, change) => {
    edit((current) => changeDataset(current, dataset.id, change));
    const previous =
      "linked" in change
        ? { linked: dataset.state !== "unlinked" }
        : { accepted: !!dataset.accepted };
    const verb = "linked" in change ? (change.linked ? "Linked" : "Unlinked") : "Updated";
    setUndo({ dataset, previous, message: `${verb} ${dataset.name}` });
  };
  const notice = undo && (
    <div role="status" className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="min-w-0 wrap-anywhere">{undo.message}</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          edit((current) => changeDataset(current, undo.dataset.id, undo.previous));
          setUndo(null);
        }}
      >
        Undo
      </Button>
    </div>
  );
  const preview = (
    <DatasetPreview
      source={source}
      selected={selected}
      select={(id) => {
        setSelected(id);
        setUndo(null);
      }}
      update={update}
    />
  );
  if (standalone) {
    return (
      <>
        {notice}
        {preview}
      </>
    );
  }
  const refresh = () => {
    setTab("Datasets");
    setRefreshed(true);
  };
  const needsRotation = source.connectorHealth === "Failing" || source.tokenExpiring;
  const canSync =
    source.syncEnabled && source.datasets.some((dataset) => dataset.state !== "unlinked");
  const deleting = dialog === "delete";
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canSync}
          onClick={() => {
            sync();
            setMessage(
              source.connectorHealth === "Failing"
                ? "Sync failed. Check the saved credential."
                : "Sync complete",
            );
          }}
        >
          <RefreshCw /> Sync Now
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            toggle();
            setMessage("");
          }}
        >
          {source.syncEnabled ? (
            <>
              <Pause /> Pause
            </>
          ) : (
            <>
              <Play /> Resume
            </>
          )}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={() => setTab("Preview")}>
          <Table2 /> Preview
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="More connection actions"
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setDialog("rotate")}>
              Rotate Credential
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={refresh}>Refresh Schema</DropdownMenuItem>
            <DropdownMenuItem onSelect={duplicate}>Duplicate</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => setDialog("delete")}>
              Delete Connection
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {message && (
        <p role="status" className="text-xs text-muted-foreground">
          {message}
        </p>
      )}
      {needsRotation && (
        <Alert variant={source.tokenExpiring ? "warning" : "destructive"}>
          <AlertTriangle />
          <AlertTitle>
            {source.tokenExpiring ? "Token expires soon" : "Credential rejected"}
          </AlertTitle>
          <AlertDescription>Rotate the demo credential to restore access.</AlertDescription>
          <AlertAction>
            <Button type="button" size="sm" variant="outline" onClick={() => setDialog("rotate")}>
              Rotate Credential
            </Button>
          </AlertAction>
        </Alert>
      )}
      <Tabs className="min-w-0 gap-4" value={tab} onValueChange={(value) => setTab(String(value))}>
        <div className="min-w-0 overflow-x-auto border-b">
          <TabsList
            aria-label="Connection details"
            variant="line"
            className="min-w-full max-sm:gap-0 max-sm:px-0"
          >
            {["Overview", "Datasets", "Preview", "Settings"].map((name) => (
              <TabsTrigger
                value={name}
                key={name}
                aria-label={name}
                className="px-1 text-xs sm:px-2 sm:text-sm"
              >
                {name}
                {name === "Datasets" && (
                  <Badge size="sm" variant="outline" className="max-sm:hidden">
                    {source.datasets.length}
                  </Badge>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        {(tab === "Datasets" || tab === "Preview") && notice}
        <TabsContent value="Overview">
          <Overview
            source={source}
            ledger={ledger}
            rotate={() => setDialog("rotate")}
            showDatasets={() => setTab("Datasets")}
          />
        </TabsContent>
        <TabsContent value="Datasets">
          <DatasetLinks
            source={source}
            update={update}
            refreshed={refreshed}
            refresh={refresh}
            preview={(id) => {
              setSelected(id);
              setTab("Preview");
            }}
          />
        </TabsContent>
        <TabsContent value="Preview">{preview}</TabsContent>
        <TabsContent value="Settings">
          <ConnectionSettings
            source={source}
            sources={ledger.sources}
            save={(draft) => edit((item) => ({ ...item, ...draft }))}
          />
        </TabsContent>
      </Tabs>
      <Dialog
        open={!!dialog}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{deleting ? "Delete Connection" : "Rotate credential"}</DialogTitle>
            <DialogDescription className="wrap-anywhere">
              {deleting
                ? `Remove ${source.name} and its local run history?`
                : `Replace the demo credential for ${source.name} with a new local sample?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={deleting ? "destructive" : "default"}
              onClick={() => {
                if (deleting) {
                  remove();
                } else {
                  edit((item) => ({
                    ...item,
                    rotation: (item.rotation ?? 0) + 1,
                    tokenExpiring: false,
                    connectorHealth:
                      item.connectorHealth === "Failing" ? "Healthy" : item.connectorHealth,
                  }));
                  setMessage("Demo credential rotated");
                }
                setDialog(null);
              }}
            >
              {deleting ? "Delete Connection" : "Rotate credential"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function TechnicalData({
  block,
  onClose,
}: {
  block: BlockMeta;
  onClose: () => void;
}) {
  const [ledger, setLedger] = useState(createConnections);
  const standalone = block.id === "sheet-24";
  const [index, setIndex] = useState(() =>
    ledger.sources.findIndex((item) => item.id === (standalone ? "stripe-live" : "checkout-db")),
  );
  const source = ledger.sources[index];
  if (block.id === "sheet-23") return <NewConnection sources={ledger.sources} close={onClose} />;
  if (!source)
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No connections</EmptyTitle>
        </EmptyHeader>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setLedger(createConnections());
            setIndex(1);
          }}
        >
          Restore demo connections
        </Button>
      </Empty>
    );
  const code = source.code ?? source.id;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {standalone ? (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <code>{code}</code>
          <CopyValue label="Copy connection ID" value={code} />
        </div>
      ) : (
        <RecordNavigator
          kind="connection"
          id={code}
          index={index}
          count={ledger.sources.length}
          onSelect={setIndex}
        />
      )}
      <SourceHeader source={source} />
      <ConnectionDetail
        key={source.id}
        ledger={ledger}
        source={source}
        standalone={standalone}
        edit={(update) => setLedger((current) => editConnection(current, source.id, update))}
        sync={() => setLedger((current) => syncStrataSources(current, [source.id]))}
        toggle={() =>
          setLedger((current) => setStrataSourceEnabled(current, source.id, !source.syncEnabled))
        }
        duplicate={() => {
          setLedger((current) => duplicateConnection(current, source));
          setIndex(ledger.sources.length);
        }}
        remove={() => {
          setLedger((current) => removeConnection(current, source.id));
          setIndex(Math.max(0, Math.min(index, ledger.sources.length - 2)));
        }}
      />
    </div>
  );
}
function IntegrationCatalog({
  sources,
  selected,
  choose,
}: {
  sources: Connection[];
  selected?: Connection;
  choose: (source: Connection | undefined) => void;
}) {
  const [search, setSearch] = useState("");
  const options = searchStrataSourceProviders(search);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <SearchBox
        label="Search integrations"
        value={search}
        onChange={(value) => {
          setSearch(value);
          if (
            selected &&
            !searchStrataSourceProviders(value).some(
              (provider) => provider.name === selected.provider,
            )
          )
            choose(undefined);
        }}
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((provider) => {
          const source = sources.find((record) => record.provider === provider.name);
          if (!source) return null;
          return (
            <Item
              size="xs"
              key={provider.id}
              variant="outline"
              asChild
              className="min-w-0 flex-nowrap text-left hover:bg-muted/60 aria-pressed:border-primary aria-pressed:bg-muted max-[390px]:flex-col max-[390px]:items-start"
            >
              <button
                type="button"
                aria-label={provider.name}
                aria-pressed={source.id === selected?.id}
                onClick={() => choose(source)}
              >
                <ProviderIcon source={source} />
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full text-sm wrap-anywhere">
                    {provider.name}
                  </ItemTitle>
                  <ItemDescription className="text-xs wrap-anywhere">
                    {provider.technology}
                  </ItemDescription>
                </ItemContent>
              </button>
            </Item>
          );
        })}
      </div>
      {!options.length && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          No matching integrations
        </p>
      )}
    </div>
  );
}

function DatasetPicker({
  source,
  selected,
  change,
}: {
  source: Connection;
  selected: string[];
  change: (ids: string[]) => void;
}) {
  const all = source.datasets.map(({ id }) => id);
  return (
    <Frame stacked spacing="sm">
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <FrameTitle>
          {selected.length} of {all.length} selected
        </FrameTitle>
        <div className="flex gap-2">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={selected.length === all.length}
            onClick={() => change(all)}
          >
            Select all
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={!selected.length}
            onClick={() => change([])}
          >
            Clear all
          </Button>
        </div>
      </FrameHeader>
      {source.datasets.map(({ id, name }) => (
        <FramePanel key={id}>
          <label className="flex cursor-pointer items-center gap-3">
            <Checkbox
              aria-label={name}
              checked={selected.includes(id)}
              onCheckedChange={(checked) =>
                change(checked ? [...selected, id] : selected.filter((key) => key !== id))
              }
            />
            <code className="min-w-0 text-sm wrap-anywhere">{name}</code>
          </label>
        </FramePanel>
      ))}
    </Frame>
  );
}

function NewConnection({ sources, close }: { sources: Connection[]; close: () => void }) {
  const [step, setStep] = useState(1);
  const [source, setSource] = useState<Connection>();
  const [draft, setDraft] = useState<Configuration>();
  const [access, setAccess] = useState(false);
  const [tested, setTested] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [complete, setComplete] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const secretId = useId();

  function choose(record: Connection | undefined) {
    if (source === record) return;
    setSource(record);
    setDraft(
      record
        ? {
            ...configuration(record),
            name: "",
            endpoint: record.category === "Databases" ? "" : record.endpoint,
          }
        : undefined,
    );
    setAccess(false);
    setTested(false);
    setSelected(
      record?.datasets
        .filter((dataset) => dataset.state !== "unlinked")
        .map((dataset) => dataset.id) ?? [],
    );
  }

  const errors = source && draft ? configurationErrors(source, draft, sources, true) : {};
  const auth = source && authorization(source);
  const canTest = !!source && !errors.name && !errors.endpoint && access;
  const canContinue = step === 1 ? !!source : step === 2 ? tested : tested && selected.length > 0;
  function go(next: number) {
    if ((next === 2 && !source) || (next === 3 && !tested)) return;
    setStep(next);
    requestAnimationFrame(() => panel.current?.focus());
  }

  if (complete && source && draft) {
    return (
      <div className="grid gap-4">
        <Alert variant="success" role="status">
          <Check />
          <AlertTitle>Connection created</AlertTitle>
          <AlertDescription>Started a local demo sync with {source.provider}.</AlertDescription>
        </Alert>
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle className="wrap-anywhere">{draft.name.trim()}</FrameTitle>
          </FrameHeader>
          <FramePanel>
            <Facts
              items={[
                ["Environment", draft.environment],
                ["Frequency", draft.cadence],
                ["Owner", strataOwner(draft.ownerId)?.name],
                [
                  "Datasets",
                  <ul key="selected">
                    {source.datasets
                      .filter(({ id }) => selected.includes(id))
                      .map(({ id, name }) => (
                        <li key={id}>{name}</li>
                      ))}
                  </ul>,
                ],
              ]}
            />
          </FramePanel>
        </Frame>
        <Button type="button" className="justify-self-end" onClick={close}>
          Done
        </Button>
      </div>
    );
  }
  return (
    <div className="flex min-h-full min-w-0 flex-col gap-5">
      <Stepper
        aria-label="Connection steps"
        value={step}
        onValueChange={go}
        indicators={{ completed: <Check className="size-3.5" /> }}
      >
        <StepperNav>
          {["Source", "Configure", "Datasets"].map((name, index) => (
            <StepperItem
              key={name}
              step={index + 1}
              disabled={index === 1 ? !source : index === 2 && !tested}
            >
              <StepperTrigger
                type="button"
                aria-label={name}
                className="gap-1.5 max-[390px]:flex-col"
              >
                <StepperIndicator>{index + 1}</StepperIndicator>
                <StepperTitle className="max-sm:text-xs">{name}</StepperTitle>
              </StepperTrigger>
              {index !== 2 && <StepperSeparator className="mx-2" />}
            </StepperItem>
          ))}
        </StepperNav>
      </Stepper>
      <div
        ref={panel}
        role="tabpanel"
        tabIndex={-1}
        className="min-w-0 outline-none"
        id={`stepper-panel-${step}`}
        aria-labelledby={`stepper-tab-${step}`}
      >
        {step === 1 && <IntegrationCatalog sources={sources} selected={source} choose={choose} />}
        {source && draft && (
          <div hidden={step !== 2} key={source.id}>
            <div className="grid min-w-0 gap-4">
              <div className="flex items-center gap-2">
                <ProviderIcon source={source} />
                <div>
                  <p className="text-sm font-medium">{source.provider}</p>
                  <p className="text-xs text-muted-foreground">{source.category}</p>
                </div>
              </div>
              <ConfigurationFields
                source={source}
                draft={draft}
                edit={(fields) => {
                  setDraft({ ...draft, ...fields });
                  setTested(false);
                }}
                errors={{
                  name: draft.name ? errors.name : undefined,
                  endpoint: draft.endpoint ? errors.endpoint : undefined,
                }}
              >
                {auth === "OAuth" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setAccess(!access);
                        setTested(false);
                      }}
                    >
                      <KeyRound />
                      {access ? "Revoke demo access" : `Authorize ${source.provider}`}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {access ? "Demo access granted" : "Simulated authorization"}
                    </span>
                  </div>
                ) : (
                  <Field>
                    <FieldLabel htmlFor={secretId}>{auth}</FieldLabel>
                    <Input
                      id={secretId}
                      autoComplete="new-password"
                      type="password"
                      placeholder="Use a demo value only"
                      onChange={(event) => {
                        setAccess(!!event.target.value.trim());
                        setTested(false);
                      }}
                    />
                  </Field>
                )}
              </ConfigurationFields>
              <ConnectionTest
                source={source}
                run={() => setTested(true)}
                result={tested ? "passed" : "idle"}
                disabled={!canTest}
              />
            </div>
          </div>
        )}
        {step === 3 && source && (
          <DatasetPicker source={source} selected={selected} change={setSelected} />
        )}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t pt-3">
        <span role="status" className="mr-auto text-xs text-muted-foreground max-sm:basis-full">
          {step === 1
            ? source
              ? source.provider
              : "Pick an integration to continue"
            : step === 2
              ? tested
                ? "Ready to choose datasets"
                : "Pass the connection test to continue"
              : `${selected.length} selected`}
        </span>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={step === 1 ? close : () => go(step - 1)}>
            {step === 1 ? (
              "Cancel"
            ) : (
              <>
                <ArrowLeft /> Back
              </>
            )}
          </Button>
          <Button
            type="button"
            disabled={!canContinue}
            onClick={() => (step === 3 ? setComplete(true) : go(step + 1))}
          >
            {step === 3 ? (
              "Create Connection"
            ) : (
              <>
                Continue <ArrowRight />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
