import { useId, useState } from "react";
import { expandRecurrence } from "@/components/reui/event-calendar/event-calendar-recurrence";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AgendaEditor, PeoplePicker } from "./agenda-editor";
import { timeZone } from "./agenda-model";
import { contacts, guests } from "./agenda-personal-data";
import { saveMeeting, type Meeting, type MeetingDraft, type Stream } from "./agenda-personal-model";
import { AgendaSelect, PeriodEditor, RemoveButton } from "./agenda-ui";

const frequencies = [
  { id: "none", title: "Does not repeat" },
  { id: "daily", title: "Daily" },
  { id: "weekly", title: "Weekly" },
  { id: "monthly", title: "Monthly" },
  { id: "yearly", title: "Yearly" },
];
export function MeetingForm({
  initial,
  hotel,
  streams,
  events,
  onSave,
  onClose,
  onDelete,
}: {
  initial: MeetingDraft;
  hotel: boolean;
  streams: Stream[];
  events: Meeting[];
  onSave: (event: Meeting) => void;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const existing = events.find((event) => event.id === initial.id);
  const disabled = !!existing?.readOnly;
  const noun = hotel ? "booking" : "event";
  const patch = (change: Partial<MeetingDraft>) => {
    setValue((current) => ({ ...current, ...change }));
    setError("");
  };
  function save() {
    if (!value.title.trim()) {
      setError("Enter a " + noun + " title.");
      return;
    }
    const item = saveMeeting(value, id, existing);
    if (!item) {
      setError("Choose a valid date and an end after the start.");
      return;
    }
    const conflict = events.find(
      (event) =>
        event.readOnly &&
        event.resourceId === item.resourceId &&
        expandRecurrence(item, event, { timeZone }).length,
    );
    if (conflict) {
      setError("This time is reserved for " + conflict.title + ".");
      return;
    }
    onSave(item);
  }
  return (
    <AgendaEditor
      title={(disabled ? "View " : existing ? "Edit " : "New ") + noun}
      description={hotel ? "Manage a local front desk booking." : "Manage a local calendar event."}
      submit={existing ? "Save changes" : "Create " + noun}
      error={error}
      onSave={disabled ? undefined : save}
      onCancel={onClose}
      actions={
        existing &&
        !disabled && (
          <RemoveButton
            label={"Delete " + noun}
            description={
              existing.recurrence
                ? "Remove this entire repeating series from the calendar?"
                : "Remove " + initial.title + " from this preview?"
            }
            onConfirm={() => onDelete(existing.id)}
          />
        )
      }
    >
      {disabled && <p className="text-sm text-muted-foreground">This {noun} is locked.</p>}
      {existing?.recurrence && (
        <p className="text-sm text-muted-foreground">
          Edits apply to the entire series, starting on the date below.
        </p>
      )}
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-title"}>{hotel ? "Booking" : "Title"}</FieldLabel>
        <Input
          autoFocus
          disabled={disabled}
          id={id + "-title"}
          value={value.title}
          maxLength={100}
          autoComplete="off"
          aria-label={hotel ? "Booking title" : "Event title"}
          placeholder={hotel ? "Check in Taylor" : "Add title"}
          aria-invalid={!!error && !value.title.trim()}
          onChange={(event) => patch({ title: event.target.value })}
        />
      </Field>
      <AgendaSelect
        label={hotel ? "Stream" : "Calendar"}
        options={streams}
        value={value.resourceId}
        disabled={disabled}
        onChange={(resourceId) => patch({ resourceId })}
      />
      <PeriodEditor value={value} onChange={patch} disabled={disabled} />
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-place"}>{hotel ? "Room" : "Location"}</FieldLabel>
        <Input
          id={id + "-place"}
          disabled={disabled}
          value={value.place}
          autoComplete="off"
          maxLength={120}
          placeholder={hotel ? "Suite 1204" : "Add a room or link"}
          onChange={(event) => patch({ place: event.target.value })}
        />
      </Field>
      <PeoplePicker
        label="Guests"
        disabled={disabled}
        items={hotel ? guests : contacts}
        value={value.people}
        onChange={(people) => patch({ people })}
      />
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-notes"}>{hotel ? "Notes" : "Description"}</FieldLabel>
        <Textarea
          id={id + "-notes"}
          disabled={disabled}
          value={value.notes}
          maxLength={2000}
          placeholder={hotel ? "Note for the next shift" : "Add notes or an agenda"}
          onChange={(event) => patch({ notes: event.target.value })}
        />
      </Field>
      {(!hotel || value.repeat !== "none") && (
        <AgendaSelect
          label="Repeat"
          disabled={disabled}
          options={frequencies}
          value={value.repeat}
          onChange={(repeat) => patch({ repeat: repeat as MeetingDraft["repeat"] })}
        />
      )}
      {value.stay && (
        <p className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
          {value.stay.status} · {value.stay.plan} · {value.stay.nights} nights at ${value.stay.rate}{" "}
          per night
        </p>
      )}
    </AgendaEditor>
  );
}
