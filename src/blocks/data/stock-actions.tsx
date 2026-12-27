import { useRef, useState, type RefObject, type ReactNode } from "react";
import { Box, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FinanceSelect } from "./grid-advanced-finance-controls";
import { PlanningNumber } from "./grid-advanced-planning-controls";
import { planningMoney, type PlanningResult } from "./grid-advanced-planning-common";
import { StockBadge, StockIdentity } from "./stock-cells";
import type { StockAction } from "./stock-controls";
import { StockDetails, StockDrafts } from "./stock-details";
import type { StockRow } from "./stock-metrics";
import {
  archiveProduct,
  changeStock,
  draftOrders,
  revisePoint,
  type StockBook,
} from "./stock-model";
import { ledgerDate, healthDate, type StockView } from "./stock-seed";

export type SheetRequest = { action: StockAction; targets: StockRow[]; trigger: HTMLButtonElement };
type Props = {
  request: SheetRequest;
  today?: string;
  renderProduct?: (row: StockRow) => ReactNode;
  view: StockView;
  book: StockBook;
  choices: StockRow[];
  fallback: RefObject<HTMLButtonElement | null>;
  close: () => void;
  save: (book: StockBook, message: string) => void;
};

const titles = {
  adjust: "Adjust stock",
  transfer: "Transfer stock",
  view: "Product detail",
  point: "Edit reorder point",
  order: "Create PO",
  planner: "Stock Planner",
  drafts: "Purchase drafts",
  archive: "Archive product",
};
const submits = {
  adjust: "Apply adjustment",
  transfer: "Transfer units",
  view: "Close",
  point: "Save reorder point",
  order: "Save draft",
  planner: "Save draft",
  drafts: "Close",
  archive: "Archive",
};

export function StockSheet({
  request,
  view,
  book,
  choices,
  fallback,
  close,
  save,
  today,
  renderProduct,
}: Props) {
  const [action, setAction] = useState(request.action);
  const [targets, setTargets] = useState(request.targets);
  const [mode, setMode] = useState<"add" | "remove">("add");
  const [reason, setReason] = useState("Cycle count");
  const [destination, setDestination] = useState("");
  const [units, setUnits] = useState<number | null>(action === "point" ? targets[0].point : 1);
  const [amounts, setAmounts] = useState<Record<string, number | null>>({});
  const [error, setError] = useState("");
  const alert = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const row = targets[0];
  const inLedger = action === "view" && view === "ledger";
  const detail = action === "view" && view === "reorder";
  const needsQuantity = action === "adjust" || action === "transfer" || action === "point";
  const ordering = action === "order" || action === "planner";
  const locations = Array.from(new Set(book.lots.map((item) => item.location))).filter(
    (location) => !targets.some((target) => target.location === location),
  );
  const title = inLedger ? row.name : detail ? "Reorder Detail" : titles[action];
  const quantity = (item: StockRow) => {
    if (item.id in amounts) return amounts[item.id];
    if (action === "planner") return item.suggested;
    return item.suggested || item.pack;
  };
  const total = targets.reduce((sum, item) => sum + (quantity(item) ?? 0) * item.costCents, 0);
  const submit = () => {
    let result: PlanningResult<StockBook>;
    let message: string;
    if (action === "archive") {
      result = archiveProduct(book, row.id);
      message = row.sku + " archived locally.";
    } else if (action === "point") {
      result = revisePoint(book, row.id, units ?? 0);
      message = row.sku + " reorder point updated.";
    } else if (ordering) {
      const lines = targets.map((item) => ({ lotId: item.id, units: quantity(item) ?? 0 }));
      result = draftOrders(
        book,
        action === "planner" ? lines.filter((line) => line.units > 0) : lines,
      );
      const added = result.ok ? result.value.drafts.length - book.drafts.length : 0;
      message =
        added +
        (added === 1 ? " purchase draft" : " purchase drafts") +
        " saved locally. Nothing was sent.";
    } else {
      result = changeStock(
        book,
        targets.map((target) => target.id),
        action === "transfer"
          ? { kind: "transfer", units: units ?? 0, destination }
          : { kind: mode, units: units ?? 0, reason },
        today ?? (view === "health" ? healthDate : ledgerDate),
      );
      message =
        targets.length +
        (targets.length === 1 ? " stock row" : " stock rows") +
        (action === "transfer" ? " transferred." : " adjusted.");
    }
    if (result.ok) save(result.value, message);
    else {
      setError(result.error);
      requestAnimationFrame(() => alert.current?.focus());
    }
  };
  const update = (value: number | null) => {
    setUnits(value);
    setError("");
  };
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent
        className="reui-reference min-w-0 gap-0 rounded-s-xl data-[side=right]:w-full data-[side=right]:sm:max-w-sm"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          // Base UI can run its focus cleanup while React is still replacing
          // the edited row. Resolve the destination after that commit.
          queueMicrotask(() => {
            const primary = fallback.current;
            const available = (button: HTMLButtonElement | null) =>
              button?.isConnected &&
              !button.matches(':disabled, [aria-disabled="true"], [data-disabled]');
            if (available(request.trigger)) {
              request.trigger.focus();
            } else if (available(primary)) {
              primary?.focus();
            } else {
              primary
                ?.closest("section")
                ?.querySelector<HTMLInputElement>('input[data-slot="input-group-control"]')
                ?.focus();
            }
          });
        }}
      >
        <SheetHeader className="shrink-0 border-b pe-12">
          {inLedger && (
            <div className="mb-4 flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <Box className="size-3.5" />
              {row.sku}
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <SheetTitle ref={titleRef} tabIndex={-1} className="outline-none">
              {title}
            </SheetTitle>
            {inLedger && <StockBadge status={row.status} />}
          </div>
          <SheetDescription className={inLedger ? "mt-2 text-xs" : "sr-only"}>
            {inLedger
              ? row.category + " · " + row.location
              : detail
                ? "Review availability, deficit and suggested purchase order."
                : "Sample inventory. Changes stay in this preview."}
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block">
          {action === "view" ? (
            <StockDetails book={book} view={view} row={row} />
          ) : action === "drafts" ? (
            <StockDrafts book={book} />
          ) : (
            <div className="grid min-w-0 gap-5 p-4">
              {action === "order" &&
                request.trigger === fallback.current &&
                targets.length === 1 && (
                  <FinanceSelect
                    field
                    label="Order item"
                    value={row.id}
                    className="w-full"
                    options={choices.map((item) => ({
                      value: item.id,
                      label: item.sku + " · " + item.location,
                    }))}
                    onChange={(id) => {
                      const choice = choices.find((item) => item.id === id);
                      if (choice) {
                        setTargets([choice]);
                        setError("");
                      }
                    }}
                  />
                )}
              {ordering ? (
                <>
                  <p className="text-muted-foreground">
                    {action === "planner"
                      ? "Review suggested quantities. Set a product to zero to skip it. "
                      : ""}
                    Drafts are grouped by supplier and receiving warehouse. No orders are sent.
                  </p>
                  {targets.map((item) => {
                    const adjust = (next: number | null) => {
                      setError("");
                      setAmounts((previous) => ({ ...previous, [item.id]: next }));
                    };
                    return (
                      <div key={item.id} className="grid min-w-0 gap-3 rounded-xl border p-3">
                        {renderProduct ? (
                          renderProduct(item)
                        ) : (
                          <StockIdentity view={view} row={item} />
                        )}
                        <p className="text-xs text-muted-foreground">
                          {item.supplier} · {item.location}
                          <br />
                          {item.available} available · {item.pending + (item.expected ?? 0)} pending
                        </p>
                        <PlanningNumber
                          kind="count"
                          label={"Units for " + item.sku + " at " + item.location}
                          value={quantity(item)}
                          onCommit={adjust}
                          onDraftChange={adjust}
                          nullable
                        />
                      </div>
                    );
                  })}
                </>
              ) : targets.length === 1 ? (
                renderProduct ? (
                  renderProduct(row)
                ) : (
                  <StockIdentity view={view} row={row} />
                )
              ) : (
                <div>
                  <p className="font-medium">{targets.length} selected stock rows</p>
                  <ul className="mt-2 space-y-1 text-muted-foreground">
                    {targets.map((item) => (
                      <li key={item.id}>
                        {item.sku} · {item.location}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {action === "adjust" && (
                <>
                  <FinanceSelect
                    field
                    label="Adjustment"
                    value={mode}
                    onChange={(next) => {
                      setMode(next);
                      setError("");
                    }}
                    options={[
                      { value: "add", label: "Add stock" },
                      { value: "remove", label: "Remove stock" },
                    ]}
                    className="w-full"
                  />
                  <FinanceSelect
                    field
                    label="Reason"
                    value={reason}
                    onChange={setReason}
                    className="w-full"
                    options={["Cycle count", "Delivery correction", "Damage"].map((label) => ({
                      value: label,
                      label,
                    }))}
                  />
                </>
              )}
              {action === "transfer" &&
                (locations.length > 0 ? (
                  <FinanceSelect
                    field
                    label="Destination"
                    value={destination || "none"}
                    className="w-full"
                    options={[
                      { value: "none", label: "Choose a warehouse" },
                      ...locations.map((label) => ({ value: label, label })),
                    ]}
                    onChange={(next) => {
                      setDestination(next === "none" ? "" : next);
                      setError("");
                    }}
                  />
                ) : (
                  <p role="alert">
                    No other destination is available. Select fewer source warehouses.
                  </p>
                ))}
              {needsQuantity && (
                <PlanningNumber
                  kind="count"
                  nullable
                  label={action === "point" ? "Reorder point" : "Units per SKU"}
                  value={units}
                  onCommit={update}
                  onDraftChange={update}
                />
              )}
              {action === "archive" && (
                <p>
                  Archive this product in this preview? Its units will no longer appear in the
                  totals. You can undo this change.
                </p>
              )}
            </div>
          )}
        </ScrollArea>
        {!inLedger && (
          <SheetFooter className="shrink-0 border-t">
            {error && (
              <div ref={alert} tabIndex={-1}>
                <FieldError>{error}</FieldError>
              </div>
            )}
            {ordering && (
              <p className="flex justify-between">
                <span>Order total</span>
                <strong>{planningMoney(total)}</strong>
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {action === "view" ? (
                <Button
                  className="flex-1"
                  onClick={() => {
                    setAction(detail ? "order" : "adjust");
                    requestAnimationFrame(() => titleRef.current?.focus());
                  }}
                >
                  {detail ? (
                    <>
                      <ShoppingCart />
                      Create PO
                    </>
                  ) : (
                    "Adjust stock"
                  )}
                </Button>
              ) : (
                action !== "drafts" && (
                  <Button
                    className="flex-1"
                    variant={action === "archive" ? "destructive" : "default"}
                    onClick={submit}
                    disabled={action === "transfer" && !locations.length}
                  >
                    {submits[action]}
                  </Button>
                )
              )}
              <Button variant="outline" className="flex-1" onClick={close}>
                {action === "view" || action === "drafts" ? "Close" : "Cancel"}
              </Button>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
