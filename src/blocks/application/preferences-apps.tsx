import { useId, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { BlockProps } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import { AppMark } from "./preferences-apps-mark";
import {
  appState,
  connectorNameError,
  destinations,
  workspaceApps,
  type WorkspaceApp,
} from "./preferences-apps-model";

type Panel = { app?: WorkspaceApp; anchor: HTMLButtonElement };

function ConnectorDialog({
  panel,
  apps,
  onSave,
  onClose,
}: {
  panel: Panel;
  apps: WorkspaceApp[];
  onSave: (app: WorkspaceApp) => void;
  onClose: () => void;
}) {
  const { anchor, app } = panel;
  const id = useId();
  const [name, setName] = useState(app?.name ?? "");
  const [destination, setDestination] = useState(app?.destination ?? destinations[0]);
  const [activity, setActivity] = useState(app?.activity ?? true);
  const error = app ? "" : connectorNameError(name, apps);
  return (
    <DashboardDialog
      title={app ? appState(app).action + " " + app.name : "Build Connector"}
      description={app?.description ?? "Create a local sample connector for workspace activity."}
      returnTo={anchor}
      onClose={onClose}
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (error) return;
          onSave({
            name: name.trim(),
            installed: true,
            preview: app?.preview ?? false,
            description: app?.description ?? "Custom connector for local workspace activity.",
            activity,
            destination,
          });
        }}
      >
        {!app && (
          <Field>
            <FieldLabel htmlFor={id}>Connector name</FieldLabel>
            <Input
              id={id}
              maxLength={40}
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              placeholder="Studio updates"
              aria-invalid={!!name && !!error}
              aria-describedby={name && error ? id + "-error" : undefined}
            />
            {!!name && error && (
              <p id={id + "-error"} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </Field>
        )}
        <Field>
          <span className="text-sm font-medium">Destination</span>
          <Choice
            label="Destination"
            value={destination}
            options={destinations}
            onChange={setDestination}
            className="w-full"
          />
        </Field>
        <FieldLabel className="w-full cursor-pointer justify-between">
          Include activity reports
          <Switch checked={activity} onCheckedChange={setActivity} />
        </FieldLabel>
        <p className="text-sm text-muted-foreground">
          This preview stores your choices locally until you reload it.
        </p>
        <DialogFooter className="flex-wrap">
          {app?.installed && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => onSave({ ...app, installed: false, preview: false })}
            >
              Disconnect
            </Button>
          )}
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!!error}>
            {app ? (app.installed ? "Save changes" : "Install") : "Add connector"}
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export default function ConnectedApps({ block }: BlockProps) {
  const [apps, setApps] = useState(workspaceApps);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState("");
  function save(next: WorkspaceApp) {
    setApps(
      panel?.app ? apps.map((app) => (app.name === next.name ? next : app)) : [...apps, next],
    );
    setNotice(next.name + (next.installed ? " connected to " + next.destination : " disconnected"));
    setPanel(null);
  }
  return (
    <section aria-label={block.name} className="reui-reference p-4 md:p-12">
      <div className="mx-auto max-w-4xl space-y-3">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold">Connected Apps</h2>
            <p className="text-sm text-muted-foreground">
              Manage sample connections for scheduling, support, automation and AI tools.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={(event) => setPanel({ anchor: event.currentTarget })}
          >
            Build Connector
          </Button>
        </header>
        {notice && (
          <p role="status" className="text-sm wrap-anywhere">
            {notice}
          </p>
        )}
        <Frame>
          <FramePanel className="p-0">
            <ItemGroup aria-label="Integration Apps" className="gap-0 divide-y">
              {apps.map((app) => {
                const { status, action } = appState(app);
                return (
                  <Item
                    key={app.name}
                    role="listitem"
                    aria-label={app.name}
                    className="flex-nowrap gap-2 rounded-none border-0 border-border px-4 py-2.5 max-[360px]:px-2.5"
                  >
                    <ItemMedia>
                      <AppMark name={app.name} />
                    </ItemMedia>
                    <ItemContent className="min-w-0 gap-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <ItemTitle className="line-clamp-none min-w-0 wrap-anywhere">
                          {app.name}
                        </ItemTitle>
                        <Badge
                          variant={
                            status === "Connected"
                              ? "success-light"
                              : status === "Preview"
                                ? "focus-light"
                                : "secondary"
                          }
                        >
                          {status}
                        </Badge>
                      </div>
                      <ItemDescription className="line-clamp-1">{app.description}</ItemDescription>
                    </ItemContent>
                    <ItemActions>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={action + " " + app.name}
                        onClick={(event) => setPanel({ app, anchor: event.currentTarget })}
                      >
                        {action}
                      </Button>
                    </ItemActions>
                  </Item>
                );
              })}
            </ItemGroup>
          </FramePanel>
        </Frame>
      </div>
      {panel && (
        <ConnectorDialog panel={panel} apps={apps} onClose={() => setPanel(null)} onSave={save} />
      )}
    </section>
  );
}
