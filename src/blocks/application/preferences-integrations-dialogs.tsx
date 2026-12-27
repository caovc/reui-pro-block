import { useId, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import { sampleLabel } from "./preferences-integrations-columns";
import { integrationError, positions, type ApiIntegration } from "./preferences-integrations-model";

type Common = {
  anchor: HTMLButtonElement;
  rows: ApiIntegration[];
  close: () => void;
};

export function PositionDialog({
  rows,
  selected,
  anchor,
  close,
  assign,
}: Common & {
  selected: ApiIntegration[];
  assign: (position: string) => void;
}) {
  const [owner, setOwner] = useState(selected[0]?.owner ?? positions[0]);
  return (
    <DashboardDialog
      title="Positions"
      returnTo={anchor}
      onClose={close}
      description={
        selected.length
          ? "Assign a team to " +
            selected.length +
            (selected.length === 1 ? " selected integration." : " selected integrations.")
          : "Select rows in the table to change their responsible team."
      }
    >
      <dl className="space-y-2 text-sm">
        {positions.map((position) => (
          <div key={position} className="flex justify-between">
            <dt>{position}</dt>
            <dd>{rows.filter((row) => row.owner === position).length}</dd>
          </div>
        ))}
      </dl>
      {selected.length > 0 && (
        <Choice
          label="Responsible team"
          value={owner}
          options={positions}
          onChange={setOwner}
          className="w-full"
        />
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={close}>
          Close positions
        </Button>
        {selected.length > 0 && (
          <Button type="button" onClick={() => assign(owner)}>
            Assign team
          </Button>
        )}
      </DialogFooter>
    </DashboardDialog>
  );
}

export function EditIntegration({
  rows,
  anchor,
  row,
  paused,
  close,
  save,
}: Common & {
  row: ApiIntegration;
  paused: boolean;
  save: (next: ApiIntegration) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(row);
  const error = integrationError(rows, row.id, draft.name);
  return (
    <DashboardDialog
      title={"Edit " + row.name}
      description="Only this local preview changes. The sample key cannot connect to a service."
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!error) save({ ...draft, name: draft.name.trim() });
        }}
      >
        <Field>
          <FieldLabel htmlFor={id}>Integration name</FieldLabel>
          <Input
            id={id}
            maxLength={40}
            value={draft.name}
            aria-invalid={!!error}
            onChange={(event) => setDraft({ ...draft, name: event.currentTarget.value })}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </Field>
        <Field>
          <span className="text-sm font-medium">Responsible team</span>
          <Choice
            label="Responsible team"
            value={draft.owner}
            options={positions}
            onChange={(owner) => setDraft({ ...draft, owner })}
            className="w-full"
          />
        </Field>
        <FieldLabel className="w-full cursor-pointer justify-between">
          Enabled
          <Switch
            checked={draft.enabled}
            disabled={paused}
            onCheckedChange={(enabled) => setDraft({ ...draft, enabled })}
          />
        </FieldLabel>
        {paused && (
          <p className="text-xs text-muted-foreground">
            All integrations are paused. This setting applies after you resume.
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline" className="font-mono select-text">
            {sampleLabel(draft)}
          </Badge>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setDraft({ ...draft, revision: draft.revision + 1 })}
          >
            Rotate demo key
          </Button>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={!!error}>
            Save changes
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}
