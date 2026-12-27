// ReUI c-dropdown-menu-1 and c-number-field-1 with local preferences per tile.
import { useId, useState } from "react";
import {
  Ellipsis,
  Pin,
  PinOff,
  Settings,
  Share2,
  Trash2,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
} from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "./dash-shared";
import { Choice } from "./wizard-billing-fields";
import { CopyValue } from "./technical-inspector";
import { MetricMenu } from "./metrics-gauge-menu";
import { matchesRule, type MetricPreferences, type MetricRule } from "./metrics-overview-model";

export function MetricAlert({
  title,
  name,
  value,
  unit,
  rule,
  returnTo,
  onChange,
  onClose,
  max = 999_999_999_999,
  precision = 2,
}: {
  title: string;
  name: string;
  value: number;
  unit?: string;
  rule?: MetricRule;
  returnTo?: HTMLElement | null;
  onChange: (next: MetricRule | undefined) => void;
  onClose: () => void;
  max?: number;
  precision?: number;
}) {
  const [direction, setDirection] = useState<MetricRule["direction"]>(
    rule?.direction ?? "At least",
  );
  const [threshold, setThreshold] = useState<number | null>(rule?.threshold ?? value);
  const next =
    threshold !== null && Number.isFinite(threshold) && threshold >= 0 && threshold <= max
      ? { direction, threshold }
      : undefined;
  const save = (entry?: MetricRule) => {
    onChange(entry);
    onClose();
  };
  return (
    <DashboardDialog
      title={title}
      description={
        name +
        " · " +
        value.toLocaleString("en-US") +
        (unit ? " " + unit : "") +
        " now. This alert only runs in this preview."
      }
      returnTo={returnTo}
      onClose={onClose}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (next) save(next);
        }}
      >
        <Choice
          label="Condition"
          value={direction}
          options={["At least", "At most"] as const}
          change={setDirection}
        />
        <NumberField
          value={threshold}
          onValueChange={setThreshold}
          min={0}
          max={max}
          format={{ maximumFractionDigits: precision }}
          step={precision === 0 ? 1 : 10 ** -precision}
        >
          <NumberFieldScrubArea label="Threshold" />
          <NumberFieldGroup>
            <NumberFieldDecrement aria-label="Decrease threshold" />
            <NumberFieldInput aria-label="Threshold" />
            <NumberFieldIncrement aria-label="Increase threshold" />
          </NumberFieldGroup>
        </NumberField>
        <p role="status" className="text-xs text-muted-foreground">
          {!next
            ? "Enter a threshold."
            : matchesRule(value, next)
              ? "Threshold reached."
              : "Waiting for this threshold."}
        </p>
        <DialogFooter className="flex-wrap">
          {rule && (
            <Button
              type="button"
              variant="destructive"
              className="sm:me-auto"
              onClick={() => save()}
            >
              Remove alert
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!next} type="submit">
            Save alert
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

type PreferenceProps = {
  settings: MetricPreferences;
  onChange: (next: MetricPreferences) => void;
};

export function Preferences({
  settings,
  onChange,
  onClose,
  returnTo,
  taken,
}: PreferenceProps & { onClose: () => void; returnTo: HTMLElement | null; taken: string[] }) {
  const id = useId();
  const [name, setName] = useState(settings.name);
  const [trend, setTrend] = useState(settings.showTrend !== false);
  const title = name.trim();
  const error = !title
    ? "Enter a card name."
    : taken.some((label) => label.toLowerCase() === title.toLowerCase())
      ? "Choose a unique card name."
      : "";
  return (
    <DashboardDialog
      title="Settings"
      description={"Update " + settings.name + " in this preview."}
      onClose={onClose}
      returnTo={returnTo}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!error) {
            onChange({ ...settings, name: title, showTrend: trend });
            onClose();
          }
        }}
      >
        <Field>
          <FieldLabel htmlFor={id}>Card name</FieldLabel>
          <Input
            id={id}
            value={name}
            maxLength={40}
            onChange={(event) => setName(event.currentTarget.value)}
            aria-invalid={!!error}
          />
          {error && (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          )}
        </Field>
        <Field orientation="horizontal">
          <FieldLabel htmlFor={id + "-trend"}>Show trends</FieldLabel>
          <Switch id={id + "-trend"} checked={trend} onCheckedChange={setTrend} />
        </Field>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!!error} type="submit">
            Save changes
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

type Panel = { action: "settings" | "remove" | "share" | "alert"; anchor: HTMLElement | null };
export function MetricActions({
  settings,
  onChange,
  value,
  summary,
  unit,
  taken = [],
  solid = false,
  outlined = false,
  subject,
}: PreferenceProps & {
  value: number;
  summary: string;
  unit?: string;
  taken?: string[];
  solid?: boolean;
  outlined?: boolean;
  subject?: string;
}) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [feedback, setFeedback] = useState("");
  const { name, pinned, rule } = settings;
  const open = (action: Panel["action"]) => (anchor: HTMLElement | null) => {
    setFeedback("");
    setPanel({ action, anchor });
  };
  const close = () => setPanel(null);
  const shared = { onClose: close, returnTo: panel?.anchor ?? null };
  const text = name + "\n" + summary;
  return (
    <div className="flex shrink-0 items-center gap-1">
      {pinned && <Pin className="size-3" role="img" aria-label="Pinned to dashboard" />}
      {rule && (
        <TriangleAlert
          className={cn(
            "size-3.5",
            matchesRule(value, rule) && (!solid ? "text-destructive" : "fill-white/20"),
          )}
          role="img"
          aria-label={matchesRule(value, rule) ? "Threshold reached" : "Alert active"}
        />
      )}
      <MetricMenu
        label={name + " actions"}
        triggerIcon={Ellipsis}
        triggerVariant={outlined ? "outline" : "ghost"}
        className={cn(
          "size-7 [&_svg]:size-4",
          !outlined && "-me-1.5",
          solid &&
            "text-white/70 hover:bg-white/15 hover:text-white aria-expanded:bg-white/15 aria-expanded:text-white",
        )}
        contentClassName="w-48"
        items={[
          { name: "Settings", icon: Settings, dialog: true, run: open("settings") },
          {
            name: rule ? "Edit Alert" : "Add Alert",
            icon: TriangleAlert,
            dialog: true,
            run: open("alert"),
          },
          {
            name: pinned ? "Unpin from Dashboard" : "Pin to Dashboard",
            icon: pinned ? PinOff : Pin,
            run: () => onChange({ ...settings, pinned: !pinned }),
          },
          { name: "Share", icon: Share2, dialog: true, run: open("share") },
          {
            name: "Remove",
            icon: Trash2,
            separator: true,
            destructive: true,
            dialog: true,
            run: open("remove"),
          },
        ]}
      />
      {panel?.action === "settings" && (
        <Preferences settings={settings} onChange={onChange} taken={taken} {...shared} />
      )}
      {panel?.action === "alert" && (
        <MetricAlert
          title={rule ? "Edit Alert" : "Add Alert"}
          name={subject ?? name}
          value={value}
          unit={unit}
          rule={rule}
          max={unit === "%" ? 100 : undefined}
          precision={unit ? 2 : 0}
          onChange={(next) => onChange({ ...settings, rule: next })}
          {...shared}
        />
      )}
      {panel?.action === "share" && (
        <DashboardDialog
          title="Share"
          description="Copy this snapshot. Nothing is sent from this preview."
          {...shared}
        >
          <div className="flex min-w-0 items-start justify-between gap-3 rounded-lg border p-3">
            <p className="min-w-0 text-sm break-words whitespace-pre-line select-text">{text}</p>
            <CopyValue
              label="Copy snapshot"
              value={text}
              onCopy={() => setFeedback("Snapshot copied.")}
              onCopyError={() => setFeedback("Select the snapshot to copy it manually.")}
            />
          </div>
          {feedback && (
            <p role="status" className="text-xs">
              {feedback}
            </p>
          )}
          <DialogFooter>
            <Button type="button" onClick={close}>
              Done
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
      {panel?.action === "remove" && (
        <RemoveMetric settings={settings} onChange={onChange} {...shared} />
      )}
    </div>
  );
}

export function RemoveMetric({
  settings,
  onChange,
  onClose,
  returnTo,
}: PreferenceProps & { onClose: () => void; returnTo: HTMLElement | null }) {
  return (
    <DashboardDialog
      title={"Remove " + settings.name + "?"}
      description="This hides the card in this preview. You can restore it with its settings."
      onClose={onClose}
      returnTo={returnTo}
    >
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={() => {
            onClose();
            onChange({ ...settings, removed: true });
          }}
        >
          Remove
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export function RestoreMetric({ settings, onChange }: PreferenceProps) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed p-3 text-sm"
    >
      <span className="wrap-anywhere">{settings.name} removed</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={"Restore " + settings.name}
        onClick={() => onChange({ ...settings, removed: false })}
      >
        <Undo2 />
        Undo
      </Button>
    </div>
  );
}
