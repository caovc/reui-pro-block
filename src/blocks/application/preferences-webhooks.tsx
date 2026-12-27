// ReUI c-frame-1, c-item-1, c-badge-1 and c-tooltip-1. Wrapped titles keep
// the health messages clear of the switch and overflow menu on phones.
import { useRef, useState } from "react";
import {
  Banknote,
  CircleCheck,
  CircleX,
  CreditCard,
  History,
  Plus,
  RefreshCw,
  Repeat,
  ShieldAlert,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  Users,
  Webhook,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { MetricMenu } from "./metrics-gauge-menu";
import { CopyValue } from "./technical-inspector";
import { ExampleConfirmation } from "./preferences-keys-confirm";
import { DeliveryLog, EndpointForm } from "./preferences-webhooks-dialog";
import {
  changeEndpoint,
  deliveryHints,
  deliveryState,
  eventNames,
  initialEndpoints,
  type DeliveryHint,
  type Endpoint,
} from "./preferences-webhooks-model";

type Action = "manage" | "deliveries" | "rotate" | "remove";
type Panel = { anchor: HTMLElement | null } & ({ action: "add" } | { action: Action; id: number });
const icons = [CreditCard, Users, Repeat, Banknote, ShieldAlert];

function HealthTip({ hint }: { hint: DeliveryHint }) {
  const { level, detail } = hint;
  const Icon = level === "Healthy" ? CircleCheck : level === "Warning" ? TriangleAlert : CircleX;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          aria-label={level + ". " + detail}
          className={cn(
            "size-4.5",
            level === "Healthy"
              ? "text-green-600 dark:text-green-400"
              : level === "Warning"
                ? "text-amber-500"
                : "text-destructive",
          )}
        >
          <Icon className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent
        sideOffset={4}
        className="reui-reference flex max-w-[min(20rem,calc(100vw-2rem))] items-center gap-2 p-3"
      >
        <Badge
          variant={
            level === "Healthy" ? "success" : level === "Warning" ? "warning" : "destructive"
          }
        >
          {level}
        </Badge>
        <span className="min-w-0 wrap-anywhere">{detail}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function RouteItem({
  row,
  open,
  toggle,
  feedback,
}: {
  row: Endpoint;
  open: (panel: Panel) => void;
  toggle: () => void;
  feedback: (text: string) => void;
}) {
  const state = deliveryState(row);
  const Icon = icons[eventNames.indexOf(row.event)] ?? Webhook;
  const panel = (action: Action) => (anchor: HTMLElement | null) =>
    open({ action, anchor, id: row.id });
  return (
    <Item
      role="listitem"
      aria-label={row.name}
      className="group/endpoint min-w-0 flex-nowrap gap-2.5 rounded-none border-0 px-3 py-2.5"
    >
      <ItemMedia>
        <IconTile variant="outline" className="text-muted-foreground">
          <Icon className="size-4" />
        </IconTile>
      </ItemMedia>
      <ItemContent className="min-w-0 gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 font-medium wrap-anywhere">{row.name}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {deliveryHints(row).map((hint) => (
              <HealthTip key={hint.detail} hint={hint} />
            ))}
            <Badge
              variant={
                state === "Paused"
                  ? "outline"
                  : state === "Retrying"
                    ? "warning-light"
                    : "success-light"
              }
            >
              {state}
            </Badge>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <code className="min-w-0 truncate text-xs select-text" title={row.url}>
            {row.url}
          </code>
          <div className="shrink-0 sm:opacity-0 sm:group-focus-within/endpoint:opacity-100 sm:group-hover/endpoint:opacity-100">
            <CopyValue
              value={row.url}
              label={"Copy endpoint URL for " + row.name}
              onCopy={() => feedback("Copied " + row.name + " URL.")}
              onCopyError={() => feedback("Copy manually · " + row.url)}
            />
          </div>
        </div>
      </ItemContent>
      <ItemActions className="shrink-0 gap-3">
        <Switch aria-label={"Enable " + row.name} checked={row.enabled} onCheckedChange={toggle} />
        <MetricMenu
          label={"Open actions for " + row.name}
          className="size-7 text-foreground"
          contentClassName="w-44"
          items={[
            {
              name: "Manage endpoint",
              icon: SlidersHorizontal,
              dialog: true,
              run: panel("manage"),
            },
            { name: "View deliveries", icon: History, dialog: true, run: panel("deliveries") },
            { name: "Rotate secret", icon: RefreshCw, dialog: true, run: panel("rotate") },
            {
              name: "Remove endpoint",
              icon: Trash2,
              dialog: true,
              separator: true,
              destructive: true,
              run: panel("remove"),
            },
          ]}
        />
      </ItemActions>
    </Item>
  );
}

export default function WebhookEndpoints({ block }: BlockProps) {
  const add = useRef<HTMLButtonElement>(null);
  const [rows, setRows] = useState(initialEndpoints);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [message, setMessage] = useState("");
  const [removed, setRemoved] = useState<{ row: Endpoint; index: number } | null>(null);
  const current = panel && "id" in panel ? rows.find((row) => row.id === panel.id) : undefined;
  const close = () => setPanel(null);
  const update = (entry: Endpoint) => {
    setRows((prior) => prior.map((row) => (row.id === entry.id ? entry : row)));
    setMessage("");
  };
  const save = (row: Endpoint) => {
    if (current) update(row);
    else setRows((previous) => [...previous, row]);
    setMessage(row.name + (current ? " updated." : " added."));
    setRemoved(null);
  };
  const confirm = (row: Endpoint, remove: boolean) => {
    if (remove) {
      setRemoved({ row, index: rows.indexOf(row) });
      setRows((previous) => previous.filter((item) => item.id !== row.id));
      setMessage(row.name + " removed.");
    } else {
      update(changeEndpoint(row, "rotate"));
      setMessage("Rotated the demo secret for " + row.name + ".");
    }
    close();
  };
  return (
    <TooltipProvider>
      <section aria-label={block.name} className="reui-reference w-full p-4 sm:py-12">
        <Frame className="mx-auto w-full max-w-3xl">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-2 py-2.5">
            <div>
              <FrameTitle>Webhook Endpoints</FrameTitle>
              <FrameDescription>Routes and status</FrameDescription>
            </div>
            <Button
              ref={add}
              type="button"
              className="h-7.5"
              onClick={(event) => setPanel({ action: "add", anchor: event.currentTarget })}
            >
              <Plus />
              Add Endpoint
            </Button>
          </FrameHeader>
          <FramePanel className="p-0">
            <ItemGroup aria-label="Endpoints" className="gap-0">
              {rows.map((row, index) => (
                <div role="presentation" key={row.id}>
                  {index > 0 && <ItemSeparator className="my-0" />}
                  <RouteItem
                    row={row}
                    open={setPanel}
                    toggle={() => update(changeEndpoint(row, "toggle"))}
                    feedback={setMessage}
                  />
                </div>
              ))}
            </ItemGroup>
            {!rows.length && (
              <p className="p-6 text-center text-sm text-muted-foreground">
                No endpoints. Add one to preview deliveries.
              </p>
            )}
          </FramePanel>
          {(message || removed) && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm wrap-anywhere select-text"
            >
              <span>{message}</span>
              {removed && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-label={"Restore " + removed.row.name}
                  onClick={() => {
                    const next = [...rows];
                    next.splice(removed.index, 0, removed.row);
                    setRows(next);
                    setMessage(removed.row.name + " restored.");
                    setRemoved(null);
                  }}
                >
                  Undo
                </Button>
              )}
            </div>
          )}
        </Frame>
        {panel && (panel.action === "add" || panel.action === "manage") && (
          <EndpointForm
            endpoint={current}
            rows={rows}
            anchor={panel.anchor}
            close={close}
            save={save}
          />
        )}
        {panel?.action === "deliveries" && current && (
          <DeliveryLog
            endpoint={current}
            anchor={panel.anchor}
            close={close}
            retry={() => update(changeEndpoint(current, "retry"))}
          />
        )}
        {panel && current && (panel.action === "remove" || panel.action === "rotate") && (
          <ExampleConfirmation
            title={panel.action === "remove" ? "Remove endpoint?" : "Rotate secret?"}
            label={panel.action === "remove" ? "Remove endpoint" : "Rotate secret"}
            description={current.name + " · This change is local to the preview."}
            destructive={panel.action === "remove"}
            anchor={panel.anchor}
            fallback={add}
            apply={() => confirm(current, panel.action === "remove")}
            close={close}
          />
        )}
      </section>
    </TooltipProvider>
  );
}
