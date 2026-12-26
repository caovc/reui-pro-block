import { useId, useState } from "react";
import { Plus, Save } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import { STRATA_OWNERS, STRATA_SERVICES, strataService } from "@/templates/workflow/strata-domain";
import {
  SLO_OBJECTIVES,
  SLO_WINDOWS,
  type SloWindowDays,
} from "@/templates/workflow/strata-slo-engine";
import {
  blankObjective,
  compactCount,
  estimateBudget,
  eventUnit,
  indicatorNames,
  thresholdFor,
  type ObjectiveDraft,
} from "./technical-slo-model";

const alerts = [
  ["alertsEnabled", "Burn alerts", "Notify #sre-oncall."],
  ["fastBurnEnabled", "Page on fast burn", "Over 14.4× for 1 hour or 6× for 6 hours."],
  ["slowBurnEnabled", "Ticket on slow burn", "Over 1× for 3 days."],
] as const;

const examples = {
  availability: "Requests completed without a server error",
  latency: "Requests completed within the latency threshold",
  correctness: "Records that reconcile on the first attempt",
  freshness: "Samples delivered before the freshness deadline",
};

function Presets({
  label,
  values,
  suffix,
  selected,
  onChange,
}: {
  label: string;
  values: readonly number[];
  suffix: string;
  selected: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <Field className="gap-2">
      <FieldLabel id={id}>{label}</FieldLabel>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        spacing={0}
        className="w-full min-w-0"
        aria-labelledby={id}
        value={String(selected)}
        onValueChange={(value) => value && onChange(Number(value))}
      >
        {values.map((value) => (
          <ToggleGroupItem
            key={value}
            value={String(value)}
            className="min-w-0 flex-1 px-1! text-xs tabular-nums max-[360px]:text-[11px]"
          >
            {value}
            {suffix}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  );
}

export function ObjectiveForm({
  value,
  onSave,
  onCancel,
}: {
  value?: ObjectiveDraft;
  onSave: (draft: ObjectiveDraft) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(() => value ?? blankObjective());
  const id = useId();
  const field = (name: string) => `${id}-${name}`;
  const update = (changes: Partial<ObjectiveDraft>) =>
    setDraft((current) => ({ ...current, ...changes }));
  const { time, allowance } = estimateBudget(draft);
  const metric = thresholdFor(draft.indicator);
  const valid =
    Boolean(draft.name.trim()) &&
    (!metric ||
      (draft.threshold !== null && Number.isInteger(draft.threshold) && draft.threshold > 0));
  const objectives =
    value && !SLO_OBJECTIVES.some((pct) => pct === value.objectivePct)
      ? [value.objectivePct, ...SLO_OBJECTIVES]
      : SLO_OBJECTIVES;

  return (
    <form
      noValidate
      aria-label={value ? "Edit objective" : "Create objective"}
      className="flex min-w-0 flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onSave({ ...draft, name: draft.name.trim(), goodEvent: draft.goodEvent.trim() });
      }}
    >
      <FieldSet className="gap-3">
        <FieldLegend className="mb-0 text-sm font-semibold">Definition</FieldLegend>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor={field("name")}>Name</FieldLabel>
            <Input
              id={field("name")}
              placeholder="Checkout API availability"
              value={draft.name}
              onChange={(e) => update({ name: e.target.value })}
              autoFocus={!value}
              required
            />
          </Field>
          <div className="grid min-w-0 grid-cols-2 gap-3 max-[360px]:grid-cols-1">
            <Field className="min-w-0">
              <FieldLabel htmlFor={field("service")}>Service</FieldLabel>
              <Select
                value={draft.serviceId}
                onValueChange={(serviceId) => {
                  const follow = strataService(draft.serviceId)?.ownerId === draft.ownerId;
                  update({
                    serviceId,
                    ownerId: follow
                      ? (strataService(serviceId)?.ownerId ?? draft.ownerId)
                      : draft.ownerId,
                  });
                }}
              >
                <SelectTrigger id={field("service")} className="w-full min-w-0">
                  <SelectValue>{draft.serviceId}</SelectValue>
                </SelectTrigger>
                <SelectContent position="popper" className="reui-reference">
                  {STRATA_SERVICES.map(({ id, name }) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor={field("indicator")}>Indicator</FieldLabel>
              <Select
                value={draft.indicator}
                onValueChange={(next) => {
                  const indicator = next as ObjectiveDraft["indicator"];
                  update({ indicator, threshold: thresholdFor(indicator)?.initial ?? null });
                }}
              >
                <SelectTrigger id={field("indicator")} className="w-full min-w-0">
                  <SelectValue>{indicatorNames[draft.indicator]}</SelectValue>
                </SelectTrigger>
                <SelectContent position="popper" className="reui-reference">
                  {Object.entries(indicatorNames).map(([key, name]) => (
                    <SelectItem key={key} value={key}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          {metric && (
            <Field>
              <FieldLabel htmlFor={field("threshold")}>Threshold ({metric.unit})</FieldLabel>
              <NumberField
                id={field("threshold")}
                key={draft.indicator}
                value={draft.threshold}
                min={1}
                step={metric.step}
                onValueChange={(threshold) => update({ threshold })}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement aria-label="Decrease threshold" />
                  <NumberFieldInput aria-label={`Threshold (${metric.unit})`} />
                  <NumberFieldIncrement aria-label="Increase threshold" />
                </NumberFieldGroup>
              </NumberField>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor={field("event")}>Good Event</FieldLabel>
            <Textarea
              id={field("event")}
              rows={2}
              value={draft.goodEvent}
              onChange={(e) => update({ goodEvent: e.target.value })}
              placeholder={examples[draft.indicator]}
            />
          </Field>
        </FieldGroup>
      </FieldSet>

      <FieldSet className="gap-3">
        <FieldLegend className="mb-0 text-sm font-semibold">Target</FieldLegend>
        <Presets
          label="Objective"
          suffix="%"
          values={objectives}
          selected={draft.objectivePct}
          onChange={(objectivePct) => update({ objectivePct })}
        />
        <Presets
          label="Rolling Window"
          suffix=" days"
          values={SLO_WINDOWS}
          selected={draft.windowDays}
          onChange={(days) => update({ windowDays: days as SloWindowDays })}
        />
        <p role="status" className="text-sm leading-5 text-muted-foreground">
          Allows <strong className="font-medium text-foreground">{time}</strong> of full outage, or
          about{" "}
          <strong className="font-medium text-foreground">
            {compactCount.format(allowance)} {eventUnit(draft)}
          </strong>{" "}
          failing, every {draft.windowDays} days.
        </p>
      </FieldSet>
      <FieldSet className="gap-4">
        <FieldLegend className="mb-0 text-sm font-semibold">Alerting</FieldLegend>
        {alerts.map(([key, label, description]) => (
          <Field key={key} orientation="horizontal" className="items-start justify-between">
            <div className="min-w-0 space-y-1">
              <FieldLabel htmlFor={field(key)}>{label}</FieldLabel>
              <FieldDescription id={field(key + "-help")}>{description}</FieldDescription>
            </div>
            <Switch
              id={field(key)}
              checked={draft[key]}
              aria-describedby={field(key + "-help")}
              onCheckedChange={(checked) => update({ [key]: checked })}
              disabled={key !== "alertsEnabled" && !draft.alertsEnabled}
            />
          </Field>
        ))}
      </FieldSet>
      <FieldSet className="gap-3">
        <FieldLegend className="mb-0 text-sm font-semibold">Ownership</FieldLegend>
        <Field>
          <FieldLabel htmlFor={field("owner")}>Owner</FieldLabel>
          <Select value={draft.ownerId} onValueChange={(ownerId) => update({ ownerId })}>
            <SelectTrigger className="w-full" id={field("owner")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" className="reui-reference">
              {STRATA_OWNERS.map(({ id, name }) => (
                <SelectItem key={id} value={id}>
                  <Avatar aria-hidden className="size-5 text-[10px]">
                    <AvatarFallback>
                      {name
                        .split(" ")
                        .map((piece) => piece[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldSet>
      <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 flex flex-wrap items-center justify-end gap-2 border-t bg-background px-4 py-3 sm:-right-5 sm:-bottom-5 sm:-mx-5 sm:-mb-5 sm:px-5">
        <span className="mr-auto hidden text-xs text-muted-foreground sm:inline">
          {time} per {draft.windowDays} days
        </span>
        <Button type="button" variant="outline" onClick={onCancel}>
          {value ? "Discard" : "Cancel"}
        </Button>
        <Button type="submit" disabled={!valid}>
          {value ? (
            <>
              <Save />
              Save Changes
            </>
          ) : (
            <>
              <Plus />
              Create SLO
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
