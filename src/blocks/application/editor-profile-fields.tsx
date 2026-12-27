// Official free ReUI c-combobox-12, MIT (c) Keenthemes.
// https://reui.io/r/radix-nova/c-combobox-12.json
// Keep the upstream chip, anchor and function-child list. Values are controlled by the draft.
import { type ReactNode } from "react";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Hint } from "./wizard-billing-fields";
import { specialties } from "./editor-profile-model";

export function ProfileRow({
  id,
  label,
  hint,
  error,
  children,
}: {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <Field
      data-invalid={!!error}
      className="min-w-0 gap-2 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-center sm:gap-6"
    >
      <div className="flex items-center gap-2">
        {id ? (
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
        ) : (
          <span className="font-medium">{label}</span>
        )}
        {hint && <Hint name={label + " details"} detail={hint} />}
      </div>
      <div className="min-w-0">
        {children}
        {error && (
          <FieldError className="mt-1" id={id + "-error"}>
            {error}
          </FieldError>
        )}
      </div>
    </Field>
  );
}

export function SpecialtyPicker({
  id,
  value,
  onChange,
  items = specialties,
  label = "Specialties",
  placeholder = "Add specialties...",
  empty = "No specialties found.",
  "aria-invalid": invalid,
  "aria-describedby": describedBy,
}: {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  items?: string[];
  label?: string;
  placeholder?: string;
  empty?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const anchor = useComboboxAnchor();
  return (
    <Combobox
      multiple
      autoHighlight
      items={items}
      value={value}
      onValueChange={(next, details) => {
        // Escape dismisses the picker. If selection already closed it, the
        // combobox would otherwise clear every chip on the same keystroke.
        if (details.reason === "escape-key") {
          details.cancel();
          return;
        }
        onChange(next);
      }}
    >
      <ComboboxChips ref={anchor} className="w-full min-w-0">
        <ComboboxValue>
          {(chosen: string[]) => (
            <>
              {chosen.map((item) => (
                <ComboboxChip key={item} removeLabel={"Remove " + item}>
                  {item}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                id={id}
                aria-label={label}
                placeholder={placeholder}
                aria-invalid={invalid}
                aria-describedby={describedBy}
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor} className="reui-reference">
        <ComboboxEmpty>{empty}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {item}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
