// ReUI c-select-1, c-item-1, c-collapsible-1 and c-switch-1. The select
// keeps the two-line descriptions in the menu and a short trigger label.
import { useId, useState, type ReactNode } from "react";
import { ChevronUp, Inbox, Mail, Monitor, Smartphone } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DialogFooter } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { DashboardDialog } from "./dash-shared";
import { AppMark } from "./preferences-apps-mark";
import { updateConnection, type Connection } from "./preferences-connections-model";
import {
  deliveryIntegrations,
  followOptions,
  followSummary,
  initialFollow,
  notificationModes,
  sampleNotice,
  type FollowKey,
  type NotificationMode,
} from "./preferences-delivery-model";

function DeliveryRow({
  title,
  description,
  icon,
  action,
  extra,
  nested = false,
  inline = false,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  action?: ReactNode;
  extra?: ReactNode;
  nested?: boolean;
  inline?: boolean;
}) {
  return (
    <Item
      className={cn(
        "min-w-0 flex-nowrap gap-2.5 rounded-none px-3",
        !inline && "max-sm:flex-col max-sm:items-stretch",
        nested && "ps-7 sm:ps-9",
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <ItemMedia className="w-10 shrink-0 justify-center text-muted-foreground">{icon}</ItemMedia>
        <ItemContent className="min-w-0 gap-1">
          <ItemTitle className="line-clamp-none flex-wrap overflow-visible leading-5">
            {title}
            {extra}
          </ItemTitle>
          <ItemDescription className="line-clamp-none leading-5">{description}</ItemDescription>
        </ItemContent>
      </div>
      {action}
    </Item>
  );
}

function DeliveryMode({
  label,
  value,
  onChange,
}: {
  label: string;
  value: NotificationMode;
  onChange: (value: NotificationMode) => void;
}) {
  const groupId = useId();
  return (
    <Select value={value} onValueChange={(next) => onChange(next as NotificationMode)}>
      <SelectTrigger aria-label={label + " delivery"} className="w-full font-medium sm:w-60">
        <SelectValue>{value}</SelectValue>
      </SelectTrigger>
      <SelectContent
        position="popper"
        className="reui-reference w-(--radix-select-trigger-width) max-w-[calc(100vw-2rem)]"
      >
        <SelectGroup>
          {Object.entries(notificationModes).map(([mode, description], index) => (
            <SelectItem
              key={mode}
              value={mode}
              textValue={mode}
              aria-labelledby={groupId + "-mode-" + index}
              aria-describedby={groupId + "-description-" + index}
            >
              <span className="grid text-start">
                <span id={groupId + "-mode-" + index} className="font-medium">
                  {mode}
                </span>
                <span
                  id={groupId + "-description-" + index}
                  className="text-xs leading-4 text-muted-foreground"
                >
                  {description}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function Toggle({
  label,
  checked,
  change,
  disabled,
}: {
  label: string;
  checked: boolean;
  change: (enabled: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <Field orientation="horizontal" className="w-auto">
      <Switch
        size="sm"
        aria-label={label}
        checked={checked}
        onCheckedChange={change}
        disabled={disabled}
      />
    </Field>
  );
}

function AutoFollow() {
  const [open, setOpen] = useState(true);
  const [state, setState] = useState(initialFollow);
  const toggle = (key: keyof typeof state) => (checked: boolean) =>
    setState((previous) => ({ ...previous, [key]: checked }));
  return (
    <Card className="gap-0 py-0">
      <Collapsible open={open} onOpenChange={setOpen}>
        <DeliveryRow
          title="Auto-follow active work"
          description={followSummary(state)}
          inline
          icon={
            <Toggle
              label="Auto-follow active work"
              checked={state.enabled}
              change={toggle("enabled")}
            />
          }
          action={
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                aria-label="Toggle Auto-follow active work details"
                variant="ghost"
                size="icon-xs"
                className="size-6.5 aria-expanded:bg-muted"
              >
                <ChevronUp className={cn("size-3.5 transition-transform", !open && "rotate-180")} />
              </Button>
            </CollapsibleTrigger>
          }
        />
        <CollapsibleContent>
          {(Object.keys(followOptions) as FollowKey[]).map((key) => {
            const { label, detail } = followOptions[key];
            return (
              <div key={key}>
                <Separator />
                <DeliveryRow
                  title={label}
                  description={detail}
                  nested
                  icon={
                    <Toggle
                      label={label}
                      checked={state[key]}
                      change={toggle(key)}
                      disabled={!state.enabled}
                    />
                  }
                />
              </div>
            );
          })}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

function IntegrationRow({ initial }: { initial: Connection }) {
  const [service, setService] = useState(initial);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const connected = service.status === "Connected";
  const label =
    (connected ? "Disconnect " : "Connect ") +
    (service.name === "Google Meet" ? "Meet" : service.name);
  const close = () => setAnchor(null);
  return (
    <Card className="gap-0 py-0">
      <DeliveryRow
        title={service.name}
        description={service.description}
        icon={<AppMark name={service.name} size="plain" />}
        extra={
          connected && (
            <Badge size="sm" variant="success-light">
              Connected
            </Badge>
          )
        }
        action={
          <Button
            type="button"
            variant="outline"
            onClick={(event) => setAnchor(event.currentTarget)}
          >
            {label}
          </Button>
        }
      />
      {anchor && (
        <DashboardDialog
          title={label}
          description="This only changes a demo connection in this preview. No account access or external notifications are requested."
          returnTo={anchor}
          onClose={close}
        >
          <DeliveryRow
            title={service.name}
            description={service.description}
            icon={<AppMark name={service.name} />}
          />
          <DialogFooter>
            <Button variant="outline" type="button" onClick={close}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                setService(updateConnection(service, connected ? "disconnect" : "connect"));
                close();
              }}
            >
              {connected ? "Disconnect preview" : "Connect preview"}
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </Card>
  );
}

function ChannelRow({ type, detail }: { type: "Inbox" | "Email" | "Mobile"; detail: string }) {
  const [mode, setMode] = useState<NotificationMode>("Default");
  const [smart, setSmart] = useState(true);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const Icon = type === "Email" ? Mail : type === "Mobile" ? Smartphone : Inbox;
  return (
    <Card className="gap-0 py-0">
      <DeliveryRow
        title={type}
        description={detail}
        icon={<Icon className="size-4" />}
        extra={
          type !== "Inbox" && (
            <Badge asChild size="sm" variant={type === "Email" ? "success-light" : "info-light"}>
              <button
                type="button"
                className="cursor-pointer"
                onClick={(event) => setAnchor(event.currentTarget)}
              >
                {type === "Email" ? "Send sample" : "Show example"}
              </button>
            </Badge>
          )
        }
        action={<DeliveryMode label={type} value={mode} onChange={setMode} />}
      />
      {type === "Mobile" && (
        <DeliveryRow
          title="Smart notifications"
          description="Pause phone alerts while desktop stays active."
          icon={<Toggle label="Smart notifications" checked={smart} change={setSmart} />}
        />
      )}
      {anchor && (
        <DashboardDialog
          title={type + " notification preview"}
          description={mode + " · Local example only. Nothing is sent."}
          returnTo={anchor}
          onClose={() => setAnchor(null)}
        >
          <Alert variant="info">
            <Icon />
            <AlertTitle>Bricklane</AlertTitle>
            <AlertDescription>
              {sampleNotice(mode)}
              {type === "Mobile" && smart && " Delivery pauses while you use the desktop."}
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button type="button" onClick={() => setAnchor(null)}>
              Done
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </Card>
  );
}

export default function NotificationDelivery({ block }: BlockProps) {
  const [browser, setBrowser] = useState(false);
  return (
    <section aria-label={block.name} className="reui-reference w-full p-4 sm:py-12">
      <div className="mx-auto grid max-w-3xl gap-6">
        <header>
          <h1 className="text-xl font-semibold">Notification settings</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Choose how workspace updates reach you.
          </p>
        </header>
        <div className="grid min-w-0 gap-3">
          <ChannelRow type="Inbox" detail="Approvals, handoffs, and follow-ups." />
          <ChannelRow type="Email" detail="Digests and direct alerts." />
          <Card className="gap-0 py-0">
            <DeliveryRow
              title="Browser"
              description={
                browser
                  ? "Preview banners are enabled on this page."
                  : "Desktop banners stay off until enabled."
              }
              icon={<Monitor className="size-4" />}
              action={
                <Button
                  type="button"
                  variant="outline"
                  aria-pressed={browser}
                  onClick={() => setBrowser((value) => !value)}
                >
                  {browser ? "Disable notifications" : "Enable notifications"}
                </Button>
              }
            />
            {browser && (
              <div className="px-3 pb-3">
                <Alert variant="success">
                  <Monitor />
                  <AlertTitle>Preview banner</AlertTitle>
                  <AlertDescription>
                    Review requested on a project. Your browser permissions are unchanged.
                  </AlertDescription>
                </Alert>
              </div>
            )}
          </Card>
          <ChannelRow type="Mobile" detail="Away-from-desk delivery." />
        </div>
        <section className="grid min-w-0 gap-3">
          <h2 className="text-base font-semibold">Integrations</h2>
          {deliveryIntegrations().map((item) => (
            <IntegrationRow key={item.name} initial={item} />
          ))}
        </section>
        <section className="grid min-w-0 gap-3">
          <h2 className="text-base font-semibold">General settings</h2>
          <AutoFollow />
        </section>
      </div>
    </section>
  );
}
