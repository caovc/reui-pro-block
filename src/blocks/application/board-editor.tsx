import { useId, useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Rating } from "@/components/reui/rating";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { Field, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import type { BoardDefinition } from "./board-definition";
import {
  addStage,
  allCards,
  draftCard,
  field,
  nextCardId,
  removeCard,
  saveCard,
  validateCard,
  type Board,
  type CardData,
  type FieldSpec,
  type Filter,
} from "./board-model";

export type BoardDialog =
  | { type: "edit"; lane: string; item?: CardData }
  | { type: "filters" }
  | { type: "columns" }
  | { type: "stage" };

type Props = {
  definition: BoardDefinition;
  board: Board;
  mode: BoardDialog;
  filter: Filter;
  onFilter: (filter: Filter) => void;
  commit: (board: Board, message: string) => void;
  close: () => void;
};

function SelectField({
  label,
  value,
  options,
  onChange,
  id,
  invalid,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  id: string;
  invalid?: boolean;
}) {
  return (
    <Field className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full min-w-0" aria-label={label} aria-invalid={invalid} id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function EditField({
  id,
  spec,
  value,
  invalid,
  onChange,
}: {
  id: string;
  spec: FieldSpec;
  value: string;
  invalid: boolean;
  onChange: (value: string) => void;
}) {
  if (spec.options) {
    return (
      <SelectField
        id={id}
        label={spec.label}
        value={value}
        options={spec.options}
        invalid={invalid}
        onChange={onChange}
      />
    );
  }
  if (spec.kind === "rating") {
    return (
      <Field>
        <FieldTitle>{spec.label}</FieldTitle>
        <Rating
          editable
          showValue
          rating={Number(value)}
          onRatingChange={(rating) => onChange(String(rating))}
        />
      </Field>
    );
  }
  const shared = {
    id,
    value,
    required: !spec.optional,
    "aria-invalid": invalid,
  };
  return (
    <Field
      className={cn(
        "min-w-0",
        (spec.key === "title" || spec.kind === "textarea") && "col-span-full",
      )}
    >
      <FieldLabel htmlFor={id}>{spec.label}</FieldLabel>
      {spec.kind === "textarea" ? (
        <Textarea {...shared} maxLength={800} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input
          {...shared}
          type={spec.kind ?? "text"}
          min={spec.min}
          max={spec.max}
          maxLength={128}
          className="min-w-0"
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export function BoardEditor({ definition, board, mode, filter, onFilter, commit, close }: Props) {
  const uid = useId();
  const editing = mode.type === "edit" ? mode.item : undefined;
  const lanes = Object.keys(board.columns);
  const [lane, setLane] = useState(mode.type === "edit" ? mode.lane : lanes[0]);
  const [draft, setDraft] = useState(
    () => editing ?? draftCard(definition.fields, nextCardId(board, definition.prefix)),
  );
  const [stageName, setStageName] = useState("");
  const [folded, setFolded] = useState(board.folded);
  const [criteria, setCriteria] = useState(filter);
  const [issue, setIssue] = useState<{ key: string; message: string } | null>(null);

  function fail(problem: { key: string; message: string }) {
    setIssue(problem);
    requestAnimationFrame(() => document.getElementById(uid + "-" + problem.key)?.focus());
  }

  function apply() {
    if (mode.type === "edit") {
      const problem = validateCard(draft, definition.fields) ?? definition.validate?.(draft);
      if (problem) return fail(problem);
      const item = { ...draft, title: draft.title.trim() };
      commit(
        saveCard(board, lane, item),
        editing ? "Changes saved." : "Added to " + board.stages[lane].name + ".",
      );
      onFilter(allCards);
    } else if (mode.type === "stage") {
      const updated = addStage(board, stageName);
      if (board === updated) return fail({ key: "stage", message: "Enter a unique stage name." });
      commit(updated, "Added " + stageName.trim() + ".");
    } else if (mode.type === "columns") {
      commit({ ...board, folded }, "Column visibility updated.");
    } else {
      onFilter(criteria);
    }
    close();
  }

  const facet = definition.fields.find(({ key }) => key === definition.facet);
  const fields = [field("title", definition.titleLabel, ""), ...definition.fields];
  const title =
    mode.type === "filters"
      ? "Filters"
      : mode.type === "columns"
        ? "Columns"
        : mode.type === "stage"
          ? "Add stage"
          : editing
            ? "Edit " + definition.noun
            : definition.create;
  const submit =
    mode.type === "filters"
      ? "Apply filters"
      : mode.type === "stage"
        ? "Add stage"
        : mode.type === "edit" && !editing
          ? "Create " + definition.noun
          : "Save changes";

  function filterChoice(spec: FieldSpec, key: "choice" | "owner") {
    const values = Object.values(board.columns)
      .flat()
      .map((card) => card[spec.key])
      .filter(Boolean);
    const allowed = [...new Set([...(spec.options ?? []), ...values])];
    return (
      <SelectField
        id={uid + "-" + key}
        value={criteria[key] || "All"}
        label={spec.label}
        options={["All", ...allowed]}
        onChange={(value) => setCriteria({ ...criteria, [key]: value === "All" ? "" : value })}
      />
    );
  }

  function controls(): ReactNode {
    if (mode.type === "filters") {
      const owner = definition.fields.find(({ key }) => key === "owner");
      return (
        <>
          <EditField
            id={uid + "-search"}
            spec={{ ...field("title", "Search", ""), optional: true }}
            value={criteria.query}
            invalid={false}
            onChange={(query) => setCriteria({ ...criteria, query })}
          />
          {facet && filterChoice(facet, "choice")}
          {owner && owner !== facet && filterChoice(owner, "owner")}
          <Button type="button" variant="outline" onClick={() => setCriteria(allCards)}>
            Reset filters
          </Button>
        </>
      );
    }
    if (mode.type === "columns") {
      return (
        <>
          {lanes.map((id) => (
            <Field key={id} orientation="horizontal">
              <Checkbox
                id={uid + id}
                checked={!folded.includes(id)}
                onCheckedChange={(selected) =>
                  setFolded(selected ? folded.filter((name) => name !== id) : [...folded, id])
                }
              />
              <FieldLabel htmlFor={uid + id}>{board.stages[id].name}</FieldLabel>
            </Field>
          ))}
          <Button type="button" variant="outline" onClick={() => setFolded([])}>
            Expand all
          </Button>
        </>
      );
    }
    if (mode.type === "stage") {
      return (
        <EditField
          id={uid + "-stage"}
          spec={field("title", "Stage name", "")}
          value={stageName}
          invalid={!!issue}
          onChange={(value) => {
            setStageName(value);
            setIssue(null);
          }}
        />
      );
    }
    return (
      <>
        {fields.map((spec) => (
          <EditField
            key={spec.key}
            id={uid + "-" + spec.key}
            spec={spec}
            value={draft[spec.key] ?? ""}
            invalid={issue?.key === spec.key}
            onChange={(value) => {
              setDraft({ ...draft, [spec.key]: value });
              setIssue(null);
            }}
          />
        ))}
        <SelectField
          id={uid + "-lane"}
          label="Stage"
          options={lanes.map((id) => board.stages[id].name)}
          value={board.stages[lane].name}
          onChange={(name) => setLane(lanes.find((id) => board.stages[id].name === name) ?? lane)}
        />
      </>
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogSurface
        id={101}
        title={title}
        description={
          mode.type === "columns"
            ? "Unchecked columns fold into narrow rails."
            : definition.title + " · Local changes only."
        }
        className="gap-0 sm:max-w-lg [&_.refined-dialog-header]:p-4 [&_.refined-dialog-body]:p-4 [&_.refined-dialog-footer]:p-4"
        footer={
          <>
            {editing && (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive sm:mr-auto"
                onClick={() => {
                  commit(removeCard(board, editing.id), "Removed " + definition.noun + ".");
                  close();
                }}
              >
                <Trash2 />
                Delete
              </Button>
            )}
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" form={uid}>
              {submit}
            </Button>
          </>
        }
      >
        <form
          id={uid}
          noValidate
          autoComplete="off"
          onSubmit={(event) => {
            event.preventDefault();
            apply();
          }}
          className={cn("grid min-w-0 grid-cols-1 gap-4", mode.type === "edit" && "sm:grid-cols-2")}
        >
          {issue && (
            <Alert variant="destructive" className="col-span-full">
              <AlertDescription>{issue.message}</AlertDescription>
            </Alert>
          )}
          {controls()}
        </form>
      </DialogSurface>
    </Dialog>
  );
}
