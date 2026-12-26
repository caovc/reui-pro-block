import { useState } from "react";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import {
  duration,
  toEntry,
  workTypes,
  type WeekRow,
  type WeekDay,
  type Entry,
} from "./dash-worklog-model";

export type LogView = { person: WeekRow; day: number; anchor: HTMLElement; fromCell?: boolean };

function EntryFields({
  previous,
  close,
  save,
}: {
  previous?: Entry;
  close: () => void;
  save: (entry: Entry) => void;
}) {
  const [hours, setHours] = useState<number | null>(previous ? previous.minutes / 60 : null);
  const [kind, setKind] = useState<string>(previous?.kind ?? "Client");
  const [note, setNote] = useState(previous?.note ?? "");
  const entry = toEntry(hours, kind, note);
  const warning = hours !== null && !entry;
  return (
    <form
      className="grid grid-cols-1 gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (entry) save(entry);
      }}
    >
      <div className="grid grid-cols-2 gap-4">
        <Field>
          <FieldLabel htmlFor="log-hours">Hours</FieldLabel>
          <NumberField
            id="log-hours"
            step={0.25}
            format={{ maximumFractionDigits: 3 }}
            value={hours}
            onValueChange={setHours}
          >
            <NumberFieldGroup className="w-full">
              <NumberFieldInput
                placeholder="6"
                className="text-start"
                aria-label="Hours"
                aria-invalid={warning}
                aria-describedby={warning ? "worklog-duration-warning" : undefined}
              />
            </NumberFieldGroup>
          </NumberField>
        </Field>
        <Field>
          <FieldLabel>Type</FieldLabel>
          <Choice
            options={[...workTypes]}
            label="Type"
            value={kind}
            onChange={setKind}
            className="w-full"
          />
        </Field>
      </div>
      {warning && (
        <p role="alert" id="worklog-duration-warning" className="text-xs text-destructive">
          Enter 0.25 to 24 hours in quarter-hour increments.
        </p>
      )}
      <Field>
        <FieldLabel htmlFor="log-note">Note</FieldLabel>
        <Input
          id="log-note"
          value={note}
          maxLength={180}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Pilot implementation sync"
        />
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={close}>
          Cancel
        </Button>
        <Button type="submit" disabled={!entry}>
          {previous ? "Save changes" : "Add Log"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function LogEditor({
  view,
  people,
  days,
  onClose,
  onSave,
}: {
  view: LogView;
  people: WeekRow[];
  days: WeekDay[];
  onClose: () => void;
  onSave: (person: WeekRow, day: WeekDay, entry: Entry) => void;
}) {
  const [person, setPerson] = useState(view.person);
  const [day, setDay] = useState(view.day);
  const previous = person.entries[day];
  return (
    <DashboardDialog
      title={view.fromCell && view.person.entries[view.day] ? "Edit Log" : "New Log"}
      description="Record hours for one teammate and day."
      onClose={onClose}
      returnTo={view.anchor}
    >
      <Field>
        <FieldLabel>Person</FieldLabel>
        <Choice
          options={people.map((row) => row.name)}
          label="Person"
          value={person.name}
          onChange={(name) => setPerson(people.find((row) => row.name === name) ?? person)}
          className="w-full"
        />
      </Field>
      <Field>
        <FieldLabel>Day</FieldLabel>
        <Choice
          options={days.map((value) => value.title)}
          label="Day"
          value={days[day].title}
          onChange={(title) =>
            setDay(
              Math.max(
                0,
                days.findIndex((value) => value.title === title),
              ),
            )
          }
          className="w-full"
        />
        <p className="text-sm text-muted-foreground" role="status">
          {previous
            ? duration(previous.minutes) + " · " + previous.kind + ". Saving replaces this entry."
            : "Nothing logged on this day yet."}
        </p>
      </Field>
      <EntryFields
        key={person.id + days[day].key}
        previous={previous}
        close={onClose}
        save={(entry) => onSave(person, days[day], entry)}
      />
    </DashboardDialog>
  );
}
