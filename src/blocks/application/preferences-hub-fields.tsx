// Free c-radio-group-3 Field/FieldContent pattern, used for role and scope choices.
// https://reui.io/r/radix-nova/c-radio-group-3.json, MIT (c) Keenthemes.
import { Badge } from "@/components/reui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SettingsFields, SettingsRow } from "./dialog-variants/workspace/settings-panel";
import { EmailStatus } from "./preferences-personal-fields";
import {
  hubDefaults,
  roleChoices,
  scopeChoices,
  type HubField,
  type HubKey,
  type HubValues,
} from "./preferences-hub-sections";

export function HubControl({
  field,
  values,
  change,
  idPrefix,
  error,
}: {
  field: HubField;
  values: HubValues;
  change: (id: HubKey, value: boolean | string) => void;
  idPrefix: string;
  error?: string;
}) {
  const id = idPrefix + "-" + field.id;
  if (field.id === "role")
    return (
      <SettingsRow title={field.label} description={field.description}>
        <RadioGroup
          aria-label="Default Role"
          value={values.role}
          onValueChange={(value) => change("role", value)}
          className="gap-3"
        >
          {roleChoices.map(([name, description], index) => (
            <Field key={name} orientation="horizontal" className="items-start gap-2">
              <RadioGroupItem
                id={id + name}
                value={name}
                onKeyDownCapture={(event) => {
                  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
                  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                  // Move focus and selection together, even if keyup precedes deferred radio focus.
                  const step = event.key === "ArrowDown" ? 1 : -1;
                  const next =
                    roleChoices[(index + step + roleChoices.length) % roleChoices.length][0];
                  const control = event.currentTarget.ownerDocument.getElementById(id + next);
                  if (!control) return;
                  event.preventDefault();
                  event.stopPropagation();
                  change("role", next);
                  control.focus();
                }}
                aria-describedby={id + name + "-description"}
              />
              <FieldContent className="min-w-0">
                <FieldLabel htmlFor={id + name}>{name}</FieldLabel>
                <FieldDescription id={id + name + "-description"}>{description}</FieldDescription>
              </FieldContent>
            </Field>
          ))}
        </RadioGroup>
      </SettingsRow>
    );
  if (field.id === "read")
    return (
      <SettingsRow title={field.label} invalid={!!error}>
        <div role="group" aria-label="API key scopes" className="space-y-2">
          {scopeChoices.map(([key, label, description]) => {
            const control = idPrefix + "-" + key;
            return (
              <Field key={key} orientation="horizontal" className="items-start gap-2">
                <Checkbox
                  id={control}
                  checked={values[key]}
                  onCheckedChange={(state) => change(key, state === true)}
                  aria-describedby={control + "-description" + (error ? " " + id + "-error" : "")}
                  aria-invalid={!!error}
                />
                <FieldContent className="min-w-0">
                  <FieldLabel htmlFor={control}>{label}</FieldLabel>
                  <FieldDescription id={control + "-description"}>{description}</FieldDescription>
                </FieldContent>
              </Field>
            );
          })}
          {error && <FieldError id={id + "-error"}>{error}</FieldError>}
        </div>
      </SettingsRow>
    );
  const badge =
    field.id === "email" ? (
      <EmailStatus verified={values.email.trim().toLowerCase() === hubDefaults.email} />
    ) : field.id === "emailRequired" && values.emailRequired ? (
      <Badge variant="warning-light" size="sm">
        Required
      </Badge>
    ) : undefined;
  return (
    <SettingsFields
      idPrefix={idPrefix}
      fields={[{ ...field, badge, error }]}
      value={values}
      onValueChange={(_, value) => change(field.id, value)}
    />
  );
}
