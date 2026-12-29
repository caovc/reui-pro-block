import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Field, FieldLabel } from "@/components/ui/field";
import { Fragment, type ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { initials, type Stage } from "./pipeline-record-model";

export function StageBadge({ stage }: { stage: Stage }) {
  const tones = {
    Qualified: "secondary",
    Discovery: "secondary",
    Proposal: "focus-light",
    Negotiation: "warning-light",
    "Closed Won": "success-light",
    "Closed Lost": "destructive-light",
  } as const;
  return (
    <Badge variant={tones[stage]} className="h-5 rounded-md px-1.5 text-xs">
      {stage}
    </Badge>
  );
}
export function Initial({ name, className }: { name: string; className?: string }) {
  return (
    <Avatar title={name} className={cn("size-6 shrink-0 border text-muted-foreground", className)}>
      <AvatarFallback className="bg-muted text-[0.7em] text-muted-foreground">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
export function SalesTeam({ names }: { names: readonly string[] }) {
  return (
    <AvatarGroup className="-space-x-1">
      {names.map((name) => (
        <Initial name={name} key={name} />
      ))}
    </AvatarGroup>
  );
}
export function SalesFields({
  pairs,
  className,
}: {
  pairs: [string, ReactNode][];
  className?: string;
}) {
  return (
    <dl
      className={cn(
        "grid grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm leading-5 [overflow-wrap:anywhere]",
        className,
      )}
    >
      {pairs.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
export function Dot() {
  return (
    <span aria-hidden className="mx-1.5 text-muted-foreground/40">
      •
    </span>
  );
}

export function Quantity({
  value,
  label,
  max,
  change,
}: {
  value: number;
  label: string;
  max: number;
  change: (value: number) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={"input-" + label}>{label}</FieldLabel>
      <NumberField
        id={"input-" + label}
        value={value}
        onValueChange={(v) => change(v ?? 0)}
        min={0}
        max={max}
        step={1}
      >
        <NumberFieldGroup>
          {label === "Amount" && <span className="ps-2 text-muted-foreground">$</span>}
          <NumberFieldInput
            className="min-w-0 text-left"
            aria-label={label === "Amount" ? "Amount in US dollars" : label}
          />
          <span className="pe-2 text-xs text-muted-foreground">
            {label === "Amount" ? "USD" : "%"}
          </span>
        </NumberFieldGroup>
      </NumberField>
    </Field>
  );
}

// Keep updates in flow. A popup over the next sheet can intercept its footer buttons.
export function PipelineNotice({ message }: { message: string }) {
  return (
    <p
      role="status"
      aria-label="Deal update"
      aria-atomic="true"
      className="mx-3 mt-2 text-xs wrap-anywhere text-muted-foreground empty:sr-only sm:mx-4"
    >
      {message}
    </p>
  );
}
