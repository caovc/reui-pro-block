import { useId, useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  assignedRoom,
  chairs,
  patients,
  saveAppointment,
  services,
  statuses,
  statusColors,
  type Appointment,
  type Visit,
} from "./agenda-clinic-model";
import { AgendaEditor } from "./agenda-editor";
import { AgendaSelect, PeriodEditor, RemoveButton } from "./agenda-ui";

const options = (values: string[]) => values.map((item) => ({ id: item, title: item }));
const procedures = options(services);
const states = options(statuses).map((item) => ({ ...item, color: statusColors[item.id] }));

export function AppointmentForm({
  draft,
  rows,
  existing,
  onSave,
  onCancel,
  onDelete,
}: {
  draft: Appointment;
  rows: Visit[];
  existing?: Visit;
  onSave: (visit: Visit) => void;
  onCancel: () => void;
  onDelete: (visit: Visit) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(draft);
  const [error, setError] = useState("");
  const [portal, setPortal] = useState<HTMLElement | null>(null);
  function patch(change: Partial<Appointment>) {
    setValue((current) => ({ ...current, ...change }));
    setError("");
  }
  function save() {
    const result = saveAppointment(rows, value, existing?.id ?? id);
    if (result.error !== undefined) {
      setError(result.error);
      return;
    }
    onSave(result.item);
  }
  return (
    <AgendaEditor
      title={existing ? "Edit Appointment" : "New Appointment"}
      description="Book a chair for a patient."
      submit="Save"
      onCancel={onCancel}
      onSave={save}
      error={error}
      actions={
        existing && (
          <RemoveButton
            label="Delete appointment"
            description={"Remove " + existing.title + " from the appointment calendar?"}
            onConfirm={() => onDelete(existing)}
          />
        )
      }
    >
      <Field
        className="min-w-0 gap-1.5"
        ref={(node) => {
          if (node) setPortal(node.closest<HTMLElement>('[role="dialog"]'));
        }}
      >
        <FieldLabel htmlFor={id + "-patient"}>Patient</FieldLabel>
        <Combobox
          items={patients}
          value={patients.find((person) => person.code === value.code) ?? null}
          itemToStringLabel={(person) => person.name}
          itemToStringValue={(person) => person.code}
          onValueChange={(person) => patch({ code: person?.code ?? "" })}
        >
          <ComboboxInput
            id={id + "-patient"}
            aria-label="Patient"
            placeholder="Search patients…"
            aria-invalid={!!error && !value.code}
            showClear
          />
          <ComboboxContent portalContainer={portal} className="reui-reference">
            <ComboboxEmpty>No patients found.</ComboboxEmpty>
            <ComboboxList>
              {(person: (typeof patients)[number]) => (
                <ComboboxItem key={person.code} value={person} aria-label={person.name}>
                  <span className="flex-1 truncate">{person.name}</span>
                  <span className="text-xs text-muted-foreground">{person.code}</span>
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
      <AgendaSelect
        label="Procedure"
        value={value.service}
        options={procedures}
        onChange={(service) => patch({ service })}
      />
      <AgendaSelect
        label="Practitioner"
        value={value.resourceId}
        options={chairs}
        onChange={(resourceId) => {
          patch({
            resourceId,
            room: assignedRoom(value.room, value.resourceId, resourceId),
          });
        }}
      />
      <PeriodEditor value={value} onChange={patch} singleDate allowAllDay={false} />
      <AgendaSelect
        label="Status"
        value={value.status}
        options={states}
        onChange={(status) => patch({ status })}
      />
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-room"}>Room</FieldLabel>
        <Input
          id={id + "-room"}
          value={value.room}
          maxLength={48}
          placeholder="Op 1"
          onChange={(event) => patch({ room: event.target.value })}
        />
      </Field>
      <Field className="gap-1.5">
        <FieldLabel htmlFor={id + "-note"}>Note</FieldLabel>
        <Textarea
          id={id + "-note"}
          value={value.note}
          maxLength={1500}
          placeholder="Note for the chairside team"
          onChange={(event) => patch({ note: event.target.value })}
        />
      </Field>
    </AgendaEditor>
  );
}
