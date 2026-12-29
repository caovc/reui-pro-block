// ReUI c-dialog-6, c-sheet-4 and c-input-group-12, MIT © Keenthemes.
// Keep the route, quote and validation in one form at all widths.
import { Check, Package, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { BlockProps } from "@/data/types";
import {
  DispatchFacts,
  DispatchFrame,
  DispatchDetail,
  DispatchBoundary,
} from "./dispatchdesk-sheet";
import {
  LabelPreview,
  ParcelRoute,
  ParcelSummary,
  ShipmentItems,
  ShippingTerms,
  WeightField,
} from "./dispatchdesk-parcel";
import {
  carrierBoxes,
  dimensions,
  firstContents,
  firstPackage,
  orderSummary,
  packageQuote,
  parcel,
  parcelTypes,
  shippingIssue,
  shippingLabel,
  updateUnit,
  usd,
  weigh,
  type Pack,
} from "./dispatchdesk-parcel-model";
import { Choice, GridTabs } from "./grid-advanced-shared";
import { InvoiceDateField } from "./grid-advanced-invoice-manager-controls";

function CustomPackage({ pack, change }: { pack: Pack; change: (v: Pack) => void }) {
  const patch = (values: Partial<Pack>) => change({ ...pack, ...values });
  return (
    <div className="grid min-w-0 grid-cols-2 items-end gap-3 p-3 text-sm sm:grid-cols-6">
      <label className="col-span-2 grid gap-1.5">
        Package Name
        <Input value={pack.name} maxLength={55} onChange={(e) => patch({ name: e.target.value })} />
      </label>
      <div className="col-span-2 grid gap-1.5">
        Package Type
        <Choice
          className="w-full"
          label="Package Type"
          options={parcelTypes}
          value={pack.type}
          onChange={(type) => patch({ type })}
        />
      </div>
      <div className="col-span-2 grid gap-1.5">
        Total Weight
        <WeightField
          label="Total Weight"
          value={pack.weight}
          onChange={(weight) => patch({ weight })}
        />
      </div>
      {dimensions.map((k) => (
        <label key={k} className="grid gap-1.5 capitalize">
          {k}
          <Input
            type="number"
            aria-label={k[0].toUpperCase() + k.slice(1)}
            min=".01"
            step=".01"
            value={pack[k]}
            onChange={(e) => patch({ [k]: e.target.value })}
          />
        </label>
      ))}
      <div className="grid gap-1.5 sm:col-span-3">
        Dimension Unit
        <Choice
          className="w-full min-w-0"
          value={pack.unit}
          label="Dimension Unit"
          options={["cm", "in"]}
          onChange={(unit) => change(updateUnit(pack, unit))}
        />
      </div>
      <label className="col-span-full flex items-center gap-2">
        <Checkbox checked={pack.save} onCheckedChange={(v) => patch({ save: v === true })} />
        Save package for future orders
      </label>
    </div>
  );
}

export default function ShippingLabel({ block }: BlockProps) {
  const [open, setOpen] = useState(true);
  const [items, setItems] = useState(firstContents);
  const [pack, setPack] = useState(firstPackage);
  const [saved, setSaved] = useState(firstPackage);
  const [day, setDay] = useState(parcel.shipDay);
  const [send, setSend] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [popup, setPopup] = useState<{
    kind: "shipping" | "boxes" | "label";
    anchor: HTMLElement;
  } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const quote = packageQuote(pack, items);
  const issue = shippingIssue(pack, items, day);
  const dismiss = () => setPopup(null);
  function changeOpen(next: boolean) {
    if (next) {
      setPack(saved);
      setItems(firstContents());
      setAttempted(false);
      setDay(parcel.shipDay);
      setSend(false);
    }
    setOpen(next);
  }
  return (
    <section
      aria-label={block.name}
      className="reui-reference grid min-h-80 place-items-center p-4"
    >
      <DispatchBoundary>
        {(onEscapeKeyDown) => (
          <Dialog open={open} onOpenChange={changeOpen}>
            <DialogTrigger asChild>
              <Button ref={trigger} variant="outline">
                Open Shipping Label
              </Button>
            </DialogTrigger>
            <DialogContent
              onEscapeKeyDown={onEscapeKeyDown}
              showCloseButton={false}
              className="reui-reference flex max-h-[94dvh] max-w-[calc(100%-1rem)] min-w-0 flex-col gap-0 p-0 sm:max-w-[min(64rem,96vw)]"
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                close.current?.focus();
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                trigger.current?.focus();
              }}
            >
              <DialogHeader className="flex-row items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
                <DialogTitle>Create Shipping Label</DialogTitle>
                <DialogDescription className="sr-only">
                  Confirm items, package, address and charges for order {parcel.order}.
                </DialogDescription>
                <DialogClose asChild>
                  <Button
                    ref={close}
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Close create shipping label dialog"
                  >
                    <X />
                  </Button>
                </DialogClose>
              </DialogHeader>
              <div
                data-dispatch-body=""
                className="grid min-h-0 flex-1 gap-4 overflow-y-auto overscroll-contain p-3 sm:p-6 md:grid-cols-[minmax(0,2fr)_minmax(14rem,1fr)]"
              >
                <div className="min-w-0 space-y-4">
                  <div className="space-y-5 rounded-lg border p-4">
                    <ParcelRoute />
                    <DispatchFacts
                      items={[
                        ["Order ID", parcel.order],
                        ["Placed", parcel.placed],
                        ["Total Price", usd(orderSummary(items).subtotal)],
                        ["Shipping Priority", "High"],
                      ]}
                    />
                  </div>
                  <ShipmentItems
                    values={items}
                    onChange={(next) => {
                      if (Number(pack.weight) === weigh(items) / 100)
                        setPack({ ...pack, weight: String(weigh(next) / 100) });
                      setItems(next);
                    }}
                  />
                  <DispatchFrame title="Packaging" flush>
                    <GridTabs
                      value={pack.carrier ? "Carrier Package" : "Custom Package"}
                      onChange={(v) => setPack({ ...pack, carrier: v === "Carrier Package" })}
                      label="Packaging"
                      items={["Custom Package", "Carrier Package"]}
                    >
                      {pack.carrier ? (
                        <div className="space-y-3 p-4">
                          <h3 className="font-medium">Use a carrier-provided box.</h3>
                          <p className="text-muted-foreground">
                            Select a flat-rate box to skip dimensions and use carrier pickup.
                          </p>
                          {pack.box && (
                            <p role="status" className="flex items-center gap-1.5">
                              <Check className="size-4" />
                              {pack.box}
                            </p>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => setPopup({ kind: "boxes", anchor: e.currentTarget })}
                          >
                            <Package />
                            Browse Carrier Boxes
                          </Button>
                        </div>
                      ) : (
                        <CustomPackage pack={pack} change={setPack} />
                      )}
                    </GridTabs>
                  </DispatchFrame>
                </div>
                <ParcelSummary
                  items={[
                    ["Subtotal", quote.subtotal],
                    ["Discount", 0],
                    ["Handling", quote.fee],
                  ]}
                  total={quote.total}
                >
                  <InvoiceDateField
                    label="Shipping Date"
                    min={parcel.shipDay}
                    value={day}
                    onChange={setDay}
                  />
                  <div className="flex items-start gap-2 text-sm">
                    <Checkbox
                      className="mt-0.5"
                      aria-label="Send Shipping Info to Customer"
                      checked={send}
                      onCheckedChange={(v) => setSend(v === true)}
                    />
                    <span>
                      Send{" "}
                      <button
                        className="font-medium underline underline-offset-2"
                        onClick={(e) => setPopup({ kind: "shipping", anchor: e.currentTarget })}
                      >
                        Shipping Info
                      </button>{" "}
                      to Customer
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Local preview. No payment, shipment or email.
                  </p>
                </ParcelSummary>
              </div>
              <footer className="flex flex-wrap items-center justify-end gap-2 border-t p-3 sm:px-6">
                {attempted && issue && (
                  <p role="alert" className="w-full text-destructive">
                    {issue}
                  </p>
                )}
                <ShippingTerms />
                <Button variant="outline" onClick={() => changeOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={(e) => {
                    setAttempted(true);
                    if (issue) return;
                    if (pack.save && !pack.carrier) setSaved(pack);
                    setPopup({ kind: "label", anchor: e.currentTarget });
                  }}
                >
                  Buy Shipping Label
                </Button>
              </footer>
              {popup && (
                <DispatchDetail
                  title={
                    popup.kind === "boxes"
                      ? "Carrier boxes"
                      : popup.kind === "shipping"
                        ? "Shipping Info"
                        : "Shipping label ready"
                  }
                  description={
                    popup.kind === "boxes"
                      ? "Choose a sample flat-rate box."
                      : popup.kind === "shipping"
                        ? "Notification preview for " + parcel.customer
                        : send
                          ? "Notification preview included. No email was sent."
                          : "Local preview. No charge was made."
                  }
                  onClose={dismiss}
                  returnTo={popup.anchor}
                >
                  {popup.kind === "boxes" ? (
                    carrierBoxes.map((box) => (
                      <Button
                        variant="outline"
                        className="h-auto flex-wrap justify-between py-3"
                        key={box.name}
                        onClick={() => {
                          setPack({ ...pack, box: box.name });
                          dismiss();
                        }}
                      >
                        {box.name}
                        <span>
                          {box.weight} kg · {usd(box.price)}
                        </span>
                      </Button>
                    ))
                  ) : popup.kind === "shipping" ? (
                    <p className="text-sm">
                      Your order {parcel.order} ships on {day} with Birch Express. Tracking number{" "}
                      {parcel.tracking}.
                    </p>
                  ) : (
                    <>
                      <LabelPreview content={shippingLabel(items, day, pack)} />
                      <Button
                        onClick={() => {
                          dismiss();
                          setOpen(false);
                        }}
                      >
                        Done
                      </Button>
                    </>
                  )}
                </DispatchDetail>
              )}
            </DialogContent>
          </Dialog>
        )}
      </DispatchBoundary>
    </section>
  );
}
