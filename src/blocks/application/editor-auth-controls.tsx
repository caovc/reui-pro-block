// Adapted from free ReUI c-switch-1, c-checkbox-9, c-radio-group-3,
// c-select-1 and c-alert-2 (MIT, Keenthemes). Use controlled fields so that
// switching tabs does not reset another section's draft.
import { Info, TriangleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { usePolicy } from "./editor-auth-context";
import type { RuleKey } from "./editor-auth-model";

export function Rules({ children }: { children: ReactNode }) {
  return <Card className="min-w-0 gap-0 divide-y py-0 shadow-none">{children}</Card>;
}

type Caption = { label: string; description?: string; tag?: string };
export function RuleRow({
  label,
  description,
  tag,
  control,
  children,
  muted,
  disabled,
  htmlFor,
}: Caption & {
  control?: ReactNode;
  children?: ReactNode;
  muted?: boolean;
  disabled?: boolean;
  htmlFor?: string;
}) {
  const title = (
    <>
      {label}
      {tag && (
        <Badge size="sm" variant={tag === "Beta" ? "warning-light" : "default"}>
          {tag}
        </Badge>
      )}
    </>
  );
  return (
    <div className={cn("min-w-0 space-y-3 px-5 py-4 max-[359px]:px-3", muted && "bg-muted/30")}>
      <Field
        orientation="horizontal"
        data-disabled={disabled || undefined}
        className={cn("flex-wrap items-center gap-3", disabled && "opacity-50")}
      >
        <FieldContent className="min-w-0 basis-40 gap-0.5">
          {htmlFor ? (
            <FieldLabel htmlFor={htmlFor} className="flex-wrap text-sm leading-5">
              {title}
            </FieldLabel>
          ) : (
            <FieldTitle className="flex-wrap text-sm leading-5">{title}</FieldTitle>
          )}
          {description && (
            <FieldDescription className="text-sm leading-5.5">{description}</FieldDescription>
          )}
        </FieldContent>
        {control}
      </Field>
      {children}
    </div>
  );
}
export function ToggleRule({
  name,
  disabled,
  children,
  ...caption
}: Caption & {
  name: RuleKey<boolean>;
  disabled?: boolean;
  muted?: boolean;
  children?: ReactNode;
}) {
  const { policy, update } = usePolicy();
  const id = useId();
  return (
    <RuleRow
      {...caption}
      htmlFor={id}
      disabled={disabled}
      control={
        <Switch
          id={id}
          size="sm"
          aria-label={caption.label}
          disabled={disabled}
          checked={policy[name]}
          onCheckedChange={(checked) => update(name, checked)}
        />
      }
    >
      {children}
    </RuleRow>
  );
}

export function CheckRule({ name, label, description }: Caption & { name: RuleKey<boolean> }) {
  const { policy, update } = usePolicy();
  const id = useId();
  return (
    <Field orientation="horizontal" className="items-start gap-2">
      <Checkbox
        id={id}
        className="mt-0.5"
        checked={policy[name]}
        onCheckedChange={(checked) => update(name, checked === true)}
      />
      <FieldContent className="gap-0">
        <FieldLabel htmlFor={id} className="text-xs leading-4.5 font-normal">
          {label}
        </FieldLabel>
        <FieldDescription className="text-xs leading-4.5">{description}</FieldDescription>
      </FieldContent>
    </Field>
  );
}

export function SelectRule({
  name,
  label,
  options,
}: {
  name: RuleKey<string>;
  label: string;
  options: string[];
}) {
  const { policy, update } = usePolicy();
  return (
    <Select
      value={policy[name]}
      onValueChange={(value) => {
        if (value && options.includes(value)) update(name, value);
      }}
    >
      <SelectTrigger aria-label={label} size="sm" className="min-w-28 max-w-full text-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
export function NumericRule({
  name,
  label,
  max,
  min = 1,
}: {
  name: RuleKey<string>;
  label: string;
  max: number;
  min?: number;
}) {
  const { policy, update } = usePolicy();
  return (
    <Input
      type="number"
      aria-label={label}
      min={min}
      max={max}
      inputMode="numeric"
      value={policy[name]}
      className="h-8 w-22 tabular-nums"
      onChange={(event) => update(name, event.target.value)}
    />
  );
}
export function RadioRules({
  name,
  label,
  options,
}: {
  name: "enumeration" | "lockoutType";
  label: string;
  options: Caption[];
}) {
  const { policy, update } = usePolicy();
  const id = useId();
  return (
    <RadioGroup
      aria-label={label}
      value={policy[name]}
      onValueChange={(value) => {
        if (value) update(name, value);
      }}
      className="gap-3"
    >
      {options.map((option, index) => (
        <Field key={option.label} orientation="horizontal" className="items-start gap-2">
          <RadioGroupItem id={id + index} value={option.label} />
          <FieldContent className="min-w-0 gap-0.5">
            <FieldLabel htmlFor={id + index}>{option.label}</FieldLabel>
            <FieldDescription>{option.description}</FieldDescription>
          </FieldContent>
        </Field>
      ))}
    </RadioGroup>
  );
}
export function PolicyNote({
  label,
  children,
  caution = false,
}: {
  label: string;
  children: ReactNode;
  caution?: boolean;
}) {
  return (
    <Alert variant={caution ? "warning" : "info"} role="note">
      {caution ? <TriangleAlert /> : <Info />}
      <AlertTitle>{label}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
