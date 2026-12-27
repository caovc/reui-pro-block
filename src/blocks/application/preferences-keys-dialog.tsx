import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DashboardDialog } from "./dash-shared";
import { DescriptionChoices } from "./editor-customer-inputs";
import { developerKeyIssue, type DeveloperKey, type KeyDraft } from "./preferences-keys-model";

export function NewKeyDialog({
  anchor,
  rows,
  save,
  close,
}: {
  anchor: HTMLElement | null;
  rows: DeveloperKey[];
  save: (draft: KeyDraft) => void;
  close: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<KeyDraft>({ name: "", type: "Secret" });
  const [attempted, setAttempted] = useState(false);
  const error = developerKeyIssue(draft, rows);
  return (
    <DashboardDialog
      title="New Key"
      description="Name the app for this local example. Demo keys cannot authenticate requests."
      returnTo={anchor}
      onClose={close}
    >
      <form
        className="grid min-w-0 gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          setAttempted(true);
          if (error) {
            document.getElementById(id)?.focus();
            return;
          }
          save(draft);
          close();
        }}
      >
        <Field data-invalid={attempted && !!error}>
          <FieldLabel htmlFor={id}>Name</FieldLabel>
          <Input
            autoFocus
            id={id}
            autoComplete="off"
            value={draft.name}
            maxLength={48}
            placeholder="Billing Worker"
            aria-invalid={attempted && !!error}
            onChange={(event) => setDraft({ ...draft, name: event.currentTarget.value })}
          />
          {attempted && error && <FieldError>{error}</FieldError>}
        </Field>
        <Field className="gap-1.5 [&_[data-slot=field]]:flex-row-reverse [&_[data-slot=field]]:rounded-lg [&_[data-slot=field]]:border [&_[data-slot=field]]:p-2.5 [&_[data-slot=field]:has([aria-checked=true])]:border-foreground/30 [&_[data-slot=field]:has([aria-checked=true])]:bg-muted/70">
          <span className="text-sm font-medium">Type</span>
          <DescriptionChoices
            label="Type"
            value={draft.type}
            onChange={(type) => setDraft({ ...draft, type: type as KeyDraft["type"] })}
            options={[
              ["Secret", "Server calls with every scope."],
              ["Publishable", "Browser calls from domains you approve."],
            ]}
          />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">Create Key</Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}
