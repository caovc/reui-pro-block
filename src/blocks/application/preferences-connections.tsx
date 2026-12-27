import { Plug, RefreshCw, Settings2, Trash2, Undo2, Unplug } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { FieldLabel } from "@/components/ui/field";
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
import { MetricMenu, type MetricAction } from "./metrics-gauge-menu";
import { AppMark } from "./preferences-apps-mark";
import {
  connections,
  sections,
  updateConnection,
  type Connection,
} from "./preferences-connections-model";

type Panel = {
  action: "new" | "manage" | "disconnect" | "remove";
  anchor: HTMLElement | null;
  service: Connection;
};

function ConnectionDialog({
  panel,
  available,
  onApply,
  onClose,
}: {
  panel: Panel;
  available: Connection[];
  onApply: (next: Connection, message: string) => void;
  onClose: () => void;
}) {
  const { action, anchor, service } = panel;
  const [source, setSource] = useState(service.name);
  const [updates, setUpdates] = useState(service.updates);
  const row = available.find(({ name }) => name === source) ?? service;
  const shared = { returnTo: anchor, onClose };
  if (action === "disconnect" || action === "remove") {
    const remove = action === "remove";
    const verb = remove ? "Remove" : "Disconnect";
    return (
      <DashboardDialog
        {...shared}
        title={verb + " " + row.name + "?"}
        description={
          remove
            ? "Remove this sample connection and its preferences. You can undo this change."
            : "Pause this sample connection and keep its preferences for later."
        }
      >
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() =>
              onApply(
                updateConnection(row, action),
                row.name + (remove ? " removed" : " disconnected"),
              )
            }
          >
            {verb}
          </Button>
        </DialogFooter>
      </DashboardDialog>
    );
  }
  const fresh = action === "new";
  const review = row.status !== "Connected";
  const title = fresh ? "New Connection" : review ? "Review setup" : "Manage connection";
  return (
    <DashboardDialog
      {...shared}
      title={title}
      description="Changes apply to this sample workspace only."
    >
      {fresh && (
        <Choice
          label="Available service"
          className="w-full"
          options={available.map(({ name }) => name)}
          value={source}
          onChange={setSource}
        />
      )}
      <Item variant="muted">
        <ItemMedia>
          <AppMark name={row.name} />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{row.name}</ItemTitle>
          <ItemDescription>{row.description}</ItemDescription>
        </ItemContent>
      </Item>
      <FieldLabel className="w-full cursor-pointer justify-between">
        Automatic updates
        <Switch checked={updates} onCheckedChange={setUpdates} />
      </FieldLabel>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() =>
            onApply(
              updateConnection(row, review ? "connect" : "save", updates),
              row.name + (review ? " connected" : " preferences saved"),
            )
          }
        >
          {fresh ? "Add connection" : review ? "Reconnect" : "Save changes"}
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export default function AppConnections({ block }: BlockProps) {
  const [rows, setRows] = useState(connections);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [notice, setNotice] = useState("");
  const [undo, setUndo] = useState<Connection | null>(null);
  const available = rows.filter((row) => row.status === "Available");
  function apply(next: Connection, message: string) {
    if (next.status === "Available") setUndo(rows.find((row) => row.name === next.name) ?? null);
    else if (undo?.name === next.name) setUndo(null);
    setRows(rows.map((row) => (row.name === next.name ? next : row)));
    setNotice(message);
    setPanel(null);
  }
  function menu(service: Connection) {
    const live = service.status === "Connected";
    const show = (action: Panel["action"]) => (anchor: HTMLElement | null) =>
      setPanel({ action, anchor, service });
    const items: MetricAction[] = [
      {
        name: live ? "Manage connection" : "Review setup",
        icon: Settings2,
        dialog: true,
        run: show("manage"),
      },
    ];
    if (live) {
      items.push(
        {
          name: "Sync now",
          icon: RefreshCw,
          run: () =>
            apply(
              updateConnection(service, "sync"),
              service.name + " sample sync " + (service.syncs + 1) + " complete",
            ),
        },
        {
          name: "Disconnect",
          icon: Unplug,
          separator: true,
          destructive: true,
          dialog: true,
          run: show("disconnect"),
        },
      );
    } else {
      items.push({
        name: "Reconnect",
        icon: Plug,
        run: () => apply(updateConnection(service, "connect"), service.name + " reconnected"),
      });
    }
    items.push({
      name: "Remove connection",
      separator: !live,
      destructive: true,
      icon: Trash2,
      dialog: true,
      run: show("remove"),
    });
    return (
      <MetricMenu
        label={"Open actions for " + service.name}
        className="[&_svg]:size-3"
        triggerVariant="outline"
        items={items}
      />
    );
  }

  return (
    <section aria-label={block.name} className="reui-reference p-4 md:p-12">
      <Frame className="mx-auto max-w-3xl">
        <FrameHeader className="flex-row items-center justify-between gap-3 max-[360px]:flex-col max-[360px]:items-stretch">
          <div>
            <FrameTitle>App Connections</FrameTitle>
            <FrameDescription>Manage sample services for workflow automation.</FrameDescription>
          </div>
          <Button
            type="button"
            aria-label="Add connection"
            disabled={!available.length}
            className="px-6"
            onClick={(event) =>
              setPanel({ action: "new", anchor: event.currentTarget, service: available[0] })
            }
          >
            New Connection
          </Button>
        </FrameHeader>
        {(notice || undo) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
            <p role="status" className="text-sm">
              {notice}
            </p>
            {undo && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => apply(undo, undo.name + " restored")}
              >
                <Undo2 /> Restore {undo.name}
              </Button>
            )}
          </div>
        )}
        {sections.map(({ title, detail }) => {
          const visible = rows.filter((row) => row.group === title && row.status !== "Available");
          return (
            <FramePanel key={title} className="min-w-0">
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="text-sm text-muted-foreground">{detail}</p>
              <ItemGroup className="mt-2 gap-0" aria-label={title}>
                {visible.map((service) => (
                  <Item
                    key={service.name}
                    role="listitem"
                    aria-label={service.name}
                    className="flex-nowrap gap-2 border-0 border-dashed px-0 py-3 not-last:border-b not-last:border-border max-[360px]:flex-wrap"
                  >
                    <ItemMedia>
                      <AppMark name={service.name} />
                    </ItemMedia>
                    <ItemContent className="min-w-0 max-[360px]:basis-[65%]">
                      <ItemTitle className="line-clamp-none">{service.name}</ItemTitle>
                      <ItemDescription>{service.description}</ItemDescription>
                    </ItemContent>
                    <ItemActions className="ms-auto shrink-0 gap-2">
                      <Badge variant="outline">
                        <span
                          className={
                            "size-1.5 rounded-full " +
                            (service.status === "Connected"
                              ? "bg-emerald-500"
                              : service.status === "Needs review"
                                ? "bg-amber-500"
                                : "bg-muted-foreground")
                          }
                        />
                        {service.status}
                      </Badge>
                      {menu(service)}
                    </ItemActions>
                  </Item>
                ))}
                {!visible.length && (
                  <p className="py-2 text-sm text-muted-foreground">No apps connected.</p>
                )}
              </ItemGroup>
            </FramePanel>
          );
        })}
      </Frame>
      {panel && (
        <ConnectionDialog
          panel={panel}
          available={available}
          onApply={apply}
          onClose={() => setPanel(null)}
        />
      )}
    </section>
  );
}
