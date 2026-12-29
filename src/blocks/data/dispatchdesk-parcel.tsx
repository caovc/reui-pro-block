// ReUI c-timeline-3 and c-input-group-12 (MIT, Keenthemes).
// Parcel and item fields are shared by the order and the label preview.
import { Copy, Download, Home, Warehouse } from "lucide-react";
import { useState, type ReactNode } from "react";
import {
  Timeline,
  TimelineItem,
  TimelineIndicator,
  TimelineHeader,
  TimelineTitle,
  TimelineSeparator,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupInput, InputGroupAddon } from "@/components/ui/input-group";
import { useCopyToClipboard } from "../application/empty-variants/team-setup/free/use-copy-to-clipboard";
import { historyBlob } from "../application/history-files";
import { downloadContent } from "../application/navbar-variants/toolbars/download";
import { wishlistArtwork } from "../commerce/wishlist-artwork";
import { DispatchFrame, DispatchDetail } from "./dispatchdesk-sheet";
import { parcel, parcelProducts, usd, type Contents } from "./dispatchdesk-parcel-model";
import { RecordDetails } from "./ops-record";

export function ParcelRoute() {
  return (
    <Timeline value={2} className="ms-5">
      {[parcel.pickup, parcel.destination + ", " + parcel.city].map((name, i) => (
        <TimelineItem key={name} step={i + 1} className="pb-4 last:pb-0">
          <TimelineHeader>
            <TimelineSeparator />
            <TimelineIndicator className="flex size-6 items-center justify-center rounded-full border bg-background">
              {i ? <Home className="size-3" /> : <Warehouse className="size-3" />}
            </TimelineIndicator>
            <TimelineTitle className="ps-2 text-sm font-normal">
              <span className="sr-only">{i ? "Destination" : "Origin"}</span>
              {name}
            </TimelineTitle>
          </TimelineHeader>
        </TimelineItem>
      ))}
    </Timeline>
  );
}

export function WeightField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <InputGroup>
      <InputGroupInput
        type="number"
        step=".01"
        min=".01"
        max="30"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <InputGroupAddon align="inline-end">kg</InputGroupAddon>
    </InputGroup>
  );
}

export function ShipmentItems({
  values,
  onChange,
  actions,
}: {
  values: Contents;
  onChange: (v: Contents) => void;
  actions?: ReactNode;
}) {
  const [selected, setSelected] = useState<{ i: number; anchor: HTMLElement } | null>(null);
  const product = selected ? parcelProducts[selected.i] : null;
  return (
    <DispatchFrame title="Products" actions={actions} flush>
      <div className="divide-y">
        {parcelProducts.map((item, i) => (
          <article key={item.sku} className="flex flex-wrap items-center gap-3 p-3">
            <button
              type="button"
              className="shrink-0 overflow-hidden rounded-lg border bg-muted"
              aria-label={"View " + item.name}
              onClick={(e) => setSelected({ i, anchor: e.currentTarget })}
            >
              <img
                alt=""
                src={wishlistArtwork("shoe", item.tone)}
                className="size-16 object-cover"
              />
            </button>
            <div className="min-w-32 flex-1">
              <button
                className="text-start font-medium hover:underline"
                onClick={(e) => setSelected({ i, anchor: e.currentTarget })}
              >
                {item.name}
              </button>
              <p className="text-xs text-muted-foreground">
                SKU: {item.sku} · Color {item.color}
                {values.quantity[i] > 1 && " × " + values.quantity[i]}
              </p>
            </div>
            <label className="flex w-full items-center justify-between gap-2 text-xs text-muted-foreground sm:w-28 sm:flex-col sm:items-start">
              Weight
              <div className="w-28 text-foreground">
                <WeightField
                  label={"Weight of " + item.name + " in kilograms"}
                  value={values.weights[i]}
                  onChange={(v) =>
                    onChange({
                      ...values,
                      weights: values.weights.map((n, index) => (index === i ? v : n)),
                    })
                  }
                />
              </div>
            </label>
          </article>
        ))}
      </div>
      {product && selected && (
        <DispatchDetail
          title={product.name}
          description={product.sku + " · " + itemText(values, selected.i)}
          onClose={() => setSelected(null)}
          returnTo={selected.anchor}
        >
          <img
            className="h-44 w-full rounded-md bg-muted object-contain"
            alt={product.color + " shoe"}
            src={wishlistArtwork("shoe", product.tone)}
          />
          <RecordDetails
            items={[
              ["Color", product.color],
              ["Unit price", usd(product.price)],
              ["Line total", usd(product.price * values.quantity[selected.i])],
            ]}
          />
        </DispatchDetail>
      )}
    </DispatchFrame>
  );
}
function itemText(values: Contents, i: number) {
  return values.quantity[i] + " × " + (values.weights[i] || "—") + " kg";
}

export function ParcelSummary({
  items,
  total,
  children,
}: {
  items: [string, number][];
  total: number;
  children?: ReactNode;
}) {
  return (
    <DispatchFrame title="Summary" className="self-start">
      <div className="space-y-4 text-sm">
        <div className="space-y-1 border-b pb-4">
          <h4 className="font-medium">Shipping to {parcel.customer}</h4>
          <p className="text-muted-foreground">
            {parcel.destination}
            <br />
            {parcel.city}
          </p>
        </div>
        <h4 className="font-medium">Price Details</h4>
        <dl className="space-y-2.5 tabular-nums">
          {items.map(([name, cents]) => (
            <div key={name} className="flex justify-between gap-2">
              <dt className="text-muted-foreground">{name}</dt>
              <dd>{usd(cents)}</dd>
            </div>
          ))}
          <div className="flex justify-between gap-2 border-t pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd aria-live="polite">{usd(total)}</dd>
          </div>
        </dl>
        {children}
      </div>
    </DispatchFrame>
  );
}

export function ShippingTerms() {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <div className="me-auto text-xs text-muted-foreground">
      Read Shipping{" "}
      <button
        type="button"
        className="font-medium text-foreground underline underline-offset-2"
        onClick={(e) => setAnchor(e.currentTarget)}
      >
        Terms &amp; Conditions
      </button>
      {anchor && (
        <DispatchDetail
          title="Shipping terms"
          description="Local demonstration only"
          onClose={() => setAnchor(null)}
          returnTo={anchor}
        >
          <p className="text-sm">
            Use a package big enough for all items. The weight must include the contents and stay
            within 30 kg. Preview labels do not book pickup, charge a card or contact the customer.
          </p>
          <Button onClick={() => setAnchor(null)}>Got it</Button>
        </DispatchDetail>
      )}
    </div>
  );
}

export function LabelPreview({ content }: { content: string }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard();
  const [attempted, setAttempted] = useState(false);
  return (
    <div className="grid min-w-0 gap-3">
      <pre className="rounded-md border bg-muted/40 p-3 text-xs leading-5 wrap-anywhere whitespace-pre-wrap">
        {content}
      </pre>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => {
            setAttempted(true);
            if (navigator.clipboard) copyToClipboard(parcel.tracking);
          }}
        >
          <Copy />
          Copy tracking
        </Button>
        <Button
          onClick={() => {
            const name = parcel.order + "-label.pdf";
            downloadContent(name, historyBlob({ name, content }));
          }}
        >
          <Download />
          Download PDF
        </Button>
      </div>
      {attempted && (
        <p role="status" className="text-sm">
          {isCopied ? "Tracking number copied." : "Tracking number: " + parcel.tracking}
        </p>
      )}
    </div>
  );
}
