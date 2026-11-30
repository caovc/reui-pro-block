import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/reui/number-field";
import {
  merchantCategories,
  reconcileMerchantStock,
  type MerchantInventoryBook,
  type MerchantSku,
} from "./merchant-inventory-model";

type Location = "Central DC" | "East DC";
function quantity(sku: MerchantSku, location: Location) {
  const east = sku.eastOnHand ?? 0;
  return location === "East DC" ? east : sku.onHand - east;
}
export function MerchantCycleCount({
  book,
  onChange,
  onClose,
  onReturnFocus,
}: {
  book: MerchantInventoryBook;
  onChange: (book: MerchantInventoryBook) => void;
  onClose: () => void;
  onReturnFocus: () => void;
}) {
  const [category, setCategory] = useState("Headphones");
  const [location, setLocation] = useState<Location>("Central DC");
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const rows = book.skus.filter((sku) => sku.category === category);
  function value(sku: MerchantSku) {
    return Object.hasOwn(counts, sku.id) ? counts[sku.id] : quantity(sku, location);
  }
  const differences = rows.filter((sku) => value(sku) !== quantity(sku, location));
  const valid = rows.every((sku) => {
    const v = value(sku);
    return (
      v !== null &&
      Number.isSafeInteger(v) &&
      v >= 0 &&
      sku.onHand - quantity(sku, location) + v <= 1_000_000_000
    );
  });
  function save() {
    if (!valid) return;
    onChange(
      reconcileMerchantStock({
        ...book,
        skus: book.skus.map((sku) => {
          if (!differences.includes(sku)) return sku;
          const counted = value(sku)!;
          const total = sku.onHand - quantity(sku, location) + counted;
          return {
            ...sku,
            onHand: total,
            eastOnHand: location === "East DC" ? counted : sku.eastOnHand,
            backordered: total === 0 && sku.backordered,
          };
        }),
      }),
    );
    onClose();
  }
  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent
        className="reui-reference max-h-[90dvh] overflow-y-auto"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onReturnFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Cycle count</DialogTitle>
          <DialogDescription>
            Count a category on the shelf. Save the count to update stock on hand.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Category
            <Select
              value={category}
              onValueChange={(next) => {
                setCategory(next);
                setCounts({});
              }}
            >
              <SelectTrigger aria-label="Category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {merchantCategories.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <div className="grid gap-1 text-sm">
            Location
            <ToggleGroup
              type="single"
              value={location}
              aria-label="Location"
              onValueChange={(next) => {
                if (next === "East DC" || next === "Central DC") {
                  setLocation(next);
                  setCounts({});
                }
              }}
            >
              {(["Central DC", "East DC"] as const).map((dc) => (
                <ToggleGroupItem key={dc} value={dc}>
                  {dc}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
        <ul className="grid gap-2" aria-label="Counts">
          {rows.map((sku) => (
            <li
              key={sku.id}
              className="flex items-center justify-between gap-3 rounded-md border p-2"
            >
              <div>
                <div className="text-sm font-medium">{sku.name}</div>
                <span className="text-xs text-muted-foreground">
                  Expected {quantity(sku, location)}
                </span>
              </div>
              <NumberField
                value={value(sku)}
                min={0}
                max={1_000_000_000 - (sku.onHand - quantity(sku, location))}
                step={1}
                className="max-w-28"
                onValueChange={(next) => setCounts((prev) => ({ ...prev, [sku.id]: next }))}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement />
                  <NumberFieldInput aria-label={sku.name} />
                  <NumberFieldIncrement />
                </NumberFieldGroup>
              </NumberField>
            </li>
          ))}
        </ul>
        <p role="status" className="text-sm text-muted-foreground">
          {rows.length} SKUs, {differences.length}{" "}
          {differences.length === 1 ? "difference" : "differences"}
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!valid} onClick={save}>
            Save count
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
