// ReUI Stepper indicators, Frame, Timeline and editable input groups,
// with independent order, tracking and shipment state for a local order.
import { Check, FileText, Pencil, Trash2, Truck } from "lucide-react";
import { useState } from "react";
import type { BlockProps } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Stepper, StepperItem, StepperIndicator, StepperTitle } from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DispatchFacts, DispatchFrame, DispatchSheet, DispatchDetail } from "./dispatchdesk-sheet";
import {
  LabelPreview,
  ParcelRoute,
  ParcelSummary,
  ShipmentItems,
  ShippingTerms,
} from "./dispatchdesk-parcel";
import {
  firstContents,
  itemIssue,
  orderSummary,
  parcel,
  parcelProducts,
  shippingLabel,
  usd,
  type Contents,
} from "./dispatchdesk-parcel-model";
import { InvoiceDateField } from "./grid-advanced-invoice-manager-controls";
import { RecordDetails } from "./ops-record";

const stages = ["Picking", "Packed", "Shipping", "Delivered"];
function CarrierProgress({ delivered }: { delivered: boolean }) {
  return (
    <div className="space-y-4 border-t pt-4">
      <div className="flex flex-wrap items-center gap-2 font-medium">
        <Truck className="size-4" />
        Birch Express
      </div>
      <Stepper value={delivered ? 4 : 3} aria-label="Delivery status">
        <div className="grid grid-cols-4" role="list">
          {stages.map((stage, i) => (
            <StepperItem
              key={stage}
              step={i + 1}
              role="listitem"
              className="relative flex-1 flex-col items-center gap-1"
            >
              {i > 0 && (
                <span
                  className={
                    "absolute end-1/2 top-3 h-px w-full " +
                    (i < 3 || delivered ? "bg-primary" : "bg-border")
                  }
                />
              )}
              <StepperIndicator className="relative size-6">
                {i < 2 || delivered ? <Check className="size-3.5" /> : i + 1}
              </StepperIndicator>
              <StepperTitle className="text-[11px] sm:text-xs">{stage}</StepperTitle>
            </StepperItem>
          ))}
        </div>
      </Stepper>
    </div>
  );
}

function EditShipment({
  items,
  note,
  save,
}: {
  items: Contents;
  note: string;
  save: (next: Contents, note: string) => void;
}) {
  const [quantity, setQuantity] = useState(items.quantity.map(String));
  const [memo, setMemo] = useState(note);
  const [issue, setIssue] = useState("");
  return (
    <form
      className="grid min-w-0 gap-4 text-sm"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const next = { ...items, quantity: quantity.map(Number) };
        const error = itemIssue(next);
        if (error) return setIssue(error);
        save(next, memo.trim());
      }}
    >
      {parcelProducts.map((item, i) => (
        <label className="grid gap-1.5" key={item.sku}>
          {item.name} quantity
          <Input
            type="number"
            min={1}
            max={99}
            value={quantity[i]}
            onChange={(e) => setQuantity(quantity.map((n, k) => (i === k ? e.target.value : n)))}
          />
        </label>
      ))}
      <label className="grid gap-1.5">
        Order note
        <Textarea maxLength={240} value={memo} onChange={(e) => setMemo(e.target.value)} />
      </label>
      {issue && (
        <p role="alert" className="text-destructive">
          {issue}
        </p>
      )}
      <Button type="submit">Save order</Button>
    </form>
  );
}

export default function OrderDetails({ block }: BlockProps) {
  const [items, setItems] = useState(firstContents);
  const [note, setNote] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [day, setDay] = useState(parcel.shipDay);
  const [dialog, setDialog] = useState<{ title: string; anchor: HTMLElement } | null>(null);
  const summary = orderSummary(items);
  const issue = itemIssue(items);
  const show = (title: string, anchor: HTMLElement) => setDialog({ title, anchor });
  const close = () => setDialog(null);
  const actions = (
    <>
      <Button
        size="sm"
        variant="outline"
        className="text-destructive"
        onClick={(e) => show("Delete order?", e.currentTarget)}
      >
        <Trash2 />
        Delete
      </Button>
      <Button size="sm" variant="outline" onClick={(e) => show("Order Tracking", e.currentTarget)}>
        <Truck />
        Order Tracking
      </Button>
      <Button size="sm" disabled={!!issue} onClick={(e) => show("Shipping Label", e.currentTarget)}>
        <FileText />
        View Shipping Label
      </Button>
    </>
  );
  return (
    <DispatchSheet
      label={block.name}
      trigger="Open Order Details"
      title="Order Details"
      description={"Items, route and totals for " + parcel.order}
      footer={
        deleted ? (
          <Button onClick={() => setDeleted(false)}>Restore order</Button>
        ) : (
          <>
            <ShippingTerms />
            {actions}
          </>
        )
      }
    >
      {deleted ? (
        <p role="status" className="rounded-lg border p-4 text-sm">
          Order {parcel.order} was removed from this preview.
        </p>
      ) : (
        <>
          <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                Order: {parcel.order}
                <Badge variant={delivered ? "success-light" : "info-light"}>
                  {delivered ? "Delivered" : "Shipped"}
                </Badge>
              </h2>
              <DispatchFacts
                items={[
                  ["Created", parcel.placed],
                  [
                    "Customer",
                    <button
                      key="customer"
                      className="hover:underline"
                      onClick={(e) => show(parcel.customer, e.currentTarget)}
                    >
                      {parcel.customer}
                    </button>,
                  ],
                ]}
              />
            </div>
            <div className="flex flex-wrap gap-1 max-sm:[&>button]:px-1.5 max-sm:[&>button]:text-xs max-sm:[&>button>svg]:hidden sm:gap-2">
              {actions}
            </div>
          </header>
          <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(14rem,1fr)]">
            <div className="min-w-0 space-y-4">
              <DispatchFrame title="Order Data">
                <DispatchFacts
                  items={[
                    ["Items", summary.items + " Items"],
                    ["Total Price", usd(summary.subtotal)],
                    ["Shipping Priority", "High"],
                    ["Delivery Method", "Express Delivery"],
                  ]}
                />
                {note && <p className="mt-3 border-t pt-3 wrap-anywhere">{note}</p>}
              </DispatchFrame>
              <ShipmentItems
                values={items}
                onChange={setItems}
                actions={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => show("Edit order", e.currentTarget)}
                  >
                    <Pencil />
                    Edit items
                  </Button>
                }
              />
              {issue && (
                <p role="alert" className="text-sm text-destructive">
                  {issue}
                </p>
              )}
              <div className="space-y-5 rounded-xl border p-4">
                <ParcelRoute />
                <CarrierProgress delivered={delivered} />
              </div>
            </div>
            <ParcelSummary
              items={[
                ["Subtotal", summary.subtotal],
                ["Shipping", summary.shipping],
                ["Tax", summary.tax],
              ]}
              total={summary.total}
            />
          </div>
        </>
      )}
      {dialog && (
        <DispatchDetail
          title={dialog.title}
          description={parcel.order + " · Local demonstration"}
          onClose={close}
          returnTo={dialog.anchor}
        >
          {dialog.title === "Delete order?" ? (
            <>
              <p className="text-sm">
                Remove this order from the list? You can restore it during this preview.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={close}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => {
                    setDeleted(true);
                    close();
                  }}
                >
                  Delete order
                </Button>
              </div>
            </>
          ) : dialog.title === parcel.customer ? (
            <RecordDetails
              items={[
                ["Address", parcel.destination],
                ["City", parcel.city],
                ["Customer since", "2024"],
              ]}
            />
          ) : dialog.title === "Edit order" ? (
            <EditShipment
              note={note}
              items={items}
              save={(v, n) => {
                setItems(v);
                setNote(n);
                close();
              }}
            />
          ) : dialog.title === "Order Tracking" ? (
            <>
              <RecordDetails
                items={[
                  ["Tracking number", parcel.tracking],
                  ["Status", delivered ? "Delivered" : "Shipped"],
                ]}
              />
              <InvoiceDateField
                label="Shipping date"
                value={day}
                min={parcel.shipDay}
                onChange={setDay}
              />
              <CarrierProgress delivered={delivered} />
              <Button
                onClick={() => {
                  setDelivered(!delivered);
                  close();
                }}
              >
                {delivered ? "Undo delivery" : "Mark delivered"}
              </Button>
            </>
          ) : (
            <LabelPreview content={shippingLabel(items, day)} />
          )}
        </DispatchDetail>
      )}
    </DispatchSheet>
  );
}
