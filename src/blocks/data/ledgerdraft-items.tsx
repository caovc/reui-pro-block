// ReUI NumberField, c-input-group and c-select-1 with the existing invoice
// wizard's editable-row and return-focus patterns. MIT (c) Keenthemes.
import { Plus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Choice } from "../application/wizard-billing-fields";
import {
  amountText,
  lineAmount,
  newLine,
  type BillingLine,
} from "../application/wizard-invoice-model";
import {
  catalog,
  lineChoice,
  rates,
  taxLabel,
  taxOptions,
  type DraftFields,
} from "./ledgerdraft-model";

const choices = catalog.map(({ name }) => name);
const symbols = { USD: "$", EUR: "€", GBP: "£", CAD: "CA$" };

export function InvoiceItems({
  draft,
  update,
  subtotal,
  error,
}: DraftFields & {
  subtotal: number;
  error: string;
}) {
  const { lines, currency } = draft;
  const table = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const nextId = useRef(Math.max(0, ...lines.map(({ id }) => id)) + 1);

  function replaceLine(line: BillingLine) {
    update({ lines: lines.map((previous) => (previous.id === line.id ? line : previous)) });
  }

  function setRows(next: BillingLine[], target?: BillingLine) {
    update({ lines: next });
    requestAnimationFrame(() => {
      const trigger =
        target &&
        table.current?.querySelector<HTMLElement>(
          '[data-line="' + target.id + '"] [role="combobox"]',
        );
      (trigger ?? addButton.current)?.focus();
    });
  }

  function add() {
    const line = newLine(nextId.current++, catalog[0]);
    setRows([...lines, line], line);
  }

  function remove(index: number) {
    const remaining = lines.filter((_, i) => i !== index);
    setRows(remaining, remaining[index] ?? remaining.at(-1));
  }

  return (
    <div ref={table} className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5">
      <Table
        aria-label="Invoice line items"
        className="min-w-[710px] table-fixed [&_[data-slot=field-label]]:sr-only"
      >
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead>Item</TableHead>
            <TableHead className="w-[84px]">Qty</TableHead>
            <TableHead className="w-[126px]">Rate</TableHead>
            <TableHead className="w-[132px]">Tax</TableHead>
            <TableHead className="w-[126px] text-right">Amount</TableHead>
            <TableHead className="w-[58px]">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((line, index) => {
            const amount = lineAmount(line);
            const quantityBad =
              !line.quantity || line.quantity < 1 || !Number.isSafeInteger(line.quantity);
            return (
              <TableRow key={line.id} className="hover:bg-transparent [&>td]:py-2.5">
                <TableCell data-line={line.id}>
                  <Choice
                    label={"Item for line-" + line.id}
                    value={line.product}
                    options={choices}
                    change={(value) => replaceLine(lineChoice(line, value))}
                  />
                </TableCell>
                <TableCell>
                  <NumberField
                    min={0}
                    step={1}
                    value={line.quantity}
                    format={{ useGrouping: false }}
                    onValueChange={(quantity) => replaceLine({ ...line, quantity })}
                  >
                    <NumberFieldGroup>
                      <NumberFieldInput
                        role="spinbutton"
                        inputMode="numeric"
                        aria-label={"Quantity for " + line.product}
                        aria-invalid={quantityBad}
                        aria-valuemin={1}
                        aria-valuenow={line.quantity ?? undefined}
                        className="text-left"
                      />
                    </NumberFieldGroup>
                  </NumberField>
                </TableCell>
                <TableCell>
                  <InputGroup>
                    <InputGroupAddon>{symbols[currency]}</InputGroupAddon>
                    <InputGroupInput
                      aria-label={"Rate for " + line.product}
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={line.rate}
                      className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                      aria-invalid={!quantityBad && !amount}
                      onChange={(event) =>
                        replaceLine({ ...line, rate: event.currentTarget.value })
                      }
                    />
                  </InputGroup>
                </TableCell>
                <TableCell>
                  <Choice
                    label={"Tax rate for " + line.product}
                    value={taxLabel(line.tax)}
                    options={taxOptions}
                    change={(value) =>
                      replaceLine({ ...line, tax: rates[taxOptions.indexOf(value)] })
                    }
                  />
                </TableCell>
                <TableCell className="text-right font-medium whitespace-normal wrap-anywhere tabular-nums">
                  {amount ? amountText(amount.subtotal, currency) : "—"}
                </TableCell>
                <TableCell className="pl-1">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Remove " + line.product}
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {error && <FieldError>{error}</FieldError>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button ref={addButton} type="button" variant="outline" onClick={add}>
          <Plus data-icon="inline-start" />
          Add item
        </Button>
        <span className="max-sm:sr-only text-muted-foreground tabular-nums">
          Subtotal {error ? "—" : amountText(subtotal, currency)}
        </span>
      </div>
    </div>
  );
}
