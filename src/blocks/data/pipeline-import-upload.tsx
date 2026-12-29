import { CircleAlert, FileText, Upload, X } from "lucide-react";
import { formatBytes } from "@/hooks/use-file-upload";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { objects, type ImportObject } from "./pipeline-import-model";
import type { ImportSources, Source } from "./pipeline-import-sources";

export function ImportSelect<T extends string>({
  label,
  value,
  options,
  hint,
  change,
}: {
  label: string;
  value: T;
  options: readonly T[];
  hint: (option: T) => string;
  change: (option: T) => void;
}) {
  return (
    <Select
      value={value}
      onValueChange={(next) => {
        const item = options.find((v) => v === next);
        if (item) change(item);
      }}
    >
      <SelectTrigger aria-label={label} className="w-full">
        <SelectValue>{value}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" className="reui-reference">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem value={option} key={option} textValue={option}>
              <span className="grid gap-1">
                <span className="font-medium">{option}</span>
                <span className="text-xs text-muted-foreground">{hint(option)}</span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function SourceRow({
  source,
  header,
  remove,
}: {
  source: Source;
  header: boolean;
  remove: () => void;
}) {
  const { name, size, records, kind, pending, error } = source;
  const count = records ? records.length - Number(header) : 0;
  return (
    <li className="flex min-w-0 flex-wrap items-center gap-2 rounded-[0.625rem] border p-3 text-sm">
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <FileText aria-hidden className="mt-0.5 size-4 shrink-0" />
        <div className="min-w-0 space-y-1">
          <p className="truncate font-medium" title={name}>
            {name}
          </p>
          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-muted-foreground">
            {kind}
            <span aria-hidden className="text-muted-foreground/40">
              •
            </span>
            {formatBytes(size)}
            {count > 0 && (
              <>
                <span aria-hidden className="text-muted-foreground/40">
                  •
                </span>
                {count.toLocaleString("en-US")} {count === 1 ? "row" : "rows"}
              </>
            )}
          </p>
        </div>
      </div>
      <Badge variant={pending ? "secondary" : error ? "destructive-light" : "success-light"}>
        {pending ? "Reading" : error ? "Error" : "Ready"}
      </Badge>
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        aria-label={"Remove " + name}
        onClick={remove}
      >
        <X />
      </Button>
      {error && (
        <p className="w-full text-xs text-destructive [overflow-wrap:anywhere]" role="alert">
          {error}
        </p>
      )}
    </li>
  );
}

export function ImportUpload({
  files,
  target,
  choose,
  header,
  toggle,
  error,
}: {
  files: ImportSources;
  target: ImportObject;
  choose: (target: ImportObject) => void;
  header: boolean;
  toggle: (checked: boolean) => void;
  error: string;
}) {
  const { actions, sources } = files;
  return (
    <div className="grid min-w-0 gap-5">
      <Field>
        <FieldLabel htmlFor="source-files">
          Source Files
          <span aria-hidden className="text-destructive">
            *
          </span>
        </FieldLabel>
        <input
          {...actions.getInputProps()}
          className="sr-only"
          id="source-files"
          aria-label="Source files"
          tabIndex={-1}
        />
        <button
          type="button"
          className={cn(
            "grid min-w-0 justify-items-center gap-1 rounded-xl border border-dashed px-5 py-8 text-sm text-muted-foreground outline-none hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring",
            files.isDragging && "border-primary bg-muted/70",
          )}
          onClick={actions.openFileDialog}
          onDragEnter={actions.handleDragEnter}
          onDragOver={actions.handleDragOver}
          onDragLeave={actions.handleDragLeave}
          onDrop={actions.handleDrop}
        >
          <Upload className="mb-1.5 size-4" />
          <span className="font-medium text-foreground">Drop Files</span>
          <span>Browse or drag files here.</span>
          <span>CSV, Excel, PDF, PNG, or JPG. Max 10MB each.</span>
        </button>
      </Field>
      {!!sources.length && (
        <ul aria-label="Selected files" className="grid min-w-0 grid-cols-1 gap-2.5">
          {sources.map((source) => (
            <SourceRow
              key={source.id}
              source={source}
              header={header}
              remove={() => files.remove(source.id)}
            />
          ))}
        </ul>
      )}
      {!!files.errors.length && (
        <Alert variant="destructive" className="min-w-0 [overflow-wrap:anywhere]">
          <AlertTitle>File not accepted</AlertTitle>
          <AlertDescription>{files.errors.join(" ")}</AlertDescription>
          <Button type="button" size="sm" variant="outline" onClick={actions.clearErrors}>
            Dismiss
          </Button>
        </Alert>
      )}
      {error && !sources.some((s) => s.error) && (
        <Alert variant="warning">
          <CircleAlert />
          <AlertTitle>Check source files</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!files.example && (
        <p className="text-xs text-muted-foreground">
          Only CSV and .xlsx rows are read, in this tab. Images and PDFs are listed as attachments.
        </p>
      )}
      <Field>
        <FieldLabel>Import into</FieldLabel>
        <ImportSelect
          label="Import into"
          options={objects}
          value={target}
          change={choose}
          hint={(entry) =>
            entry === "Contacts"
              ? "Leads and people in the lifecycle."
              : "Open pipeline by account and stage."
          }
        />
      </Field>
      <div className="flex min-w-0 items-start gap-3">
        <Switch
          checked={header}
          id="first-row"
          aria-label="First row is a header"
          onCheckedChange={toggle}
        />
        <div className="min-w-0 space-y-0.5">
          <FieldLabel htmlFor="first-row">First row is a header</FieldLabel>
          <FieldDescription>
            {header
              ? "Row 1 holds column names like Name, Email, Company."
              : "Map the first row as data on the next step."}
          </FieldDescription>
        </div>
      </div>
    </div>
  );
}
