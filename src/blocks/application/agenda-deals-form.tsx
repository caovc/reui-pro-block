import { useId, useState } from "react";
import { Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { EventCalendarSlotInfo } from "@/components/reui/event-calendar/event-calendar-types";
import { AgendaEditor } from "./agenda-editor";
import { AgendaSelect, PeriodEditor, RemoveButton } from "./agenda-ui";
import { DealPreview } from "./agenda-deals-card";
import {
  categories,
  counterparties,
  owners,
  priorities,
  saveDeal,
  startDeal,
  workstreams,
  type Deal,
  type DealDraft,
} from "./agenda-deals-model";

export type DealPanel = { entry?: Deal; slot?: EventCalendarSlotInfo };
const pair = "grid min-w-0 grid-cols-2 gap-3 max-[350px]:grid-cols-1";

function DealContext({ entry }: { entry: Deal }) {
  const [joined, setJoined] = useState(false);
  return (
    <section
      aria-label="Deal details"
      className="grid min-w-0 gap-3 rounded-lg border bg-muted/20 p-3"
    >
      <DealPreview title={entry.title} data={entry.data} />
      {entry.data.category === "Call" && (
        <div className="grid gap-2">
          <Button
            type="button"
            variant="outline"
            aria-pressed={joined}
            onClick={() => setJoined(!joined)}
          >
            <Video />
            {joined ? "Leave demo call" : "Join demo call"}
          </Button>
          {joined && (
            <p role="status" className="text-xs text-muted-foreground">
              Local call preview. Camera and microphone are off.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export function DealForm({
  panel,
  date,
  onSave,
  onCancel,
  onDelete,
}: {
  panel: DealPanel;
  date: Date;
  onSave: (entry: Deal) => void;
  onCancel: () => void;
  onDelete: (id: string) => void;
}) {
  const { entry, slot } = panel;
  const [draft, setDraft] = useState(() => startDeal(date, slot, entry));
  const [error, setError] = useState("");
  const id = useId();
  function patch(update: Partial<DealDraft>) {
    setError("");
    setDraft((current) => ({ ...current, ...update }));
  }
  function textField(
    key: "title" | "reference" | "stage" | "status" | "obligation" | "room",
    label: string,
    placeholder: string,
  ) {
    return (
      <Field className="min-w-0 gap-1.5">
        <FieldLabel htmlFor={id + key}>{label}</FieldLabel>
        <Input
          id={id + key}
          required={key === "title"}
          aria-invalid={key === "title" && !!error && !draft.title.trim()}
          maxLength={120}
          placeholder={placeholder}
          value={draft[key]}
          onChange={(event) => patch({ [key]: event.target.value })}
        />
      </Field>
    );
  }
  return (
    <AgendaEditor
      title={entry ? "Edit Event" : "New Event"}
      description="Manage this local deal calendar. Times are in UTC."
      submit={entry ? "Save changes" : "Create event"}
      onCancel={onCancel}
      onSave={() => {
        const result = saveDeal(draft, entry);
        if (result.error !== undefined) setError(result.error);
        else onSave(result.item);
      }}
      error={error}
      actions={
        entry && (
          <RemoveButton
            label="Delete event"
            description={'Remove "' + entry.title + '" from this local calendar?'}
            onConfirm={() => onDelete(entry.id)}
          />
        )
      }
    >
      {entry && <DealContext entry={entry} />}
      {textField("title", "Title", "Introductory Call")}
      <div className={pair}>
        <AgendaSelect
          label="Category"
          options={categories}
          value={draft.category}
          onChange={(category) => patch({ category })}
        />
        <AgendaSelect
          label="Owner"
          options={owners}
          value={draft.ownerId}
          onChange={(ownerId) => patch({ ownerId })}
        />
      </div>
      <AgendaSelect
        label="Counterparty"
        options={counterparties}
        value={draft.counterparty}
        onChange={(counterparty) => patch({ counterparty })}
      />
      <PeriodEditor
        value={draft}
        onChange={(change) =>
          patch(
            !entry && change.startDate !== undefined && draft.startDate === draft.dueDate
              ? { ...change, dueDate: change.startDate }
              : change,
          )
        }
      />
      <div className={pair + " border-t pt-5"}>
        {textField("reference", "Reference", "LN-46120")}
        {textField("stage", "Stage", "1 - Origination")}
      </div>
      <div className={pair}>
        {textField("status", "Status", "Initiated")}
        <AgendaSelect
          label="Priority"
          options={priorities}
          value={draft.priority}
          onChange={(priority) => patch({ priority })}
        />
      </div>
      <div className={pair}>
        {textField("obligation", "Obligation", "Covenant reporting")}
        <Field className="min-w-0 gap-1.5">
          <FieldLabel htmlFor={id + "due"}>Due</FieldLabel>
          <Input
            id={id + "due"}
            type="date"
            min="0001-01-01"
            max="9999-12-31"
            required
            aria-invalid={!!error && !draft.dueDate}
            className="min-w-0 w-full px-1.5 text-[13px]"
            value={draft.dueDate}
            onChange={(event) => patch({ dueDate: event.target.value })}
          />
        </Field>
      </div>
      <div className={pair}>
        <AgendaSelect
          label="Workstream"
          options={workstreams}
          value={draft.workstream}
          onChange={(workstream) => patch({ workstream })}
        />
        {textField("room", "Room", "Room 12")}
      </div>
      <Field className="min-w-0 gap-1.5">
        <FieldLabel htmlFor={id + "note"}>Note</FieldLabel>
        <Textarea
          id={id + "note"}
          placeholder="Context for the deal team"
          maxLength={2000}
          value={draft.note}
          onChange={(event) => patch({ note: event.target.value })}
        />
      </Field>
    </AgendaEditor>
  );
}
