import { useState, useEffect } from "react";
import { Table2, AlertTriangle, LockKeyhole, Rows3, Columns3, RefreshCw } from "lucide-react";
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameFooter } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { changeDataset, type Dataset, sampleData, type Connection } from "./technical-data-model";
import { CopyAction, Choice, SearchBox } from "./technical-data-fields";

export type DatasetUpdate = Parameters<typeof changeDataset>[2];
export type UpdateTable = (dataset: Dataset, change: DatasetUpdate) => void;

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

export function DatasetPreview({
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
export function DatasetLinks({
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
