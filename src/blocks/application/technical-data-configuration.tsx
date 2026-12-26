import { type ReactNode, useId, useState } from "react";
import { PlugZap } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FrameTitle, FramePanel, FrameFooter } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STRATA_OWNERS } from "@/templates/workflow/strata-domain";
import {
  type Connection,
  type Configuration,
  configurationErrors,
  intervals,
  configuration,
} from "./technical-data-model";
import { Choice } from "./technical-data-fields";

const environments = ["Production", "Staging", "Sandbox"] as const;

export function ConfigurationFields({
  source,
  draft,
  edit,
  errors,
  children,
}: {
  source: Connection;
  draft: Configuration;
  edit: (change: Partial<Configuration>) => void;
  errors: ReturnType<typeof configurationErrors>;
  children?: ReactNode;
}) {
  const prefix = useId();
  const cadences = Object.keys(intervals).filter(
    (name) => name !== "Streaming" || source.provider === "Redis",
  );
  return (
    <div className="grid min-w-0 gap-4">
      <Field>
        <FieldLabel htmlFor={prefix + "-name"}>Name</FieldLabel>
        <Input
          id={prefix + "-name"}
          value={draft.name}
          placeholder="Production analytics"
          onChange={(event) => edit({ name: event.target.value })}
          maxLength={80}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? prefix + "-name-error" : undefined}
        />
        <FieldError id={prefix + "-name-error"}>{errors.name}</FieldError>
      </Field>
      <Field>
        <FieldLabel>Environment</FieldLabel>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={draft.environment}
          aria-label="Environment"
          className="grid w-full grid-cols-3"
          onValueChange={(value) => {
            const environment = environments.find((item) => item === value);
            if (environment) edit({ environment });
          }}
        >
          {environments.map((name) => (
            <ToggleGroupItem value={name} className="min-w-0 px-1 text-xs" key={name}>
              {name}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Field>
      {source.category === "Databases" && (
        <Field>
          <FieldLabel htmlFor={prefix + "-host"}>Host</FieldLabel>
          <Input
            id={prefix + "-host"}
            value={draft.endpoint}
            placeholder={source.endpoint}
            autoComplete="off"
            onChange={(event) => edit({ endpoint: event.target.value })}
            aria-invalid={!!errors.endpoint}
            aria-describedby={errors.endpoint ? prefix + "-host-error" : undefined}
          />
          <FieldError id={prefix + "-host-error"}>{errors.endpoint}</FieldError>
        </Field>
      )}
      {children}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Frequency</FieldLabel>
          <Choice
            label="Frequency"
            options={cadences.map((name) => ({ value: name, label: name }))}
            value={draft.cadence}
            onChange={(cadence) => edit({ cadence })}
          />
        </Field>
        <Field>
          <FieldLabel>Owner</FieldLabel>
          <Choice
            label="Owner"
            value={draft.ownerId}
            options={STRATA_OWNERS.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={(ownerId) => edit({ ownerId })}
          />
        </Field>
      </div>
      <label className="flex items-center justify-between gap-3 text-sm">
        Alert on failure
        <Switch
          checked={draft.alertOnFailure}
          aria-label="Alert on failure"
          onCheckedChange={(alertOnFailure) => edit({ alertOnFailure })}
        />
      </label>
    </div>
  );
}

type Result = "passed" | "failed" | "idle";

export function ConnectionTest({
  source,
  result,
  run,
  disabled,
}: {
  source: Connection;
  result: Result;
  run: () => void;
  disabled: boolean;
}) {
  return (
    <Frame spacing="sm">
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <FrameTitle>Connection Test</FrameTitle>
        <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={run}>
          <PlugZap /> Test Connection
        </Button>
      </FrameHeader>
      <FramePanel>
        <ul className="grid gap-2 text-sm">
          {[`Reach ${source.provider}`, "Authenticate", "Read datasets"].map((name, index) => {
            const skipped = result === "idle" || (result === "failed" && index === 2);
            const failed = result === "failed" && index === 1;
            return (
              <li key={name} className="flex items-center justify-between gap-2">
                {name}
                {skipped ? (
                  <span className="text-xs text-muted-foreground">Not run</span>
                ) : failed ? (
                  <Badge variant="destructive-light">Failed</Badge>
                ) : (
                  <Badge variant="success-light">Passed</Badge>
                )}
              </li>
            );
          })}
        </ul>
      </FramePanel>
      <FrameFooter role="status" className="text-xs text-muted-foreground">
        {result === "idle"
          ? "Local demo checks only"
          : result === "passed"
            ? "Connection verified"
            : "Authentication failed"}
      </FrameFooter>
    </Frame>
  );
}

export function ConnectionSettings({
  source,
  sources,
  save,
}: {
  source: Connection;
  sources: Connection[];
  save: (draft: Configuration) => void;
}) {
  const [draft, setDraft] = useState(() => configuration(source));
  const [checked, setChecked] = useState<Result>("idle");
  const [saved, setSaved] = useState(false);
  const errors = configurationErrors(source, draft, sources, false);
  const edit = (patch: Partial<Configuration>) => {
    setChecked("idle");
    setSaved(false);
    setDraft({ ...draft, ...patch });
  };
  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (errors.name || errors.endpoint) return;
        const values = { ...draft, name: draft.name.trim(), endpoint: draft.endpoint.trim() };
        save(values);
        setDraft(values);
        setSaved(true);
      }}
    >
      <ConfigurationFields source={source} draft={draft} errors={errors} edit={edit} />
      <ConnectionTest
        source={source}
        disabled={!!errors.name || !!errors.endpoint}
        result={checked}
        run={() => setChecked(source.connectorHealth === "Failing" ? "failed" : "passed")}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {saved && (
          <span role="status" className="mr-auto text-sm text-muted-foreground">
            Settings saved
          </span>
        )}
        <Button type="button" variant="outline" onClick={() => edit(configuration(source))}>
          Discard
        </Button>
        <Button type="submit">Save Changes</Button>
      </div>
    </form>
  );
}
