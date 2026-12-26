// Free ReUI c-select-1 and c-switch-1 composed with Field for the two settings sections.
import { useId, useRef, useState } from "react";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  defaults,
  loadPreferences,
  relayOptions,
  savePreferences,
  type RelaySettings,
} from "./sheet-settings-model";
import { SettingsForm, SettingsHint, type SettingsSheetProps } from "./sheet-settings-ui";

const row =
  "grid min-w-0 grid-cols-1 gap-1.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,11.5rem)] sm:items-center sm:gap-3";
const pickerLabels = {
  start: "Quiet window start",
  end: "Quiet window end",
  clock: "Region clock",
  channel: "Delivery channel",
  cadence: "Digest cadence",
  route: "Digest route",
  delay: "Escalation delay",
};

export default function SheetRelay({ onClose }: SettingsSheetProps) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [settings, setSettings] = useState(() => loadPreferences("relay"));
  const [submitted, setSubmitted] = useState(false);
  const invalid = submitted && !settings.label.trim();
  const patch = (value: Partial<RelaySettings>) =>
    setSettings((current) => ({ ...current, ...value }));

  function picker(key: keyof typeof relayOptions) {
    return (
      <Select
        value={settings[key]}
        disabled={key === "delay" && !settings.escalation}
        onValueChange={(value) => {
          if (value) patch({ [key]: value });
        }}
      >
        <SelectTrigger
          id={id + key}
          aria-label={pickerLabels[key]}
          className="w-full min-w-0 gap-1 px-2"
        >
          <SelectValue className="min-w-0 truncate" />
        </SelectTrigger>
        <SelectContent className="max-h-[min(18rem,var(--available-height,18rem))]">
          {relayOptions[key].map((value) => (
            <SelectItem key={value} value={value}>
              {value}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  function setting(key: Exclude<keyof typeof relayOptions, "start" | "end">, label: string) {
    return (
      <Field
        orientation="horizontal"
        className={row}
        data-disabled={key === "delay" && !settings.escalation}
      >
        <FieldLabel htmlFor={id + key}>{label}</FieldLabel>
        {picker(key)}
      </Field>
    );
  }

  function toggle(key: "workdays" | "escalation" | "retry", label: string) {
    return (
      <Field orientation="horizontal" className={row}>
        <div className="flex min-w-0 items-center gap-1">
          <FieldLabel htmlFor={id + key}>{label}</FieldLabel>
          {key === "escalation" && (
            <SettingsHint label={label}>
              Escalate urgent notifications that still need a response after the selected delay.
            </SettingsHint>
          )}
        </div>
        <Switch
          id={id + key}
          aria-label={label}
          checked={settings[key]}
          onCheckedChange={(checked) => patch({ [key]: checked })}
        />
      </Field>
    );
  }

  return (
    <SettingsForm
      label="Save Settings"
      reset={() => {
        setSubmitted(false);
        setSettings(defaults.relay);
      }}
      submit={(event) => {
        event.preventDefault();
        setSubmitted(true);
        if (!settings.label.trim()) {
          input.current?.focus();
          return;
        }
        savePreferences("relay", { ...settings, label: settings.label.trim() });
        onClose();
      }}
    >
      <section className="grid min-w-0 grid-cols-1 gap-5" aria-labelledby={id + "delivery"}>
        <h3 id={id + "delivery"} className="font-semibold text-muted-foreground">
          Delivery
        </h3>
        <Field orientation="horizontal" className={row} data-invalid={invalid}>
          <FieldLabel htmlFor={id + "label"}>Panel Label</FieldLabel>
          <div className="grid min-w-0 gap-1.5">
            <Input
              id={id + "label"}
              ref={input}
              value={settings.label}
              required
              aria-invalid={invalid}
              aria-describedby={invalid ? id + "error" : undefined}
              onChange={(event) => patch({ label: event.currentTarget.value })}
            />
            {invalid && <FieldError id={id + "error"}>Enter a panel label.</FieldError>}
          </div>
        </Field>
        <Field orientation="horizontal" className={row}>
          <div className="flex min-w-0 items-center gap-1">
            <FieldLabel htmlFor={id + "start"}>Quiet Window</FieldLabel>
            <SettingsHint label="Quiet Window">
              Pause delivery between these times in the selected region. The end can fall on the
              next day.
            </SettingsHint>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 tabular-nums">
            {picker("start")}
            <span className="text-muted-foreground">to</span>
            {picker("end")}
          </div>
        </Field>
        {setting("clock", "Region Clock")}
        {setting("channel", "Delivery Channel")}
        {setting("cadence", "Digest Cadence")}
        {toggle("workdays", "Workdays Only")}
      </section>
      <section className="mt-1 grid min-w-0 grid-cols-1 gap-5" aria-labelledby={id + "routing"}>
        <h3 id={id + "routing"} className="font-semibold text-muted-foreground">
          Routing
        </h3>
        {setting("route", "Digest Route")}
        {toggle("escalation", "Priority Escalation")}
        {setting("delay", "Escalation Delay")}
        {toggle("retry", "Retry Failed Sends")}
      </section>
    </SettingsForm>
  );
}
