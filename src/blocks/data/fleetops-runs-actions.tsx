import { useId, useState } from "react";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DashboardDialog } from "../application/dash-shared";
import { Choice } from "./grid-advanced-shared";
import { RecordDetails, RecordSheet } from "./ops-record";
import { agentError, environments, newRun, runOwners, type RunRecord } from "./fleetops-runs-model";

export type RunPanel = { anchor: HTMLElement | null } & (
  | { type: "new" | "settings" | "share" }
  | { type: "inspect" | "assign"; record: RunRecord }
  | { type: "metric"; title: string; summary: string; detail: string; status: string }
);

export function NewAgent({
  records,
  create,
  close,
  anchor,
}: {
  records: RunRecord[];
  create: (record: RunRecord) => void;
  close: () => void;
  anchor: HTMLElement | null;
}) {
  const [name, setName] = useState("");
  const [environment, setEnvironment] = useState(environments[0]);
  const [submitted, setSubmitted] = useState(false);
  const id = useId();
  const error = agentError(name, records);
  return (
    <DashboardDialog
      title="New Agent"
      description="Queue a sample run here. This preview does not deploy an agent."
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (error) {
            setSubmitted(true);
            document.getElementById(id)?.focus();
            return;
          }
          create(newRun(name, environment, records));
          close();
        }}
      >
        <Field>
          <FieldLabel htmlFor={id}>Agent name</FieldLabel>
          <Input
            id={id}
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            maxLength={48}
            aria-describedby={submitted && error ? id + "-error" : undefined}
            aria-invalid={submitted && !!error}
          />
          {submitted && error && (
            <p role="alert" id={id + "-error"} className="text-sm text-destructive">
              {error}
            </p>
          )}
        </Field>
        <Field>
          <span className="text-sm font-medium">Environment</span>
          <Choice
            className="w-full"
            label="Environment"
            value={environment}
            options={environments}
            onChange={setEnvironment}
          />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Create Agent</Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export function RunDetail({
  record,
  assign,
  close,
  anchor,
  save,
}: {
  record: RunRecord;
  assign: boolean;
  close: () => void;
  anchor: HTMLElement | null;
  save: (next: RunRecord) => void;
}) {
  const [owner, setOwner] = useState(record.owner);
  if (assign)
    return (
      <DashboardDialog
        title="Assign Owner"
        description={record.id + " · " + record.agent}
        returnTo={anchor}
        onClose={close}
      >
        <Choice
          label="Run owner"
          className="w-full"
          value={owner}
          options={runOwners}
          onChange={setOwner}
        />
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              save({ ...record, owner });
              close();
            }}
          >
            Save owner
          </Button>
        </DialogFooter>
      </DashboardDialog>
    );
  return (
    <RecordSheet
      title={record.agent}
      description={record.id + " · " + record.environment}
      returnTo={anchor}
      close={close}
    >
      <RecordDetails
        items={[
          ["Status", record.held ? "Paused" : record.status],
          ["Owner", record.owner],
          ["Attempts", record.attempts],
          ["Latency", record.seconds ? record.seconds.toFixed(2) + "s" : "Pending"],
          ["Started", record.age ? record.age + " min ago" : "Just now"],
        ]}
      />
      <p className="rounded-lg border p-3 text-sm text-muted-foreground">
        {record.held
          ? "This run is on hold. Resume it from the run queue."
          : record.status === "Failed"
            ? "The last tool call timed out. Retry this run after reviewing its inputs."
            : record.status === "Waiting"
              ? "Awaiting owner approval to continue."
              : record.status === "Queued"
                ? "The local worker is waiting to pick up this run."
                : record.status === "Running"
                  ? "Processing the current request."
                  : "All actions completed successfully."}
      </p>
    </RecordSheet>
  );
}

export function RunSettings({
  visible,
  save,
  close,
  anchor,
}: {
  visible: boolean;
  save: (visible: boolean) => void;
  close: () => void;
  anchor: HTMLElement | null;
}) {
  const [show, setShow] = useState(visible);
  const id = useId();
  return (
    <DashboardDialog
      title="Workspace Settings"
      description="Adjust the incident panel for this local dashboard."
      returnTo={anchor}
      onClose={close}
    >
      <Field orientation="horizontal">
        <FieldLabel htmlFor={id}>Show incident activity</FieldLabel>
        <Switch id={id} checked={show} onCheckedChange={setShow} />
      </Field>
      <DialogFooter>
        <Button variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            save(show);
            close();
          }}
        >
          Save settings
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export function ShareRuns({
  link,
  close,
  anchor,
}: {
  link: string;
  close: () => void;
  anchor: HTMLElement | null;
}) {
  const [result, setResult] = useState("");
  const id = useId();
  return (
    <DashboardDialog
      title="Share Dashboard"
      description="This link includes the date ranges, search text and status. Local run edits are private to this preview."
      returnTo={anchor}
      onClose={close}
    >
      <Field>
        <FieldLabel htmlFor={id}>View link</FieldLabel>
        <Input id={id} readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
      </Field>
      <p role="status" className="text-sm text-muted-foreground">
        {result}
      </p>
      <DialogFooter>
        <Button variant="outline" onClick={close}>
          Close
        </Button>
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              setResult("Link copied.");
            } catch {
              document.getElementById(id)?.focus();
              setResult("Copy the selected link manually.");
            }
          }}
        >
          <Copy />
          Copy link
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}
