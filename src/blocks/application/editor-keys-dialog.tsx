// Free ReUI c-dialog-3/6 with controlled c-select-1 and c-checkbox-9 fields.
import { useId, useState, type ReactElement } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel, FieldSet, FieldLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import "./dialog-variants/first-run/first-run.css";
import {
  emptyKey,
  keyValidation,
  owners,
  permissions,
  stacks,
  type ExampleKey,
  type KeyForm,
} from "./editor-keys-model";

function Choice<T extends string>({
  label,
  choices,
  value,
  change,
}: {
  label: string;
  choices: readonly T[];
  value: T;
  change: (value: T) => void;
}) {
  const id = useId();
  return (
    <Field className="min-w-0 gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        value={value}
        onValueChange={(next) => {
          const selected = choices.find((item) => item === next);
          if (selected) change(selected);
        }}
      >
        <SelectTrigger id={id} aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectGroup>
            {choices.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}
function Checklist({
  label,
  choices,
  selected,
  change,
}: {
  label: string;
  choices: string[];
  selected: string[];
  change: (values: string[]) => void;
}) {
  const prefix = useId();
  return (
    <FieldSet className="gap-2">
      <FieldLegend variant="label" className="mb-0">
        {label}{" "}
        <Badge variant="secondary" size="sm" className="ml-1">
          {selected.length} {label === "Scopes" ? "selected" : "assigned"}
        </Badge>
      </FieldLegend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {choices.map((name, index) => (
          <Field key={name} orientation="horizontal" className="gap-2">
            <Checkbox
              id={prefix + index}
              checked={selected.includes(name)}
              onCheckedChange={(checked) =>
                change(
                  checked === true ? [...selected, name] : selected.filter((item) => item !== name),
                )
              }
            />
            <FieldLabel htmlFor={prefix + index} className="text-sm font-normal">
              {name}
            </FieldLabel>
          </Field>
        ))}
      </div>
    </FieldSet>
  );
}

export function CreateExampleKey({
  trigger,
  rows,
  add,
}: {
  trigger: ReactElement;
  rows: ExampleKey[];
  add: (form: KeyForm) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyKey);
  const [issue, setIssue] = useState("");
  function change(patch: Partial<KeyForm>) {
    setDraft((current) => ({ ...current, ...patch }));
    setIssue("");
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setDraft(emptyKey());
          setIssue("");
        }
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogSurface
        id={1}
        title="Create API Key"
        description="Set up a nonfunctional example for this preview. No access will be granted."
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" form={id}>
              Create Key
            </Button>
          </>
        }
      >
        <form
          id={id}
          className="min-w-0 space-y-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const message = keyValidation(draft, rows);
            if (message) {
              setIssue(message);
              return;
            }
            add(draft);
            setOpen(false);
          }}
        >
          <Field className="gap-1.5">
            <FieldLabel htmlFor={id + "-name"}>Key name</FieldLabel>
            <Input
              id={id + "-name"}
              value={draft.name}
              placeholder="Report worker"
              autoComplete="off"
              maxLength={48}
              onChange={(e) => change({ name: e.target.value })}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice
              label="Stack"
              choices={stacks}
              value={draft.stack}
              change={(stack) => change({ stack })}
            />
            <Choice
              label="Environment"
              choices={["Production", "Staging", "Development"]}
              value={draft.environment}
              change={(environment) => change({ environment })}
            />
          </div>
          <Choice
            label="Expiration"
            choices={["7 days", "30 days", "90 days", "1 year"]}
            value={draft.expiration}
            change={(expiration) => change({ expiration })}
          />
          <Checklist
            label="Access owners"
            selected={draft.owners}
            choices={owners}
            change={(values) => change({ owners: values })}
          />
          <Checklist
            label="Scopes"
            selected={draft.scopes}
            choices={permissions}
            change={(scopes) => change({ scopes })}
          />
          {issue && <FieldError>{issue}</FieldError>}
        </form>
      </DialogSurface>
    </Dialog>
  );
}
export function ConfirmExampleChange({
  row,
  action,
  trigger,
  apply,
}: {
  row: ExampleKey;
  action: "rotate" | "revoke";
  trigger: ReactElement;
  apply: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rotate = action === "rotate";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogSurface
        id={1}
        title={rotate ? "Rotate key?" : "Revoke key?"}
        description={
          rotate
            ? "Replace the value for this local example."
            : "Remove this key from the local list and environment example."
        }
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant={rotate ? "default" : "destructive"}
              onClick={() => {
                setOpen(false);
                apply();
              }}
            >
              {rotate ? "Rotate key" : "Revoke key"}
            </Button>
          </>
        }
      >
        <p className="font-medium wrap-anywhere">{row.name}</p>
        <p className="text-sm text-muted-foreground">
          {row.environment} · {row.stack} · {row.scopes.length} scopes
        </p>
      </DialogSurface>
    </Dialog>
  );
}
