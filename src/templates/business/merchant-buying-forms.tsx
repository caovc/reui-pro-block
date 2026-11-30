import {
  useId,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type RefObject,
  type MouseEvent,
} from "react";
import { AlertCircle, CalendarDays, Package, Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/templates/workflow/free/flowly-toggle-group";
import {
  merchantAsOf,
  type MerchantInventoryBook,
  type MerchantStockLine,
} from "./merchant-inventory-model";
import {
  createMerchantOrderTransaction,
  coverMerchantOrderOverrun,
  merchantOrderAmount,
  merchantOrderMoney,
  merchantOrderDate,
  merchantOrderLabels,
  merchantOrderOutstanding,
  merchantOrderReceived,
  receiveMerchantOrder,
  readMerchantBuyingBudget,
  saveMerchantOrder,
  shiftMerchantDate,
  transitionMerchantOrder,
  type MerchantBuyingBundle,
  type MerchantOrder,
  type MerchantOrderLine,
} from "./merchant-buying-model";

export type MerchantOrderControls = {
  book: MerchantInventoryBook;
  orders: MerchantOrder[];
  onOrdersChange: Dispatch<SetStateAction<MerchantOrder[]>>;
  onCommit: Dispatch<SetStateAction<MerchantBuyingBundle>>;
};

function useMerchantModalFocus(fallback?: RefObject<HTMLElement | null>) {
  const origin = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      origin.current =
        fallback?.current ??
        (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    },
    onCloseAutoFocus: (event: Event) => {
      if (origin.current?.isConnected) {
        event.preventDefault();
        origin.current.focus();
      }
    },
  };
}

export function MerchantCoverOrder({
  order,
  onClose,
  returnFocus,
  ...controls
}: MerchantOrderControls & {
  order: MerchantOrder;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
}) {
  const { book, orders, onCommit } = controls;
  const focus = useMerchantModalFocus(returnFocus);
  const [error, setError] = useState("");
  const budget = readMerchantBuyingBudget(book, orders);
  const amount = Math.max(0, order.amountCents - order.budgetCents);
  const shortfall = amount > budget.availableReserveCents;
  function cover(event: MouseEvent) {
    event.preventDefault();
    try {
      coverMerchantOrderOverrun({ book, orders }, order.id, merchantAsOf);
      onCommit((current) => coverMerchantOrderOverrun(current, order.id, merchantAsOf));
      onClose();
      toast.success("Overrun covered from the season reserve");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not cover this overrun.");
    }
  }
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent {...focus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Cover overrun</AlertDialogTitle>
          <AlertDialogDescription>
            {order.number} · {order.description}. Moves {merchantOrderMoney(amount)} from the season
            reserve into this line's budget. The forecast and received stock stay the same.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="merchant-order-detail-stats">
          <div>
            <small>Line budget</small>
            <strong>
              {merchantOrderMoney(order.budgetCents)} → {merchantOrderMoney(order.amountCents)}
            </strong>
          </div>
          <div>
            <small>Season reserve</small>
            <strong>
              {merchantOrderMoney(budget.reserveCents)} →{" "}
              {merchantOrderMoney(budget.reserveCents - amount)}
            </strong>
          </div>
        </div>
        {shortfall && (
          <Alert variant="destructive">
            <AlertTitle>Not enough season reserve</AlertTitle>
            <AlertDescription>
              Only {merchantOrderMoney(budget.availableReserveCents)} is available. Reduce the
              forecast or release another allocation before covering this overrun.
            </AlertDescription>
          </Alert>
        )}
        <Problem message={error} />
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={shortfall || amount === 0} onClick={cover}>
            Cover Overrun
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function MerchantChoice({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue placeholder={`Choose ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

function Problem({ message }: { message: string }) {
  return message ? (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>Check the order</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  ) : null;
}

function Quantity({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  max?: number;
}) {
  return (
    <NumberField
      value={value}
      onValueChange={(next) => onChange(next ?? 0)}
      min={0}
      max={max ?? 1000000}
      step={1}
    >
      <NumberFieldGroup>
        <NumberFieldDecrement aria-label={`Decrease ${label}`} />
        <NumberFieldInput aria-label={label} />
        <NumberFieldIncrement aria-label={`Increase ${label}`} />
      </NumberFieldGroup>
    </NumberField>
  );
}

function OrderLines({
  book,
  lines,
  supplierId,
  onChange,
}: {
  book: MerchantInventoryBook;
  lines: MerchantStockLine[];
  supplierId: string;
  onChange: (lines: MerchantStockLine[]) => void;
}) {
  const eligible = book.skus.filter(
    (sku) =>
      (supplierId === "split" || sku.supplierId === supplierId) &&
      !lines.some((line) => line.skuId === sku.id),
  );
  return (
    <FieldSet className="merchant-po-lines">
      <FieldLegend>Lines</FieldLegend>
      <FieldDescription>
        Each line starts at 30 days of sales. Add line lists the supplier's other SKUs.
      </FieldDescription>
      <ul>
        {lines.map((line) => {
          const sku = book.skus.find((item) => item.id === line.skuId);
          if (!sku) return null;
          return (
            <li key={line.skuId}>
              <Avatar>
                <AvatarFallback>
                  <Package />
                </AvatarFallback>
              </Avatar>
              <div className="merchant-po-line-name">
                <strong>{sku.name}</strong>
                <small>
                  {sku.onHand} on hand, reorder at {sku.reorderPoint}
                </small>
              </div>
              <Quantity
                label={sku.name}
                value={line.units}
                onChange={(units) =>
                  onChange(
                    lines.map((item) => (item.skuId === line.skuId ? { ...item, units } : item)),
                  )
                }
              />
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${sku.name}`}
                onClick={() => onChange(lines.filter((item) => item.skuId !== line.skuId))}
              >
                <X />
              </Button>
            </li>
          );
        })}
      </ul>
      <Select
        value=""
        onValueChange={(skuId) => {
          const sku = book.skus.find((item) => item.id === skuId);
          if (sku)
            onChange([
              ...lines,
              {
                skuId,
                units: Math.max(1, Math.ceil(sku.dailyDemand * 30)),
                unitCostCents: sku.unitCostCents,
              },
            ]);
        }}
      >
        <SelectTrigger aria-label="Add line" disabled={!eligible.length}>
          <Plus />
          <SelectValue placeholder="Add line" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {eligible.map((sku) => (
              <SelectItem key={sku.id} value={sku.id}>
                {sku.name} · {sku.sku}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </FieldSet>
  );
}

function suggestedLines(book: MerchantInventoryBook, supplierId: string): MerchantStockLine[] {
  const eligible = book.skus.filter((sku) => sku.supplierId === supplierId);
  const low = eligible.filter((sku) => sku.onHand <= sku.reorderPoint);
  return (low.length ? low : eligible.slice(0, 1)).slice(0, 3).map((sku) => ({
    skuId: sku.id,
    units: Math.max(1, Math.ceil(sku.dailyDemand * 30)),
    unitCostCents: sku.unitCostCents,
  }));
}

function SkuOrderForm({
  book,
  orders,
  onCommit,
  onClose,
}: MerchantOrderControls & { onClose: () => void }) {
  const first =
    book.suppliers.find((supplier) =>
      book.skus.some((sku) => sku.supplierId === supplier.id && sku.onHand === 0),
    )?.id ??
    book.suppliers[0]?.id ??
    "";
  const [supplierId, setSupplierId] = useState(first);
  const [lines, setLines] = useState(() => suggestedLines(book, first));
  const [deliveryTo, setDeliveryTo] = useState("Central DC");
  const [days, setDays] = useState(7);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);
  const suppliers = new Set(
    lines.map((line) => book.skus.find((sku) => sku.id === line.skuId)?.supplierId),
  );
  const totalUnits = lines.reduce((total, line) => total + line.units, 0);
  function create() {
    try {
      if (!lines.length) throw new Error("Choose at least one SKU to order.");
      requestId.current ??= crypto.randomUUID();
      const request = {
        id: requestId.current,
        createdAt: merchantAsOf,
        status: "ordered" as const,
        draft: {
          supplierId,
          description:
            supplierId === "split"
              ? "Shared stock replenishment"
              : `${book.suppliers.find((supplier) => supplier.id === supplierId)?.name} stock order`,
          buyerId: book.buyers[0].id,
          deliveryTo,
          sendOn: merchantAsOf,
          leadDays: days,
          lines,
          notes,
        },
      };
      const preview = createMerchantOrderTransaction({ book, orders }, request);
      const count = preview.orders.length - orders.length;
      onCommit((current) => createMerchantOrderTransaction(current, request));
      onClose();
      toast.success(
        count === 1 ? "Purchase order created" : `${count} supplier purchase orders created`,
      );
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not create the order.");
    }
  }
  return (
    <>
      <DialogHeader>
        <DialogTitle>New PO</DialogTitle>
        <DialogDescription>
          {supplierId === "split"
            ? `Order stock as ${suppliers.size} separate supplier orders.`
            : "Order stock from one supplier."}
        </DialogDescription>
      </DialogHeader>
      <div className="merchant-po-body">
        <Problem message={error} />
        <FieldSet>
          <FieldLegend>Order</FieldLegend>
          <FieldGroup>
            <MerchantChoice
              label="Supplier"
              value={supplierId}
              options={[
                ...book.suppliers.map((supplier) => ({ value: supplier.id, label: supplier.name })),
                { value: "split", label: "Split by SKU supplier" },
              ]}
              onChange={(value) => {
                setSupplierId(value);
                if (value !== "split") setLines(suggestedLines(book, value));
              }}
            />
            <div className="merchant-po-pair">
              <Field>
                <FieldLabel>Deliver To</FieldLabel>
                <ToggleGroup
                  value={[deliveryTo]}
                  onValueChange={(value) => value[0] && setDeliveryTo(value[0])}
                  aria-label="Deliver To"
                  variant="outline"
                >
                  <ToggleGroupItem value="Central DC">Central DC</ToggleGroupItem>
                  <ToggleGroupItem value="East DC">East DC</ToggleGroupItem>
                </ToggleGroup>
              </Field>
              <Field>
                <FieldLabel>Arrives In</FieldLabel>
                <ToggleGroup
                  value={[String(days)]}
                  onValueChange={(value) => value[0] && setDays(Number(value[0]))}
                  aria-label="Arrives In"
                  variant="outline"
                >
                  {[7, 14, 21].map((day) => (
                    <ToggleGroupItem key={day} value={String(day)}>
                      {day} days
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
              </Field>
            </div>
            <FieldDescription>
              Due at <strong>{deliveryTo}</strong> on{" "}
              <strong>{merchantOrderDate(shiftMerchantDate(merchantAsOf, days))}</strong>.
            </FieldDescription>
          </FieldGroup>
        </FieldSet>
        <OrderLines book={book} supplierId={supplierId} lines={lines} onChange={setLines} />
        <FieldSet>
          <FieldLegend>Notes</FieldLegend>
          <Field>
            <FieldLabel htmlFor="merchant-po-notes" className="sr-only">
              Notes to supplier
            </FieldLabel>
            <Textarea
              id="merchant-po-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Dock hours, packing or invoice terms for the supplier"
            />
          </Field>
        </FieldSet>
      </div>
      <DialogFooter>
        <p>
          {lines.length} lines, {totalUnits} units{" "}
          <span>{merchantOrderMoney(merchantOrderAmount(lines))}</span>
        </p>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={create}>
          <Package data-icon="inline-start" />
          Create PO
        </Button>
      </DialogFooter>
    </>
  );
}

export function MerchantNewOrder({
  open,
  onOpenChange,
  ...controls
}: MerchantOrderControls & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const focus = useMerchantModalFocus();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="merchant-sku-order-dialog" showCloseButton {...focus}>
        {open && <SkuOrderForm {...controls} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function CashOrderForm({
  book,
  orders,
  order,
  onCommit,
  onClose,
}: MerchantOrderControls & { order?: MerchantOrder; onClose: () => void }) {
  const [supplierId, setSupplierId] = useState(order?.supplierId ?? "");
  const [description, setDescription] = useState(order?.description ?? "");
  const [amount, setAmount] = useState(order ? order.amountCents / 100 : 0);
  const [buyerId, setBuyerId] = useState(order?.buyerId ?? book.buyers[0].id);
  const [leadDays, setLeadDays] = useState(30);
  const [sendOn, setSendOn] = useState(merchantAsOf.slice(0, 10));
  const [expectedAt, setExpectedAt] = useState(
    order?.expectedAt.slice(0, 10) ?? shiftMerchantDate(merchantAsOf, 30).slice(0, 10),
  );
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [lines, setLines] = useState<MerchantStockLine[]>(order?.lines ?? []);
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [showLines, setShowLines] = useState(Boolean(order?.lines.length));
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);
  const amountCents = lines.length ? merchantOrderAmount(lines) : Math.round(amount * 100);
  function save(status: "draft" | "ordered") {
    try {
      if (order) {
        const patch = {
          description,
          buyerId,
          expectedAt: `${expectedAt}T12:00:00.000Z`,
          notes,
          amountCents,
          lines: lines.map((line): MerchantOrderLine => ({
            ...line,
            id: `${order.id}:${line.skuId}`,
            receivedUnits: order.lines.find((old) => old.skuId === line.skuId)?.receivedUnits ?? 0,
          })),
        };
        saveMerchantOrder({ book, orders }, order.id, patch);
        onCommit((current) => saveMerchantOrder(current, order.id, patch));
      } else {
        requestId.current ??= crypto.randomUUID();
        const request = {
          id: requestId.current,
          createdAt: merchantAsOf,
          status,
          draft: {
            supplierId,
            description,
            buyerId,
            deliveryTo: "Central DC",
            sendOn: status === "ordered" ? merchantAsOf : `${sendOn}T12:00:00.000Z`,
            leadDays,
            lines,
            amountCents,
            notes,
          },
        };
        createMerchantOrderTransaction({ book, orders }, request);
        onCommit((current) => createMerchantOrderTransaction(current, request));
      }
      onClose();
      toast.success(
        order
          ? "Order updated"
          : status === "draft"
            ? "Draft saved"
            : "Order sent in this local workspace",
      );
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not save the order.");
    }
  }
  return (
    <>
      <SheetHeader>
        <SheetTitle>{order ? `Edit ${order.number}` : "New PO"}</SheetTitle>
        <SheetDescription>
          {order
            ? "Update the remaining order without changing received stock."
            : "Save it as a draft, or send it to the supplier contact now."}
        </SheetDescription>
      </SheetHeader>
      <div className="merchant-po-body">
        <Problem message={error} />
        <FieldGroup>
          <MerchantChoice
            label="Supplier"
            value={supplierId}
            options={book.suppliers.map((supplier) => ({
              value: supplier.id,
              label: supplier.name,
            }))}
            onChange={(value) => {
              setSupplierId(value);
              setLines([]);
            }}
            disabled={Boolean(order)}
          />
          <Field>
            <FieldLabel htmlFor="merchant-cash-description">Description</FieldLabel>
            <Input
              id="merchant-cash-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Seasonal stock order"
            />
          </Field>
          <div className="merchant-po-pair">
            <Field>
              <FieldLabel htmlFor="merchant-cash-amount">Amount</FieldLabel>
              <NumberField
                id="merchant-cash-amount"
                value={amountCents / 100}
                onValueChange={(value) => setAmount(value ?? 0)}
                min={0}
                step={1}
                disabled={Boolean(lines.length)}
                format={{ maximumFractionDigits: 2 }}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement aria-label="Decrease amount" />
                  <NumberFieldInput aria-label="Amount" />
                  <NumberFieldIncrement aria-label="Increase amount" />
                </NumberFieldGroup>
              </NumberField>
              {lines.length > 0 && (
                <FieldDescription>Calculated from the linked SKU lines.</FieldDescription>
              )}
            </Field>
            <div className="merchant-po-currency">
              <MerchantChoice
                label="Currency"
                value="usd"
                options={[{ value: "usd", label: "USD  US dollar" }]}
                onChange={() => {}}
              />
              <FieldDescription>Totals are kept in USD.</FieldDescription>
            </div>
          </div>
          {order ? (
            <Field>
              <FieldLabel htmlFor="merchant-po-delivery">Expected delivery</FieldLabel>
              <Input
                id="merchant-po-delivery"
                type="date"
                value={expectedAt}
                onChange={(event) => setExpectedAt(event.target.value)}
              />
            </Field>
          ) : (
            <div className="merchant-po-pair">
              <MerchantChoice
                label="Lead time"
                value={String(leadDays)}
                options={[7, 14, 30, 45, 60].map((days) => ({
                  value: String(days),
                  label: `${days} days`,
                }))}
                onChange={(value) => setLeadDays(Number(value))}
              />
              <Field>
                <FieldLabel>Send on</FieldLabel>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" aria-label={`Send on ${sendOn}`}>
                      {merchantOrderDate(sendOn)}
                      <CalendarDays data-icon="inline-end" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                      mode="single"
                      selected={new Date(`${sendOn}T12:00:00.000Z`)}
                      defaultMonth={new Date(`${sendOn}T12:00:00.000Z`)}
                      onSelect={(value) => {
                        if (value) {
                          setSendOn(value.toISOString().slice(0, 10));
                          setCalendarOpen(false);
                        }
                      }}
                    />
                  </PopoverContent>
                </Popover>
                <FieldDescription>Send Order sends it today.</FieldDescription>
              </Field>
            </div>
          )}
          <MerchantChoice
            label="Buyer"
            value={buyerId}
            options={book.buyers.map((buyer) => ({ value: buyer.id, label: buyer.name }))}
            onChange={setBuyerId}
          />
          <FieldDescription>Chases it if it runs late.</FieldDescription>
          <Button
            variant="outline"
            onClick={() => setShowLines(!showLines)}
            aria-expanded={showLines}
          >
            {showLines ? "Hide SKU lines" : "Link SKUs for stock receiving"}
          </Button>
          {showLines && (
            <OrderLines book={book} supplierId={supplierId} lines={lines} onChange={setLines} />
          )}
          <Field>
            <FieldLabel htmlFor="merchant-cash-notes">Notes</FieldLabel>
            <Textarea
              id="merchant-cash-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>
        </FieldGroup>
      </div>
      <SheetFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <div className="merchant-po-footer-actions">
          {!order && (
            <Button variant="outline" onClick={() => save("draft")}>
              Save Draft
            </Button>
          )}
          <Button onClick={() => save("ordered")}>
            {order ? (
              "Save changes"
            ) : (
              <>
                <Send data-icon="inline-start" />
                Send Order
              </>
            )}
          </Button>
        </div>
      </SheetFooter>
    </>
  );
}

export function MerchantCashOrder({
  open,
  onOpenChange,
  order,
  ...controls
}: MerchantOrderControls & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order?: MerchantOrder;
}) {
  const focus = useMerchantModalFocus();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="merchant-cash-po" {...focus}>
        {open && <CashOrderForm {...controls} order={order} onClose={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

export function MerchantOrderDetails({
  order,
  initialView = "details",
  onClose,
  onEdit,
  ...controls
}: MerchantOrderControls & {
  order: MerchantOrder;
  initialView?: "details" | "receive";
  onClose: () => void;
  onEdit: () => void;
}) {
  const focus = useMerchantModalFocus();
  const { book, orders, onCommit } = controls;
  const [view, setView] = useState(initialView);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(order.lines.map((line) => [line.skuId, line.units - line.receivedUnits])),
  );
  const [receivedAt, setReceivedAt] = useState(merchantAsOf.slice(0, 10));
  const [error, setError] = useState("");
  const receiptId = useRef<string | null>(null);
  const closed = order.status === "received" || order.status === "cancelled";
  const supplier = book.suppliers.find((item) => item.id === order.supplierId);
  function receive() {
    try {
      receiptId.current ??= crypto.randomUUID();
      const input = {
        orderId: order.id,
        receiptId: receiptId.current,
        receivedAt: `${receivedAt}T12:00:00.000Z`,
        lines: Object.entries(quantities)
          .filter(([, units]) => units > 0)
          .map(([skuId, units]) => ({ skuId, units })),
      };
      receiveMerchantOrder({ book, orders }, input);
      onCommit((current) => receiveMerchantOrder(current, input));
      onClose();
      toast.success("Receipt recorded and SKU stock updated");
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not record the receipt.");
    }
  }
  function change(action: "send" | "confirm" | "cancel") {
    try {
      transitionMerchantOrder({ book, orders }, order.id, action, merchantAsOf);
      onCommit((current) => transitionMerchantOrder(current, order.id, action, merchantAsOf));
      onClose();
      toast.success(
        action === "cancel"
          ? "Remaining order cancelled"
          : action === "send"
            ? "Order sent in this local workspace"
            : "Delivery confirmed",
      );
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not update the order.");
    }
  }
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="merchant-cash-po" {...focus}>
        <SheetHeader>
          <SheetTitle>
            {order.number} · {supplier?.name}
          </SheetTitle>
          <SheetDescription>{order.description}</SheetDescription>
        </SheetHeader>
        <div className="merchant-po-body">
          <Problem message={error} />
          <div className="merchant-order-detail-stats">
            <div>
              <small>Status</small>
              <Badge variant={order.status === "received" ? "success-light" : "secondary"}>
                {merchantOrderLabels[order.status]}
              </Badge>
            </div>
            <div>
              <small>Expected</small>
              <strong>{merchantOrderDate(order.expectedAt)}</strong>
            </div>
            <div>
              <small>Total</small>
              <strong>{merchantOrderMoney(order.amountCents)}</strong>
            </div>
            <div>
              <small>Outstanding</small>
              <strong>{merchantOrderMoney(merchantOrderOutstanding(order))}</strong>
            </div>
          </div>
          {view === "receive" ? (
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="merchant-received-on">Received on</FieldLabel>
                <Input
                  id="merchant-received-on"
                  type="date"
                  value={receivedAt}
                  onChange={(event) => setReceivedAt(event.target.value)}
                />
              </Field>
              <FieldSet>
                <FieldLegend>Receive items</FieldLegend>
                {order.lines
                  .filter((line) => line.receivedUnits < line.units)
                  .map((line) => {
                    const sku = book.skus.find((item) => item.id === line.skuId);
                    return (
                      <Field key={line.skuId}>
                        <FieldLabel>{sku?.name}</FieldLabel>
                        <FieldDescription>
                          {line.receivedUnits} of {line.units} received ·{" "}
                          {line.units - line.receivedUnits} remaining
                        </FieldDescription>
                        <Quantity
                          label={`Receive ${sku?.name}`}
                          value={quantities[line.skuId] ?? 0}
                          max={line.units - line.receivedUnits}
                          onChange={(units) =>
                            setQuantities((current) => ({ ...current, [line.skuId]: units }))
                          }
                        />
                      </Field>
                    );
                  })}
              </FieldSet>
              {!order.lines.length && (
                <Alert>
                  <AlertDescription>
                    Link SKU lines before recording stock receipts.
                  </AlertDescription>
                </Alert>
              )}
            </FieldGroup>
          ) : (
            <Tabs defaultValue="items">
              <TabsList>
                <TabsTrigger value="items">Items</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
              </TabsList>
              <TabsContent value="items">
                <ul className="merchant-order-items">
                  {order.lines.map((line) => (
                    <li key={line.id}>
                      <strong>{book.skus.find((sku) => sku.id === line.skuId)?.name}</strong>
                      <span>
                        {line.receivedUnits} / {line.units} received
                      </span>
                      <small>{merchantOrderMoney(line.unitCostCents)} per unit</small>
                    </li>
                  ))}
                </ul>
                {!order.lines.length && (
                  <p className="text-muted-foreground">
                    Amount-only order. Link SKUs in Edit order to record stock receipts.
                  </p>
                )}
                <p>
                  Received value:{" "}
                  <strong>{merchantOrderMoney(merchantOrderReceived(order))}</strong>
                </p>
                <p>
                  Deliver to <strong>{order.deliveryTo}</strong>
                </p>
                {order.notes && <p>{order.notes}</p>}
              </TabsContent>
              <TabsContent value="history">
                <ol className="merchant-order-history">
                  {order.events.map((event) => (
                    <li key={event.id}>
                      <strong>{event.label}</strong>
                      <small>{merchantOrderDate(event.at)}</small>
                    </li>
                  ))}
                </ol>
              </TabsContent>
            </Tabs>
          )}
        </div>
        <SheetFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <div className="merchant-po-footer-actions">
            {!closed && view === "details" && (
              <Button variant="outline" onClick={onEdit}>
                Edit order
              </Button>
            )}
            {order.status === "draft" && <Button onClick={() => change("send")}>Send Order</Button>}
            {order.status === "ordered" && view === "details" && (
              <Button variant="outline" onClick={() => change("confirm")}>
                Confirm delivery
              </Button>
            )}
            {!closed &&
              order.status !== "draft" &&
              order.lines.length > 0 &&
              (view === "receive" ? (
                <Button onClick={receive}>Record receipt</Button>
              ) : (
                <Button onClick={() => setView("receive")}>Receive items</Button>
              ))}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
