import {
  useId,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type RefObject,
  type ReactNode,
} from "react";
import { AlertCircle, Package } from "lucide-react";
import { toast } from "sonner";
import { FinanceSelect } from "@/blocks/data/grid-advanced-finance-controls";
import { Badge } from "@/components/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
import { Textarea } from "@/components/ui/textarea";
import {
  adjustManifestStock,
  createManifestDraftOrders,
  manifestInventoryMoney,
  manifestStockStatus,
  manifestStatusVariant,
  readManifestReorder,
  readManifestStock,
  transferManifestStock,
  updateManifestStockItem,
  type ManifestInventoryBook,
  type ManifestStockItem,
} from "./manifest-inventory-model";

export type ManifestInventoryAction = "ledger" | "adjust" | "edit" | "transfer" | "po";
export type ManifestInventoryCommit = Dispatch<SetStateAction<ManifestInventoryBook>>;

export function ManifestInventoryPanel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Frame dense spacing="sm" className="manifest-inventory-subpanel">
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
      </FrameHeader>
      <FramePanel>{children}</FramePanel>
    </Frame>
  );
}
export function ManifestInventoryNumber({
  label,
  value,
  onChange,
  currency = false,
  hideLabel = false,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  currency?: boolean;
  hideLabel?: boolean;
}) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </FieldLabel>
      <NumberField
        value={value}
        onValueChange={(next) => onChange(next ?? 0)}
        min={0}
        max={1000000}
        step={currency ? 0.01 : 1}
        format={{ maximumFractionDigits: currency ? 2 : 0 }}
      >
        <NumberFieldGroup>
          <NumberFieldInput id={id} aria-label={label} />
        </NumberFieldGroup>
      </NumberField>
    </Field>
  );
}
function FormProblem({ message }: { message: string }) {
  return message ? (
    <Alert variant="destructive">
      <AlertCircle />
      <AlertTitle>Check the stock update</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  ) : null;
}
function stockLots(book: ManifestInventoryBook, item: ManifestStockItem) {
  const lots: { id: string; locationId: string; units: number; unitCostCents: number }[] = [];
  for (const movement of book.movements.filter((entry) => entry.itemId === item.id)) {
    if (movement.delta > 0)
      lots.push({
        id: `LOT-${lots.length + 1}`,
        locationId: movement.locationId,
        units: movement.delta,
        unitCostCents: movement.unitCostCents,
      });
    else if (movement.delta < 0) {
      let remaining = -movement.delta;
      for (const lot of lots.filter((entry) => entry.locationId === movement.locationId)) {
        const used = Math.min(remaining, lot.units);
        lot.units -= used;
        remaining -= used;
      }
    }
  }
  return lots.filter((lot) => lot.units > 0);
}
function ManifestStockDetail({
  book,
  item,
  href,
}: {
  book: ManifestInventoryBook;
  item: ManifestStockItem;
  href: (page: string) => string;
}) {
  const stock = readManifestStock(item);
  const place = (id: string) => book.locations.find((location) => location.id === id)?.name ?? id;
  return (
    <>
      <div className="manifest-inventory-detail-values">
        {[
          { label: "Available", value: stock.available },
          { label: "On hand", value: stock.onHand },
          { label: "Allocated", value: stock.allocated },
          { label: "Value", value: manifestInventoryMoney(stock.onHand * item.unitCostCents) },
        ].map((metric) => (
          <div key={metric.label}>
            <small>{metric.label}</small>
            <strong>{metric.value}</strong>
          </div>
        ))}
      </div>
      <ManifestInventoryPanel title="Locations">
        <ul className="manifest-stock-location-list">
          {item.locations.map((location) => (
            <li key={location.locationId}>
              <div>
                <a href={href("Locations")}>{place(location.locationId)}</a>
                <small>{location.bin}</small>
              </div>
              <div>
                <strong>{location.onHand - location.allocated} available</strong>
                <small>
                  {location.onHand} on hand · {location.allocated} allocated
                </small>
              </div>
            </li>
          ))}
        </ul>
      </ManifestInventoryPanel>
      <ManifestInventoryPanel title="Lots">
        <ul className="manifest-stock-location-list">
          {stockLots(book, item).map((lot) => (
            <li key={lot.id}>
              <div>
                <strong>{lot.id}</strong>
                <small>{place(lot.locationId)}</small>
              </div>
              <small>
                {lot.units} units · {manifestInventoryMoney(lot.unitCostCents)}
              </small>
            </li>
          ))}
          {!stockLots(book, item).length && <li>No units currently held.</li>}
        </ul>
      </ManifestInventoryPanel>
      <ManifestInventoryPanel title="Details">
        <dl className="manifest-stock-details">
          {[
            {
              label: "Supplier",
              value: book.suppliers.find((supplier) => supplier.id === item.supplierId)?.name,
            },
            { label: "Reorder point", value: `${item.reorderPoint} units` },
            { label: "Safety stock", value: `${item.safetyStock} units` },
            { label: "Lead time", value: `${item.leadDays} days` },
            { label: "Unit cost", value: `${manifestInventoryMoney(item.unitCostCents)} avg` },
            { label: "SKU", value: item.sku },
          ].map((detail) => (
            <div key={detail.label}>
              <dt>{detail.label}</dt>
              <dd>{detail.value}</dd>
            </div>
          ))}
        </dl>
      </ManifestInventoryPanel>
      <ManifestInventoryPanel title="Movements">
        <ol className="manifest-stock-history">
          {book.movements
            .filter((movement) => movement.itemId === item.id)
            .toReversed()
            .map((movement) => (
              <li key={movement.id}>
                <Package />
                <div>
                  <strong>{movement.title}</strong>
                  <small>
                    {movement.at} · {place(movement.locationId)}
                  </small>
                  {movement.note && <p>{movement.note}</p>}
                </div>
              </li>
            ))}
        </ol>
      </ManifestInventoryPanel>
    </>
  );
}

export function ManifestInventorySheet({
  book,
  items,
  action,
  onCommit,
  onClose,
  returnFocus,
  fallbackFocus,
  href,
}: {
  book: ManifestInventoryBook;
  items: ManifestStockItem[];
  action: ManifestInventoryAction;
  onCommit: ManifestInventoryCommit;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
  fallbackFocus: RefObject<HTMLInputElement | null>;
  href: (page: string) => string;
}) {
  const item = items[0];
  const [locationId, setLocationId] = useState(
    action === "po"
      ? book.locations[0].id
      : (item.locations[0]?.locationId ?? book.locations[0].id),
  );
  const [to, setTo] = useState("");
  const [adjustment, setAdjustment] = useState<"add" | "remove" | "set">("add");
  const [quantity, setQuantity] = useState(0);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      items.map((entry) => [entry.id, action === "po" ? readManifestReorder(entry).suggested : 0]),
    ),
  );
  const [reason, setReason] = useState("Restock");
  const [note, setNote] = useState("");
  const [expectedAt, setExpectedAt] = useState("");
  const [supplierId, setSupplierId] = useState(item.supplierId);
  const [reorderPoint, setReorderPoint] = useState(item.reorderPoint);
  const [safetyStock, setSafetyStock] = useState(item.safetyStock);
  const [unitCost, setUnitCost] = useState(item.unitCostCents / 100);
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);
  const title =
    action === "ledger"
      ? item.name
      : action === "adjust"
        ? "Adjust stock"
        : action === "edit"
          ? "Edit item"
          : action === "transfer"
            ? "Transfer stock"
            : "Create purchase order";
  const supplierCount = new Set(items.map((entry) => entry.supplierId)).size;
  const stock = readManifestStock(item);
  const source = item.locations.find((location) => location.locationId === locationId);
  const available = source ? source.onHand - source.allocated : 0;
  const totalUnits = Object.values(quantities).reduce((total, units) => total + units, 0);
  function save() {
    try {
      requestId.current ??= crypto.randomUUID();
      const id = requestId.current;
      const apply = (current: ManifestInventoryBook) =>
        action === "edit"
          ? updateManifestStockItem(current, item.id, {
              supplierId,
              reorderPoint,
              safetyStock,
              unitCostCents: Math.round(unitCost * 100),
            })
          : action === "adjust"
            ? adjustManifestStock(current, {
                id,
                itemId: item.id,
                locationId,
                action: adjustment,
                quantity,
                reason,
                note,
              })
            : action === "transfer"
              ? items.reduce((next, entry) => {
                  const units = items.length === 1 ? quantity : quantities[entry.id];
                  return units > 0
                    ? transferManifestStock(next, {
                        id: `${id}:${entry.id}`,
                        itemId: entry.id,
                        from: locationId,
                        to,
                        units,
                        note,
                      })
                    : next;
                }, current)
              : createManifestDraftOrders(current, {
                  id,
                  locationId,
                  expectedAt,
                  note,
                  lines: items
                    .map((entry) => ({ itemId: entry.id, units: quantities[entry.id] ?? 0 }))
                    .filter((line) => line.units > 0),
                });
      const preview = apply(book);
      if (preview === book && action === "transfer")
        throw new Error("Enter a positive quantity to transfer.");
      onCommit(apply);
      onClose();
      toast.success(
        action === "po"
          ? `${preview.orders.length - book.orders.length} draft purchase ${preview.orders.length - book.orders.length === 1 ? "order" : "orders"} created`
          : action === "transfer"
            ? "Stock transferred and movements recorded"
            : action === "edit"
              ? "Inventory item updated"
              : "Stock adjustment recorded",
      );
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : "Could not update the inventory.");
    }
  }
  const noteField = (
    <Field>
      <FieldLabel htmlFor="manifest-stock-note">
        {action === "adjust" ? "Note (optional)" : "Note"}
      </FieldLabel>
      {action === "adjust" ? (
        <Input
          id="manifest-stock-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. PO received, cycle count..."
        />
      ) : (
        <Textarea
          id="manifest-stock-note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={
            action === "po"
              ? "e.g. rush order, split shipment accepted"
              : "e.g. balancing East depot coverage"
          }
        />
      )}
    </Field>
  );
  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        className="manifest-inventory-sheet"
        onCloseAutoFocus={(event) => {
          const target = returnFocus.current?.isConnected
            ? returnFocus.current
            : fallbackFocus.current;
          if (target?.isConnected) {
            event.preventDefault();
            target.focus();
          }
        }}
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {action === "po"
              ? `${items.length} ${items.length === 1 ? "SKU" : "SKUs"} · ${supplierCount === 1 ? book.suppliers.find((supplier) => supplier.id === item.supplierId)?.name : `${supplierCount} suppliers`}`
              : `${item.name} · ${item.sku}`}
          </SheetDescription>
          {action === "ledger" && (
            <Badge variant={manifestStatusVariant(manifestStockStatus(item))}>
              {manifestStockStatus(item)}
            </Badge>
          )}
        </SheetHeader>
        <div className="manifest-inventory-sheet-body">
          <FormProblem message={error} />
          {action === "ledger" ? (
            <ManifestStockDetail book={book} item={item} href={href} />
          ) : action === "edit" ? (
            <>
              <ManifestInventoryPanel title="Sourcing">
                <FieldGroup>
                  <FinanceSelect
                    field
                    label="Supplier"
                    value={supplierId}
                    options={book.suppliers.map((supplier) => ({
                      value: supplier.id,
                      label: supplier.name,
                    }))}
                    onChange={setSupplierId}
                  />
                  <FieldDescription>
                    Stock location and bin are set per location. Use Transfer to move stock between
                    them.
                  </FieldDescription>
                </FieldGroup>
              </ManifestInventoryPanel>
              <ManifestInventoryPanel title="Reordering">
                <div className="manifest-inventory-form-pair">
                  <ManifestInventoryNumber
                    label="Reorder point"
                    value={reorderPoint}
                    onChange={setReorderPoint}
                  />
                  <ManifestInventoryNumber
                    label="Safety stock"
                    value={safetyStock}
                    onChange={setSafetyStock}
                  />
                </div>
                <FieldDescription>
                  {stock.available} available today. Stock levels change through Adjust stock, so
                  every movement is recorded.
                </FieldDescription>
              </ManifestInventoryPanel>
              <ManifestInventoryPanel title="Cost">
                <ManifestInventoryNumber
                  label="Unit cost"
                  value={unitCost}
                  onChange={setUnitCost}
                  currency
                />
              </ManifestInventoryPanel>
            </>
          ) : action === "adjust" ? (
            <>
              <div className="manifest-inventory-detail-values">
                {[
                  { label: "On hand", value: stock.onHand },
                  { label: "Allocated", value: stock.allocated },
                  { label: "Available", value: stock.available },
                ].map((metric) => (
                  <div key={metric.label}>
                    <small>{metric.label}</small>
                    <strong>{metric.value}</strong>
                  </div>
                ))}
              </div>
              <ManifestInventoryPanel title="Adjustment">
                <FieldGroup>
                  <FinanceSelect
                    field
                    label="Location"
                    value={locationId}
                    options={book.locations.map((location) => ({
                      value: location.id,
                      label: `${location.name} · ${item.locations.find((entry) => entry.locationId === location.id)?.onHand ?? 0} on hand`,
                    }))}
                    onChange={setLocationId}
                  />
                  <div className="manifest-inventory-form-pair">
                    <FinanceSelect
                      field
                      label="Action"
                      value={adjustment}
                      options={[
                        { value: "add", label: "Add stock" },
                        { value: "remove", label: "Remove stock" },
                        { value: "set", label: "Set stock" },
                      ]}
                      onChange={setAdjustment}
                    />
                    <ManifestInventoryNumber
                      label="Quantity"
                      value={quantity}
                      onChange={setQuantity}
                    />
                  </div>
                  <FinanceSelect
                    field
                    label="Reason"
                    value={reason}
                    options={["Restock", "Cycle count", "Damage", "Return", "Correction"].map(
                      (value) => ({ value, label: value }),
                    )}
                    onChange={setReason}
                  />
                  {noteField}
                </FieldGroup>
              </ManifestInventoryPanel>
            </>
          ) : action === "transfer" ? (
            <ManifestInventoryPanel title="Move">
              <FieldGroup>
                <div className="manifest-inventory-form-pair">
                  <FinanceSelect
                    field
                    label="From"
                    value={locationId}
                    options={book.locations.map((location) => ({
                      value: location.id,
                      label: location.name,
                    }))}
                    onChange={setLocationId}
                  />
                  <Field>
                    <FieldLabel htmlFor="manifest-stock-destination">To</FieldLabel>
                    <Select value={to} onValueChange={setTo}>
                      <SelectTrigger id="manifest-stock-destination" aria-label="To">
                        <SelectValue placeholder="Pick a location" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {book.locations
                            .filter((location) => location.id !== locationId)
                            .map((location) => (
                              <SelectItem key={location.id} value={location.id}>
                                {location.name}
                              </SelectItem>
                            ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                {items.length === 1 ? (
                  <ManifestInventoryNumber label="Units" value={quantity} onChange={setQuantity} />
                ) : (
                  items.map((entry) => (
                    <ManifestInventoryNumber
                      key={entry.id}
                      label={`Units for ${entry.name} · ${entry.sku}`}
                      value={quantities[entry.id] ?? 0}
                      onChange={(units) =>
                        setQuantities((current) => ({ ...current, [entry.id]: units }))
                      }
                    />
                  ))
                )}
                <FieldDescription>
                  {items.length === 1
                    ? `${available} available to move. `
                    : "Each source location must hold enough available stock. "}
                  Allocated units stay put: they are committed to orders shipping from there.
                </FieldDescription>
                {noteField}
              </FieldGroup>
            </ManifestInventoryPanel>
          ) : (
            <>
              <ManifestInventoryPanel title="Items">
                <ul className="manifest-inventory-po-lines">
                  {items.map((entry) => (
                    <li key={entry.id}>
                      <img src={entry.image} alt="" />
                      <div>
                        <strong>{entry.name}</strong>
                        <small>
                          {entry.sku}
                          {supplierCount > 1 &&
                            ` · ${book.suppliers.find((supplier) => supplier.id === entry.supplierId)?.name}`}
                        </small>
                      </div>
                      <ManifestInventoryNumber
                        hideLabel
                        label={`Order quantity for ${entry.name} · ${entry.sku}`}
                        value={quantities[entry.id] ?? 0}
                        onChange={(units) =>
                          setQuantities((current) => ({ ...current, [entry.id]: units }))
                        }
                      />
                    </li>
                  ))}
                </ul>
              </ManifestInventoryPanel>
              <ManifestInventoryPanel title="Details">
                <FieldGroup>
                  <FinanceSelect
                    field
                    label="Receive into"
                    value={locationId}
                    options={book.locations.map((location) => ({
                      value: location.id,
                      label: location.name,
                    }))}
                    onChange={setLocationId}
                  />
                  <Field>
                    <FieldLabel htmlFor="manifest-po-expected">Expected delivery</FieldLabel>
                    <Input
                      id="manifest-po-expected"
                      type="date"
                      value={expectedAt}
                      onChange={(event) => setExpectedAt(event.target.value)}
                    />
                  </Field>
                  {noteField}
                </FieldGroup>
              </ManifestInventoryPanel>
              <div className="manifest-inventory-total-units">
                <span>Total units</span>
                <strong>{totalUnits}</strong>
              </div>
            </>
          )}
        </div>
        {action !== "ledger" && (
          <SheetFooter>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={save}
              disabled={
                action === "po"
                  ? totalUnits <= 0
                  : action === "transfer"
                    ? !to ||
                      to === locationId ||
                      (items.length === 1 ? quantity <= 0 : totalUnits <= 0)
                    : action === "adjust" && adjustment !== "set"
                      ? quantity <= 0
                      : false
              }
            >
              {action === "po"
                ? "Create draft PO"
                : action === "transfer"
                  ? "Transfer stock"
                  : action === "edit"
                    ? "Save changes"
                    : "Save adjustment"}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
