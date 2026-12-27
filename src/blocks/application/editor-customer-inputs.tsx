// Free ReUI c-radio-group-3 and c-field-1 with inline input addons.
// MIT (c) Keenthemes. Keep the label and description separate for readers.
import { useId, type ComponentProps } from "react";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export function DescriptionChoices({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [string, string])[];
  value: string;
  onChange: (next: string) => void;
}) {
  const id = useId();
  return (
    <RadioGroup aria-label={label} value={value} onValueChange={onChange} className="gap-1.5">
      {options.map(([title, detail], index) => (
        <Field key={title} orientation="horizontal" className="items-start gap-2">
          <RadioGroupItem
            aria-label={title}
            aria-describedby={id + index + "-info"}
            id={id + index}
            value={title}
          />
          <FieldContent className="min-w-0 gap-0.5">
            <FieldLabel className="cursor-pointer text-sm leading-5" htmlFor={id + index}>
              {title}
            </FieldLabel>
            <FieldDescription className="text-sm leading-5.5" id={id + index + "-info"}>
              {detail}
            </FieldDescription>
          </FieldContent>
        </Field>
      ))}
    </RadioGroup>
  );
}

export function PrefixedInput({
  addon,
  ...props
}: ComponentProps<typeof InputGroupInput> & { addon: React.ReactNode }) {
  return (
    <InputGroup>
      <InputGroupInput {...props} />
      <InputGroupAddon className="max-[360px]:text-xs">{addon}</InputGroupAddon>
    </InputGroup>
  );
}
