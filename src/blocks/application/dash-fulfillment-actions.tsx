import { Bell, CircleArrowUp, Copy, Ellipsis, Eye, Info, Plus } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Choice } from "../data/grid-advanced-shared";
import { DashboardDialog } from "./dash-shared";
import {
  createException,
  statuses,
  type Fulfillment,
  type OrderStatus,
} from "./dash-fulfillment-model";

export type OrderView = {
  action: "View" | "Customer" | "Notify" | "Escalate";
  anchor: HTMLElement | null;
  rows: Fulfillment[];
};

export function OrderMenu({
  order,
  onView,
}: {
  order: Fulfillment;
  onView: (next: OrderView) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const moving = useRef(false);
  async function copyReference() {
    try {
      await navigator.clipboard.writeText(order.name);
      toast.success("Copied reference " + order.name);
    } catch {
      toast.error(<span className="select-text">Copy the reference manually · {order.name}</span>);
    }
  }
  function open(action: OrderView["action"]) {
    moving.current = true;
    onView({ action, anchor: trigger.current, rows: [order] });
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={"Actions for " + order.name}
          ref={trigger}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          if (moving.current) event.preventDefault();
          moving.current = false;
        }}
      >
        <DropdownMenuItem onSelect={() => open("View")}>
          <Eye />
          View order
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => open("Notify")}>
          <Bell />
          Notify owner
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void copyReference()}>
          <Copy />
          Copy reference
        </DropdownMenuItem>
        <DropdownMenuItem disabled={order.escalated} onSelect={() => open("Escalate")}>
          <CircleArrowUp />
          Escalate
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function OrderDetails({
  view,
  close,
  onAction,
}: {
  view: OrderView;
  close: () => void;
  onAction: (command: "Notify" | "Escalate") => void;
}) {
  const { action, anchor, rows } = view;
  const order = rows[0];
  const target = rows.length === 1 ? order.name : rows.length + " orders";
  const title =
    action === "View"
      ? "Order " + target
      : action === "Customer"
        ? order.customer
        : action + " · " + target;
  return (
    <DashboardDialog
      title={title}
      returnTo={anchor}
      onClose={close}
      description={
        action === "Customer" ? "Customer and delivery contact" : "Fulfillment · " + order.hub
      }
    >
      {action === "View" || action === "Customer" ? (
        <>
          <dl className="divide-y">
            {[
              ["Order", order.name],
              ["Customer", order.customer],
              ["Email", order.email],
              ["Owner", order.owner],
              ["Lane", order.lane],
              [
                "Value",
                order.value.toLocaleString("en-US", { style: "currency", currency: "USD" }),
              ],
              ["Stage", order.stage + " · " + order.progress + "%"],
              ["Routing", order.automation],
              ["Status", order.state + " · " + order.due],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-4 py-1.5">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="text-right wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            {order.notice && <Badge variant="info-light">Notice drafted</Badge>}
            {order.escalated && <Badge variant="destructive-light">Escalated</Badge>}
          </div>
        </>
      ) : (
        <>
          <p className="text-sm">
            {action === "Notify"
              ? "Save a local notice for each owner. No messages will be sent."
              : "Move these orders to manual review and mark them blocked in this preview."}
          </p>
          <ul className="max-h-48 space-y-2 overflow-y-auto rounded-lg bg-muted p-3 text-sm">
            {rows.map((row) => (
              <li key={row.id} className="wrap-anywhere">
                {row.name} · {row.owner}
                <br />
                {row.customer} · {row.stage} · {row.due}
              </li>
            ))}
          </ul>
        </>
      )}
      <DialogFooter>
        <Button variant="outline" onClick={close}>
          {action === "Notify" || action === "Escalate" ? "Cancel" : "Done"}
        </Button>
        {action === "Notify" && <Button onClick={() => onAction(action)}>Save notice</Button>}
        {action === "Escalate" && (
          <Button onClick={() => onAction(action)}>Confirm escalation</Button>
        )}
      </DialogFooter>
    </DashboardDialog>
  );
}

export function AddException({
  rows,
  onAdd,
}: {
  rows: Fulfillment[];
  onAdd: (order: Fulfillment) => void;
}) {
  const [open, setOpen] = useState(false);
  const [customer, setCustomer] = useState("");
  const [lane, setLane] = useState("");
  const [value, setValue] = useState<number | null>(null);
  const [state, setState] = useState<OrderStatus>("At Risk");
  const next = createException(rows, customer, lane, String(value), state);
  return (
    <Dialog
      open={open}
      onOpenChange={(show) => {
        if (show) {
          setCustomer("");
          setLane("");
          setValue(null);
          setState("At Risk");
        }
        setOpen(show);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus />
          Add exception
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add exception</DialogTitle>
          <DialogDescription>
            Create an order in the local queue. Enter a customer, lane and positive order value.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid min-w-0 gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!next) return;
            onAdd(next);
            setOpen(false);
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="exception-customer">Customer</Label>
            <Input
              id="exception-customer"
              required
              value={customer}
              maxLength={80}
              onChange={(event) => setCustomer(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="exception-lane">Lane</Label>
            <Input
              id="exception-lane"
              required
              value={lane}
              placeholder="Portland to Boise"
              maxLength={80}
              onChange={(event) => setLane(event.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="exception-value">Order value (USD)</Label>
            <NumberField
              id="exception-value"
              value={value}
              onValueChange={setValue}
              min={0}
              max={99999999.99}
              step={0.01}
              format={{ maximumFractionDigits: 2 }}
            >
              <NumberFieldGroup className="w-full">
                <NumberFieldInput aria-label="Order value (USD)" className="text-start" />
              </NumberFieldGroup>
            </NumberField>
          </div>
          <div className="grid gap-2">
            <span className="text-sm font-medium">Initial status</span>
            <Choice
              label="Initial status"
              value={state}
              onChange={(next) => setState(next as OrderStatus)}
              options={[...statuses]}
              className="w-full"
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!next}>
              Create exception
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function OrderValue({ item }: { item: Fulfillment }) {
  const text = item.value >= 30000 ? "Priority lane" : "Standard lane";
  return (
    <div className="flex items-center gap-1 font-medium tabular-nums">
      {item.value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
      })}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label={"Value hint for " + item.name + ": " + text}
            className="text-muted-foreground"
          >
            <Info />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{text}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function OrderInfo({ title, detail }: { title: ReactNode; detail: string }) {
  return (
    <span className="block min-w-0 space-y-0.5">
      <span className="block truncate font-medium">{title}</span>
      <span className="block truncate text-xs text-muted-foreground" title={detail}>
        {detail}
      </span>
    </span>
  );
}
