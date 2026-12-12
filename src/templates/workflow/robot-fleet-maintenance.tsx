import { useId, useState } from "react";
import {
  Bot,
  CalendarDays,
  Clock,
  Package,
  Plus,
  TriangleAlert,
  UserRound,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/reui/badge";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { robotFleetDate, robotFleetTime } from "./robot-fleet-model";
import {
  readFleetPartDraft,
  type FleetData,
  type FleetPart,
  type FleetPartDraft,
  type FleetWorkOrder,
  type RunFleetCommand,
} from "./robot-fleet-state";
import {
  RobotFleetDateLabel,
  RobotFleetMetric,
  RobotFleetPage,
  RobotFleetPanel,
  RobotFleetRecordGrid,
  RobotFleetSelect,
  type RobotHref,
} from "./robot-fleet-ui";
import "./robot-fleet-maintenance.css";

const stockCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function WorkOrderForm({
  data,
  run,
  origin,
  onClose,
}: {
  data: FleetData;
  run: RunFleetCommand;
  origin: HTMLElement;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Omit<FleetWorkOrder, "id" | "status">>({
    robotId: data.book.robots[0].id,
    title: "",
    kind: "Repair",
    priority: "Medium",
    technicianId: data.book.staff.find((row) => row.role === "Technician")!.id,
    dueAt: new Date(Date.parse(data.book.asOf) + 86400000).toISOString(),
    hours: 1,
    partId: null,
  });
  const valid =
    !!draft.title.trim() && draft.hours > 0 && draft.hours <= 24 && draft.dueAt >= data.book.asOf;
  function change<K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="reui-reference robot-fleet-form-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (origin.isConnected) origin.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>New work order</DialogTitle>
          <DialogDescription>Assign a repair, inspection or preventive task.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (run({ type: "work-order-add", draft })) onClose();
          }}
        >
          <RobotFleetSelect
            label="Robot"
            value={draft.robotId}
            onChange={(value) => change("robotId", value)}
            options={data.book.robots.map((row) => ({ value: row.id, label: row.name }))}
          />
          <label className="robot-fleet-field">
            Title
            <Input
              value={draft.title}
              required
              onChange={(event) => change("title", event.target.value)}
            />
          </label>
          <div className="robot-fleet-form-grid">
            <RobotFleetSelect
              label="Kind"
              value={draft.kind}
              onChange={(value) => change("kind", value as FleetWorkOrder["kind"])}
              options={["Repair", "Inspection", "Preventive"].map((value) => ({
                value,
                label: value,
              }))}
            />
            <RobotFleetSelect
              label="Priority"
              value={draft.priority}
              onChange={(value) => change("priority", value as FleetWorkOrder["priority"])}
              options={["Low", "Medium", "High"].map((value) => ({ value, label: value }))}
            />
          </div>
          <RobotFleetSelect
            label="Technician"
            value={draft.technicianId}
            onChange={(value) => change("technicianId", value)}
            options={data.book.staff
              .filter((row) => row.role === "Technician")
              .map((row) => ({ value: row.id, label: row.name }))}
          />
          <div className="robot-fleet-form-grid">
            <label className="robot-fleet-field">
              Due
              <Input
                type="datetime-local"
                min={data.book.asOf.slice(0, 16)}
                value={draft.dueAt.slice(0, 16)}
                required
                onChange={(event) =>
                  change("dueAt", event.target.value ? `${event.target.value}:00.000Z` : "")
                }
              />
            </label>
            <label className="robot-fleet-field">
              Hours
              <Input
                type="number"
                min={0.25}
                max={24}
                step={0.25}
                value={draft.hours}
                onChange={(event) => change("hours", Number(event.target.value))}
              />
            </label>
          </div>
          <RobotFleetSelect
            label="Part needed"
            value={draft.partId ?? "none"}
            onChange={(value) => change("partId", value === "none" ? null : value)}
            options={[
              { value: "none", label: "No part needed" },
              ...data.parts.map((row) => ({
                value: row.id,
                label: `${row.name} · ${row.sku} · ${data.book.hubs.find((hub) => hub.id === row.hubId)?.name} · ${row.onHand} in stock`,
              })),
            ]}
          />
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid}>
              Create work order
            </Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const emptyPartDraft: FleetPartDraft = {
  name: "",
  sku: "",
  hubId: "",
  onHand: null,
  minimum: null,
  leadDays: null,
  unitCost: null,
};

const partAmounts = [
  { key: "onHand", label: "Stock", unit: "units", placeholder: "12", min: 0, step: 1 },
  { key: "minimum", label: "Minimum", unit: "units", placeholder: "6", min: 1, step: 1 },
  { key: "leadDays", label: "Lead time", unit: "days", placeholder: "3", min: 0, step: 1 },
  { key: "unitCost", label: "Unit cost", unit: "USD", placeholder: "24", min: 0.01, step: 0.01 },
] as const;

function AddPart({ data, run }: { data: FleetData; run: RunFleetCommand }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyPartDraft);
  function change<K extends keyof FleetPartDraft>(key: K, value: FleetPartDraft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(emptyPartDraft);
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus />
          Add part
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference robot-fleet-form-dialog">
        <DialogHeader>
          <DialogTitle>Add part</DialogTitle>
          <DialogDescription>Record a spare part at a maintenance hub.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (run({ type: "part-add", draft })) setOpen(false);
          }}
        >
          <label className="robot-fleet-field">
            Name
            <Input
              required
              placeholder="Dock sensor"
              value={draft.name}
              onChange={(event) => change("name", event.target.value)}
            />
          </label>
          <label className="robot-fleet-field">
            SKU
            <Input
              required
              placeholder="BL-DS-12"
              value={draft.sku}
              onChange={(event) => change("sku", event.target.value)}
            />
          </label>
          <RobotFleetSelect
            label="Hub"
            value={draft.hubId}
            onChange={(value) => change("hubId", value)}
            options={data.book.hubs.map((hub) => ({ value: hub.id, label: hub.name }))}
          />
          <div className="robot-fleet-form-grid">
            {partAmounts.map(({ key, label, unit, placeholder, min, step }) => (
              <div className="robot-fleet-field" key={key}>
                <label htmlFor={`${id}-${key}`}>{label}</label>
                <NumberField
                  id={`${id}-${key}`}
                  value={draft[key]}
                  onValueChange={(value) => change(key, value)}
                  min={min}
                  step={step}
                  allowOutOfRange
                  required
                >
                  <NumberFieldGroup>
                    <NumberFieldInput
                      className="text-start"
                      placeholder={placeholder}
                      aria-describedby={`${id}-${key}-unit${key === "minimum" ? ` ${id}-minimum-help` : ""}`}
                    />
                    <span
                      id={`${id}-${key}-unit`}
                      className="self-center pe-2 text-xs text-muted-foreground"
                    >
                      {unit}
                    </span>
                  </NumberFieldGroup>
                </NumberField>
                {key === "minimum" && (
                  <small id={`${id}-minimum-help`}>Reorder at or below this stock level.</small>
                )}
              </div>
            ))}
          </div>
          <footer>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!readFleetPartDraft(draft)}>
              Add part
            </Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReorderPart({
  part,
  stockLocation,
  run,
  origin,
  onClose,
}: {
  part: FleetPart;
  stockLocation: string;
  run: RunFleetCommand;
  origin: HTMLElement;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(
    Math.max(1, part.minimum + 1 - part.onHand - part.ordered),
  );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="reui-reference robot-fleet-form-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (origin.isConnected) origin.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Reorder {part.name}</DialogTitle>
          <DialogDescription>
            <span className="block wrap-anywhere">{stockLocation}</span>
            {part.onHand} on hand · minimum {part.minimum} · {part.leadDays}-day lead time
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (run({ type: "part-order", id: part.id, quantity })) onClose();
          }}
        >
          <label className="robot-fleet-field">
            Quantity
            <Input
              type="number"
              min={1}
              max={1000}
              step={1}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
            />
          </label>
          <p className="robot-fleet-muted">
            Order value: {stockCurrency.format((quantity * part.unitCostCents) / 100)}
          </p>
          <footer>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!Number.isInteger(quantity) || quantity < 1 || quantity > 1000}
            >
              Place order
            </Button>
          </footer>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RobotFleetMaintenance({
  data,
  href,
  run,
  query,
}: {
  data: FleetData;
  href: RobotHref;
  run: RunFleetCommand;
  query: URLSearchParams;
}) {
  const [tab, setTab] = useState(
    query.get("tab") === "parts"
      ? "Parts"
      : query.get("tab") === "schedule"
        ? "Schedule"
        : "Work orders",
  );
  const [form, setForm] = useState<HTMLElement | null>(null);
  const [reorder, setReorder] = useState<{ part: FleetPart; origin: HTMLElement } | null>(null);
  const [expanded, setExpanded] = useState<string[]>(query.get("work") ? [query.get("work")!] : []);
  const { book } = data;
  function stockLocation(part: FleetPart) {
    const hub = book.hubs.find((hub) => hub.id === part.hubId);
    return `Stock location · ${hub?.name ?? part.hubId} · ${part.sku}`;
  }
  const open = data.workOrders.filter((row) => row.status !== "Completed");
  const technicians = book.staff.filter((row) => row.role === "Technician");
  const fields: DomainField<FleetPart>[] = [
    { id: "name", title: "Part", value: (row) => row.name, size: 160 },
    { id: "sku", title: "SKU", value: (row) => row.sku, size: 115 },
    {
      id: "stock",
      title: "On hand",
      value: (row) => row.onHand,
      render: (row) => (
        <span className="inline-flex flex-col items-start gap-1">
          <span>
            {row.onHand} / {row.minimum} min
          </span>
          {row.onHand <= row.minimum && (
            <Badge size="sm" variant={row.onHand === 0 ? "destructive-light" : "warning-light"}>
              {row.onHand === 0 ? "Out of stock" : "Reorder"}
            </Badge>
          )}
        </span>
      ),
      size: 115,
    },
    {
      id: "site",
      title: "Site",
      value: (row) => book.hubs.find((hub) => hub.id === row.hubId)?.name ?? row.hubId,
      size: 160,
    },
    {
      id: "lead",
      title: "Lead time",
      value: (row) => row.leadDays,
      render: (row) => `${row.leadDays} days`,
      size: 90,
    },
    {
      id: "value",
      title: "Stock value",
      value: (row) => row.onHand * row.unitCostCents,
      render: (row) => stockCurrency.format((row.onHand * row.unitCostCents) / 100),
      size: 100,
    },
    { id: "ordered", title: "On order", value: (row) => row.ordered, size: 80 },
    {
      id: "actions",
      title: "Actions",
      value: () => "",
      render: (row) => (
        <div className="robot-fleet-actions">
          <Button
            variant="outline"
            size="sm"
            onClick={(event) => setReorder({ part: row, origin: event.currentTarget })}
          >
            Reorder
          </Button>
          {row.ordered > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => run({ type: "part-receive", id: row.id })}
            >
              Receive {row.ordered}
            </Button>
          )}
        </div>
      ),
      size: 210,
    },
  ];
  return (
    <RobotFleetPage
      title="Maintenance"
      tab={tab}
      tabs={["Work orders", "Schedule", "Parts"]}
      onTabChange={setTab}
    >
      <div className="robot-fleet-metrics">
        <RobotFleetMetric
          label="High priority"
          value={open.filter((row) => row.priority === "High").length}
          icon={<TriangleAlert />}
          href={href("/maintenance")}
          tone="yellow"
          trend={open.map((row) => (row.priority === "High" ? 1 : 0))}
        />
        <RobotFleetMetric
          label="Open orders"
          value={open.length}
          icon={<Wrench />}
          href={href("/maintenance")}
          tone="teal"
          trend={open.map((row) => row.hours)}
        />
        <RobotFleetMetric
          label="Robots in the shop"
          value={book.robots.filter((row) => row.status === "maintenance").length}
          icon={<Bot />}
          href={href("/robots")}
          tone="pink"
          trend={book.robots.slice(0, 8).map((row) => (row.status === "maintenance" ? 1 : 0))}
        />
        <RobotFleetMetric
          label="Technicians on shift"
          value={
            <>
              {technicians.filter((row) => row.onShift).length}
              <small> of {technicians.length}</small>
            </>
          }
          icon={<UserRound />}
          href={href("/settings?tab=team")}
          tone="dark"
          trend={technicians.map((row) => (row.onShift ? 1 : 0))}
        />
      </div>
      <div className="robot-fleet-section-heading">
        <p>
          {open.length} open orders, {open.reduce((sum, row) => sum + row.hours, 0)} hours of work
        </p>
        <Button onClick={(event) => setForm(event.currentTarget)}>
          <Plus />
          New work order
        </Button>
      </div>
      {tab === "Work orders" &&
        ["Queued", "In progress", "Waiting on parts", "Completed"].map((status) => {
          const rows = data.workOrders.filter((row) => row.status === status);
          return (
            rows.length > 0 && (
              <RobotFleetPanel
                key={status}
                title={status}
                action={
                  <span>
                    {rows.length} orders · {rows.reduce((sum, row) => sum + row.hours, 0)}h
                  </span>
                }
              >
                <div className="robot-fleet-work-list">
                  {rows.map((order) => {
                    const robot = book.robots.find((row) => row.id === order.robotId)!;
                    const part = data.parts.find((row) => row.id === order.partId);
                    return (
                      <article key={order.id} data-highlight={query.get("work") === order.id}>
                        <div>
                          <h3>{order.title}</h3>
                          <p>
                            <span data-priority={order.priority}>{order.priority}</span>
                            {order.id} · {order.kind}
                          </p>
                        </div>
                        <div>
                          <a href={href(`/robots/${robot.id}`)}>
                            <Bot />
                            {robot.name}
                          </a>
                          <span>
                            <UserRound />
                            {book.staff.find((row) => row.id === order.technicianId)?.name}
                          </span>
                        </div>
                        <div>
                          <span>
                            <CalendarDays />
                            {robotFleetDate(order.dueAt)}
                          </span>
                          <span>
                            <Clock />
                            {order.hours}h
                          </span>
                        </div>
                        <div
                          className={
                            part && expanded.includes(order.id)
                              ? "max-md:col-span-full max-md:grid!"
                              : undefined
                          }
                        >
                          <span>{book.hubs.find((row) => row.id === robot.hubId)?.name}</span>
                          <span>
                            <Package />
                            {part ? `${part.name} · ${part.onHand} in stock` : "No parts"}
                          </span>
                          {part && (
                            <small className="text-muted-foreground wrap-anywhere">
                              {stockLocation(part)}
                            </small>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`${expanded.includes(order.id) ? "Hide" : "Show"} actions for ${order.id}`}
                          aria-expanded={expanded.includes(order.id)}
                          onClick={() =>
                            setExpanded((current) =>
                              current.includes(order.id)
                                ? current.filter((id) => id !== order.id)
                                : [...current, order.id],
                            )
                          }
                        >
                          ⌄
                        </Button>
                        {expanded.includes(order.id) && (
                          <footer>
                            <span>
                              Due {robotFleetDate(order.dueAt)}, {robotFleetTime(order.dueAt)} UTC
                            </span>
                            <div className="robot-fleet-actions">
                              {order.status !== "Completed" && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                      order.status === "In progress" ||
                                      (!!part && !part.onHand) ||
                                      ["on-run", "paused", "returning"].includes(robot.status)
                                    }
                                    onClick={() =>
                                      run({
                                        type: "work-order-status",
                                        id: order.id,
                                        status: "In progress",
                                      })
                                    }
                                  >
                                    Start work
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                      order.status !== "In progress" || (!!part && !part.onHand)
                                    }
                                    onClick={() =>
                                      run({
                                        type: "work-order-status",
                                        id: order.id,
                                        status: "Completed",
                                      })
                                    }
                                  >
                                    Complete
                                  </Button>
                                </>
                              )}
                              {part && !part.onHand && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(event) =>
                                    setReorder({ part, origin: event.currentTarget })
                                  }
                                >
                                  Reorder part
                                </Button>
                              )}
                            </div>
                          </footer>
                        )}
                      </article>
                    );
                  })}
                </div>
              </RobotFleetPanel>
            )
          );
        })}
      {tab === "Schedule" && (
        <>
          <RobotFleetPanel title="Upcoming work">
            <div className="robot-fleet-work-schedule">
              {[...open]
                .sort((a, b) => a.dueAt.localeCompare(b.dueAt))
                .map((order) => (
                  <div key={order.id}>
                    <RobotFleetDateLabel value={order.dueAt} />
                    <span>
                      <strong>{order.title}</strong>
                      <small>
                        {book.robots.find((row) => row.id === order.robotId)?.name} ·{" "}
                        {book.staff.find((row) => row.id === order.technicianId)?.name}
                      </small>
                    </span>
                    <b>{order.hours}h</b>
                  </div>
                ))}
            </div>
          </RobotFleetPanel>
          <RobotFleetPanel title="Technician workload">
            <div className="robot-fleet-technician-load">
              {technicians.map((person) => (
                <div key={person.id}>
                  <strong>{person.name}</strong>
                  <span>{person.onShift ? "On shift" : "Off shift"}</span>
                  <b>
                    {open
                      .filter((row) => row.technicianId === person.id)
                      .reduce((sum, row) => sum + row.hours, 0)}{" "}
                    hours planned
                  </b>
                </div>
              ))}
            </div>
          </RobotFleetPanel>
        </>
      )}
      {tab === "Parts" && (
        <RobotFleetPanel
          title={`Parts · ${data.parts.length}`}
          action={<AddPart data={data} run={run} />}
        >
          <RobotFleetRecordGrid title="Maintenance parts" rows={data.parts} fields={fields} />
        </RobotFleetPanel>
      )}
      {form && <WorkOrderForm data={data} run={run} origin={form} onClose={() => setForm(null)} />}{" "}
      {reorder && (
        <ReorderPart
          part={reorder.part}
          stockLocation={stockLocation(reorder.part)}
          run={run}
          origin={reorder.origin}
          onClose={() => setReorder(null)}
        />
      )}
    </RobotFleetPage>
  );
}
