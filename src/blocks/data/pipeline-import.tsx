// Free ReUI Frame, Stepper and useFileUpload. The CRM data store lasts only
// until the preview unmounts. No source or attachment is sent to a server.
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Flag } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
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
import type { BlockProps } from "@/data/types";
import {
  checkRows,
  guessFields,
  keys,
  mappingIssue,
  planImport,
  startDatabase,
  type ImportObject,
  type ImportPlan,
  type SheetData,
  type Strategy,
} from "./pipeline-import-model";
import {
  DuplicateChoices,
  ImportSummary,
  MappingTable,
  PreviewRows,
} from "./pipeline-import-review";
import { useImportSources } from "./pipeline-import-sources";
import { ImportUpload } from "./pipeline-import-upload";

const steps = ["Upload", "Map Columns", "Preview", "Duplicates", "Summary"];
const titles = ["Upload Files", "Map Columns", "Preview Rows", "Duplicate Handling", "Run Import"];
type Mapping = { source: SheetData; target: ImportObject; columns: string[] };

export default function PipelineImport({ block }: BlockProps) {
  const [db, store] = useState(startDatabase);
  const [step, setStep] = useState(1);
  const [attempted, attempt] = useState(false);
  const [target, setTarget] = useState<ImportObject>("Contacts");
  const [header, toggle] = useState(true);
  const [mapping, assign] = useState<Mapping>();
  const [unique, setUnique] = useState("Email");
  const [strategy, choose] = useState<Strategy>("Skip existing");
  const [result, complete] = useState<ImportPlan>();
  const focus = useRef<HTMLHeadingElement>(null);
  const files = useImportSources(header);
  const data = files.data;
  const fields = useMemo(() => {
    if (!data) return [];
    if (mapping?.source === data && mapping.target === target) return mapping.columns;
    return guessFields(data.columns, target, files.example);
  }, [mapping, data, target, files.example]);
  const issue = mappingIssue(target, fields);
  const checked = useMemo(
    () => (data && !issue ? checkRows(data, target, fields, unique) : []),
    [data, issue, target, fields, unique],
  );
  const plan = useMemo(
    () => result ?? planImport(checked, db[target], unique, strategy),
    [result, checked, db, target, unique, strategy],
  );
  const count = data?.rows.length ?? 0;
  const noun = target.toLowerCase().slice(0, -1);
  const titlesBelow = [
    "Add CRM exports and source assets.",
    "Match each CSV column to a " + target + " field.",
    "First " + Math.min(5, count) + " of " + count.toLocaleString("en-US") + " rows after mapping.",
    plan.matched.toLocaleString("en-US") +
      " " +
      (plan.matched === 1 ? "row matches" : "rows match") +
      " an existing " +
      noun +
      " by " +
      unique.toLowerCase() +
      ".",
    result
      ? "Changes stay in memory until this preview closes."
      : "Review the plan for your local CRM preview.",
  ];
  const hints = [
    "Pick files and target object.",
    "Match " + fields.length + " columns to CRM fields.",
    "Validate the first rows.",
    "Choose how matches merge.",
    "Run the import.",
  ];
  const keyIssue = !fields.includes(unique)
    ? "Map " + unique + " or choose a different unique key."
    : !plan.valid
      ? "No valid rows. Check the source file and field assignments."
      : "";
  function to(next: number) {
    setStep(next);
    requestAnimationFrame(() => focus.current?.focus());
  }
  function move(goal: number) {
    if (result || goal === step) return;
    attempt(false);
    if (goal > 1 && (!data || files.errors.length)) {
      attempt(true);
      to(1);
      return;
    }
    if (goal > 2 && issue) {
      to(2);
      return;
    }
    if (goal > 3 && keyIssue) {
      to(3);
      return;
    }
    if (goal > steps.length) {
      store({ ...db, [target]: plan.next });
      complete(plan);
      requestAnimationFrame(() => focus.current?.focus());
    } else to(goal);
  }
  function restart() {
    files.clear();
    assign(undefined);
    complete(undefined);
    attempt(false);
    toggle(true);
    choose("Skip existing");
    setUnique(keys[target][0]);
    to(1);
  }
  const heading = result ? "Import complete" : titles[step - 1];
  return (
    <form
      className="reui-reference min-h-dvh w-full min-w-0 bg-background p-4 text-sm sm:py-10"
      aria-label="CSV import wizard"
      onSubmit={(e) => {
        e.preventDefault();
        if (!result) move(step + 1);
      }}
    >
      <h1 className="sr-only">{block.name}</h1>
      <Frame className="mx-auto w-full max-w-3xl min-w-0">
        <FrameHeader className="min-w-0 flex-row items-center justify-between gap-3">
          <div className="min-w-0">
            <FrameTitle>Import Wizard</FrameTitle>
            <FrameDescription className="truncate">
              {files.name}{" "}
              <span aria-hidden className="text-muted-foreground/40">
                •
              </span>{" "}
              {count.toLocaleString("en-US")} {count === 1 ? "row" : "rows"}
            </FrameDescription>
          </div>
          <Badge variant="focus-light">{target}</Badge>
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          <Stepper
            aria-label="Wizard progress"
            className="border-b p-4"
            value={step}
            onValueChange={move}
            indicators={{ completed: <Check className="size-3.5" /> }}
          >
            <StepperNav>
              {steps.map((name, index) => (
                <StepperItem step={index + 1} key={name} completed={!!result} disabled={!!result}>
                  <StepperTrigger type="button" aria-label={name} className="gap-2">
                    <StepperIndicator className="border border-border bg-muted data-[state=active]:border-dashed data-[state=active]:border-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground">
                      {index + 1}
                    </StepperIndicator>
                    <StepperTitle className="max-md:sr-only">{name}</StepperTitle>
                  </StepperTrigger>
                  {index < steps.length - 1 && (
                    <StepperSeparator className="mx-2 bg-border data-[state=completed]:bg-primary" />
                  )}
                </StepperItem>
              ))}
            </StepperNav>
          </Stepper>
          <section
            id={"stepper-panel-" + step}
            aria-label={heading}
            className="grid min-w-0 grid-cols-1 gap-6 p-4"
          >
            <div className="space-y-1">
              <h2 ref={focus} tabIndex={-1} className="text-base font-semibold outline-none">
                {heading}
              </h2>
              <p className="text-muted-foreground">{titlesBelow[step - 1]}</p>
            </div>
            {step === 1 && (
              <ImportUpload
                files={files}
                target={target}
                choose={(target) => {
                  setTarget(target);
                  setUnique(keys[target][0]);
                  assign(undefined);
                }}
                header={header}
                toggle={toggle}
                error={attempted ? files.error : ""}
              />
            )}
            {step === 2 && data && (
              <MappingTable
                target={target}
                data={data}
                issue={issue}
                map={fields}
                assign={(i, value) => {
                  const columns = fields.slice();
                  columns[i] = value;
                  assign({ source: data, target, columns });
                }}
              />
            )}
            {step === 3 && (
              <>
                <PreviewRows
                  target={target}
                  rows={checked}
                  plan={plan}
                  unique={unique}
                  change={setUnique}
                />
                {keyIssue && (
                  <Alert variant="warning">
                    <CircleAlert />
                    <AlertTitle>Check preview</AlertTitle>
                    <AlertDescription>{keyIssue}</AlertDescription>
                  </Alert>
                )}
              </>
            )}
            {step === 4 && (
              <DuplicateChoices
                target={target}
                count={plan.matched}
                strategy={strategy}
                change={choose}
              />
            )}
            {step === 5 && (
              <ImportSummary
                target={target}
                file={files.name}
                plan={plan}
                done={!!result}
                unique={unique}
                strategy={strategy}
              />
            )}
          </section>
        </FramePanel>
        <FrameFooter className="flex-row flex-wrap items-center justify-end gap-2">
          {!result && (
            <p className="me-auto hidden min-w-0 items-center gap-1.5 text-muted-foreground sm:flex">
              <Flag className="size-3.5" />
              {hints[step - 1]}
            </p>
          )}
          {result ? (
            <Button type="button" onClick={restart}>
              Start another import
            </Button>
          ) : (
            <>
              {step > 1 && (
                <Button type="button" variant="outline" onClick={() => move(step - 1)}>
                  <ArrowLeft />
                  Back
                </Button>
              )}
              <Button type="submit">
                {step === 5 ? (
                  "Import"
                ) : (
                  <>
                    Next Step
                    <ArrowRight />
                  </>
                )}
              </Button>
            </>
          )}
        </FrameFooter>
      </Frame>
    </form>
  );
}
