// Dialog + Field follow the free c-dialog-1 and c-field-1 examples. The wizard
// supplies ReUI's select, date picker and tooltips for both UI foundations.
import { useId, useRef, useState } from "react";
import { Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldLabel, FieldDescription, FieldError, FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Choice, DateChoice, Hint } from "./wizard-billing-fields";
import {
  reviewRows,
  reviewSection,
  verificationGroups,
  type Profile,
  type ReviewControl,
  type Section,
} from "./editor-verification-model";

function DetailField({
  field,
  value,
  change,
  error,
}: {
  field: ReviewControl;
  value: string;
  change: (value: string) => void;
  error?: string;
}) {
  const id = useId();
  const { key, label, type, options, hint, readOnly } = field;
  if (options) return <Choice {...{ label, value, change, options }} />;
  if (type === "date") return <DateChoice {...{ label, value, change, error }} />;
  const attributes = {
    id,
    value,
    autoComplete: "off",
    required: !readOnly,
    readOnly,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? id + "-error" : undefined,
  };
  return (
    <Field className="min-w-0 gap-2" data-invalid={Boolean(error)}>
      <div className="flex min-w-0 items-center gap-1.5">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {hint && <Hint name={label + " info"} detail={hint} />}
      </div>
      {type === "textarea" ? (
        <Textarea
          {...attributes}
          maxLength={500}
          className="min-h-24 resize-y"
          onChange={(event) => change(event.target.value)}
        />
      ) : (
        <Input
          {...attributes}
          type={type ?? "text"}
          data-field={key}
          className="min-w-0 read-only:bg-muted/40"
          maxLength={key === "descriptor" ? 22 : type === "url" ? 2048 : 160}
          onChange={(event) => {
            if (!readOnly) change(event.target.value);
          }}
        />
      )}
      {key === "product" && (
        <FieldDescription>
          Shown to reviewers when the business profile is checked.
        </FieldDescription>
      )}
      {error && <FieldError id={id + "-error"}>{error}</FieldError>}
    </Field>
  );
}

export function VerificationForm({
  section,
  profile,
  onSave,
  onCancel,
}: {
  section: Section;
  profile: Profile;
  onSave: (next: Profile) => void;
  onCancel: () => void;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(profile);
  const [submitted, setSubmitted] = useState(false);
  const result = reviewSection(profile, section, draft);
  const { editor, intro } = verificationGroups[section];
  return (
    <form
      ref={form}
      noValidate
      className="flex max-h-[90svh] min-h-0 min-w-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (!Object.keys(result.errors).length) onSave(result.profile);
        else
          requestAnimationFrame(() => {
            const invalid = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
            invalid?.focus();
            invalid?.scrollIntoView({ block: "center" });
          });
      }}
    >
      <DialogHeader className="shrink-0 gap-1 border-b px-5 py-4 pr-10 text-left">
        <DialogTitle>{editor}</DialogTitle>
        <DialogDescription>{intro}</DialogDescription>
      </DialogHeader>
      <FieldGroup className="min-h-0 min-w-0 gap-6 overflow-y-auto px-4 py-5 sm:px-5">
        {reviewRows[section].map((row) => (
          <div
            key={row[0].key}
            className={
              "grid min-w-0 shrink-0 grid-cols-1 items-start gap-4 " +
              (row.length === 3
                ? "sm:grid-cols-[1.4fr_0.8fr_1fr]"
                : row.length === 2
                  ? "sm:grid-cols-2"
                  : "") +
              (row[0].key === "owner" ? " mt-4" : "")
            }
          >
            {row.map((field) => (
              <DetailField
                key={field.key}
                field={field}
                value={draft[field.key]}
                change={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
                error={submitted ? result.errors[field.key] : undefined}
              />
            ))}
          </div>
        ))}
      </FieldGroup>
      <DialogFooter className="mx-0 mb-0 shrink-0 px-5">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          <Save />
          Save changes
        </Button>
      </DialogFooter>
    </form>
  );
}
