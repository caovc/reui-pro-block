import { CircleAlert, CircleCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Signal } from "../application/board-ui";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { SalesFields } from "./pipeline-common";
import {
  fields,
  guessFields,
  ignore,
  keys,
  required,
  strategies,
  type Checked,
  type ImportObject,
  type ImportPlan,
  type SheetData,
  type Status,
  type Strategy,
} from "./pipeline-import-model";
import { ImportSelect } from "./pipeline-import-upload";
import { selectOptions } from "./pipeline-record-model";

const format = (n: number) => n.toLocaleString("en-US");
const tones = { Valid: "green", Warning: "amber", Error: "rose" } as const;

export function MappingTable({
  target,
  data,
  map,
  issue,
  assign,
}: {
  target: ImportObject;
  data: SheetData;
  map: string[];
  issue: string;
  assign: (index: number, name: string) => void;
}) {
  const inferred = guessFields(data.columns, target);
  const options = selectOptions([ignore, ...fields[target]]);
  return (
    <>
      {issue && (
        <Alert variant="warning">
          <CircleAlert />
          <AlertTitle>
            {issue.includes("more than once") ? "Duplicate field" : "Required field not mapped"}
          </AlertTitle>
          <AlertDescription>{issue}</AlertDescription>
        </Alert>
      )}
      <div className="min-w-0 rounded-lg border">
        <Table className="w-full min-w-[34rem] table-fixed" aria-label="Column mapping">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[34%]">CSV column</TableHead>
              <TableHead className="w-[26%]">Sample</TableHead>
              <TableHead>CRM field</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.columns.map((name, i) => {
              const label =
                "Map " +
                name +
                (data.columns.filter((col) => col === name).length > 1 ? " " + (i + 1) : "");
              return (
                <TableRow key={i}>
                  <TableCell className="truncate font-medium" title={name}>
                    {name}
                    {required[target].includes(inferred[i]) && (
                      <span className="ms-1.5 text-destructive">*</span>
                    )}
                  </TableCell>
                  <TableCell className="truncate text-muted-foreground" title={data.rows[0][i]}>
                    {data.rows[0][i] || "—"}
                  </TableCell>
                  <TableCell>
                    <FinanceSelect
                      label={label}
                      className="h-8 w-full"
                      value={map[i]}
                      options={options}
                      onChange={(field) => assign(i, field)}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

export function PreviewRows({
  target,
  rows,
  plan,
  unique,
  change,
}: {
  target: ImportObject;
  rows: Checked[];
  plan: ImportPlan;
  unique: string;
  change: (value: string) => void;
}) {
  const shown =
    target === "Contacts"
      ? ["Full name", "Email", "Account"]
      : ["Deal name", "Account", "Deal value"];
  const counts: [Status, number][] = [
    ["Valid", plan.valid],
    ["Warning", plan.warnings],
    ["Error", plan.errors],
  ];
  return (
    <>
      <div className="min-w-0 rounded-lg border">
        <Table aria-label="Row preview" className="min-w-[35rem] table-fixed">
          <TableHeader>
            <TableRow>
              {shown.map((name) => (
                <TableHead key={name}>{name}</TableHead>
              ))}
              <TableHead className="w-24 text-end">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, 5).map(({ cells, status, reason }, i) => (
              <TableRow key={i} className="h-10">
                {shown.map((field, index) => (
                  <TableCell
                    key={field}
                    title={cells[field]}
                    className={cn(
                      "truncate",
                      index === 0 ? "font-medium" : "text-muted-foreground",
                    )}
                  >
                    {cells[field] || "Missing"}
                  </TableCell>
                ))}
                <TableCell className="text-end" title={reason}>
                  <Signal label={status} tone={tones[status]} />
                  {reason && <span className="sr-only"> {reason}</span>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="grid grid-cols-1 gap-2 min-[410px]:grid-cols-3">
        {counts.map(([name, count]) => (
          <div
            key={name}
            className="flex min-w-0 items-center gap-2 rounded-[0.625rem] border px-3 py-2.5 font-medium"
          >
            <span
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                name === "Valid"
                  ? "bg-emerald-500"
                  : name === "Warning"
                    ? "bg-amber-500"
                    : "bg-rose-500",
              )}
            />
            {format(count)} {name.toLowerCase()}
            {name !== "Valid" && count !== 1 ? "s" : ""}
          </div>
        ))}
      </div>
      <Field>
        <FieldLabel>Unique key</FieldLabel>
        <ImportSelect
          label="Unique key"
          value={unique}
          options={keys[target]}
          hint={(field) => "Match on the " + field.toLowerCase() + " column."}
          change={change}
        />
        <FieldDescription>
          Rows match existing {target.toLowerCase()} on this column.
        </FieldDescription>
      </Field>
    </>
  );
}

export function DuplicateChoices({
  target,
  count,
  strategy,
  change,
}: {
  target: ImportObject;
  count: number;
  strategy: Strategy;
  change: (next: Strategy) => void;
}) {
  const noun = target.toLowerCase().slice(0, -1);
  const matches = format(count) + " matched " + noun + (count === 1 ? "" : "s");
  const descriptions = [
    "Keep current records. " + matches + (count === 1 ? " stays untouched." : " stay untouched."),
    "Overwrite mapped fields on the " + matches + ".",
    "Add every valid row as a new " + noun + ", duplicates included.",
  ];
  const labels = ["Safest", "Recommended", "Risky"];
  const variants = ["success-light", "focus-light", "warning-light"] as const;
  return (
    <RadioGroup
      className="gap-2.5"
      aria-label="Duplicate handling"
      value={strategy}
      onValueChange={(value) => {
        const next = strategies.find((entry) => entry === value);
        if (next) change(next);
      }}
    >
      {strategies.map((choice, i) => (
        <label
          key={choice}
          className={cn(
            "flex min-w-0 cursor-pointer items-center gap-3 rounded-[0.625rem] border px-3 py-2.5",
            strategy === choice && "border-foreground bg-muted",
          )}
        >
          <RadioGroupItem value={choice} />
          <span className="min-w-0 space-y-0.5">
            <span className="flex flex-wrap items-center gap-2 font-medium">
              {choice}
              <Badge variant={variants[i]}>{labels[i]}</Badge>
            </span>
            <span className="block text-muted-foreground">{descriptions[i]}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}

export function ImportSummary({
  target,
  plan,
  unique,
  strategy,
  file,
  done,
}: {
  target: ImportObject;
  plan: ImportPlan;
  unique: string;
  strategy: Strategy;
  file: string;
  done: boolean;
}) {
  const noun = target.toLowerCase();
  return (
    <>
      <Alert variant="success">
        <CircleCheck />
        <AlertTitle>{done ? "Local import complete" : "Ready to import"}</AlertTitle>
        <AlertDescription>
          {done ? (
            <p>
              {format(plan.created)} created, {format(plan.updated)} updated. Only this preview
              changed.
            </p>
          ) : (
            <p>
              {format(plan.imports)} {noun} will import into this local preview,{" "}
              {format(plan.skipped)} skipped, {format(plan.errors)} errors held back.
            </p>
          )}
          {plan.warnings > 0 && (
            <p>
              {format(plan.warnings)} {plan.warnings === 1 ? "warning waits" : "warnings wait"} for
              review.
            </p>
          )}
        </AlertDescription>
      </Alert>
      <section className="space-y-3 rounded-lg border p-4">
        <h3 className="font-semibold">{done ? "Import result" : "Import plan"}</h3>
        <SalesFields
          className="[&_dd]:text-end [&_dd]:font-medium"
          pairs={[
            ["File", file],
            ["Object", target],
            ["Unique key", unique],
            ["Duplicates", strategy],
            ...(done
              ? ([
                  ["Skipped", format(plan.skipped)],
                  ["Errors", format(plan.errors)],
                  ["Local records", format(plan.next.length)],
                ] as [string, string][])
              : []),
          ]}
        />
      </section>
    </>
  );
}
