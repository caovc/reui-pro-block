import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DashboardDialog } from "./dash-shared";
import { Choice } from "./wizard-billing-fields";
import {
  deliveryState,
  endpointIssue,
  eventNames,
  saveEndpoint,
  type Endpoint,
  type EndpointDraft,
} from "./preferences-webhooks-model";

type Popup = { anchor: HTMLElement | null; close: () => void };

export function EndpointForm({
  anchor,
  close,
  rows,
  endpoint,
  save,
}: Popup & { rows: Endpoint[]; endpoint?: Endpoint; save: (row: Endpoint) => void }) {
  const id = useId();
  const [draft, setDraft] = useState<EndpointDraft>(
    endpoint ?? { name: "", url: "", event: eventNames[0] },
  );
  const [attempted, setAttempted] = useState(false);
  const issue = endpointIssue(
    draft,
    rows.filter((row) => row.id !== endpoint?.id),
  );
  return (
    <DashboardDialog
      title={endpoint ? "Manage endpoint" : "Add Endpoint"}
      description="Use an example URL without credentials. This preview stores the route in memory and sends no network requests."
      returnTo={anchor}
      onClose={close}
    >
      <form
        noValidate
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setAttempted(true);
          if (issue) return;
          save(saveEndpoint(draft, rows, endpoint));
          close();
        }}
      >
        <Field>
          <FieldLabel htmlFor={id + "-name"}>Endpoint name</FieldLabel>
          <Input
            id={id + "-name"}
            value={draft.name}
            maxLength={48}
            placeholder="Project updates"
            autoComplete="off"
            onChange={(event) => setDraft({ ...draft, name: event.currentTarget.value })}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor={id + "-url"}>Endpoint URL</FieldLabel>
          <Input
            id={id + "-url"}
            type="url"
            autoComplete="off"
            maxLength={300}
            value={draft.url}
            placeholder="https://events.example/projects"
            onChange={(event) => setDraft({ ...draft, url: event.currentTarget.value })}
          />
        </Field>
        <Choice
          label="Subscribed event"
          value={draft.event}
          options={eventNames}
          change={(value) => setDraft({ ...draft, event: value })}
        />
        {attempted && issue && <FieldError>{issue}</FieldError>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button type="submit">{endpoint ? "Save changes" : "Create endpoint"}</Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export function DeliveryLog({
  anchor,
  close,
  endpoint,
  retry,
}: Popup & { endpoint: Endpoint; retry: () => void }) {
  const { event, lastMinutes, revision, rotationDays } = endpoint;
  const when =
    lastMinutes === null
      ? "No deliveries yet"
      : lastMinutes === 0
        ? "Just now"
        : lastMinutes + "m ago";
  return (
    <DashboardDialog
      title="View deliveries"
      description={endpoint.name + " · Local event history"}
      returnTo={anchor}
      onClose={close}
    >
      <p className="font-mono text-xs wrap-anywhere">{endpoint.url}</p>
      <dl className="grid gap-2 text-sm">
        {[
          ["Subscribed event", event],
          ["Delivery", deliveryState(endpoint)],
          ["Last attempt", when],
          [
            "Signing secret",
            "Revision " + revision + " · " + (rotationDays ? rotationDays + "d ago" : "Just now"),
          ],
        ].map(([key, value]) => (
          <div className="flex flex-wrap justify-between gap-2" key={key}>
            <dt className="text-muted-foreground">{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {endpoint.retry && (
        <p className="text-sm text-muted-foreground">
          A sample delivery timed out. Retry to update this demo locally.
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={close}>
          Done
        </Button>
        {endpoint.retry && (
          <Button type="button" disabled={!endpoint.enabled} onClick={retry}>
            Retry locally
          </Button>
        )}
      </DialogFooter>
    </DashboardDialog>
  );
}
