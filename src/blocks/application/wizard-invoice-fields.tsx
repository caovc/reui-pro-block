// Adaptations of the free ReUI c-combobox-6
// examples, plus the installed ReUI NumberField. MIT (c) Keenthemes.
import { Building2, Hash, Plus, Trash2, X } from "lucide-react";
import { useId, useRef } from "react";
import { Badge } from "@/components/reui/badge";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  amountText,
  collectionOptions,
  customerErrors,
  customerFields,
  customers,
  invoiceCurrencies,
  lineAmount,
  newLine,
  paymentTerms,
  products,
  taxes,
  updateDueDate,
  updateTerms,
  type BillingLine,
  type InvoiceDraft,
} from "./wizard-invoice-model";

import { Choice, DateChoice, Hint } from "./wizard-billing-fields";

type InvoiceFields = { draft: InvoiceDraft; update: (changes: Partial<InvoiceDraft>) => void };

const customerNames = customers.map((item) => item.name);

export function CustomerFields({ draft, update, validate }: InvoiceFields & { validate: boolean }) {
  const id = useId();
  const customerInput = useRef<HTMLInputElement>(null);
  const errors = customerErrors(draft);
  const show = validate ? errors : { due: errors.due };
  function changeCustomer(name: string) {
    if (name !== draft.customer) update(customerFields(name));
  }
  return (
    <div className="grid grid-cols-1 gap-7">
      <section
        className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2"
        aria-label="Customer information"
      >
        <div className="col-span-full grid gap-1">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            Customer <Badge variant="success-light">Required</Badge>
          </h3>
          <p className="text-muted-foreground">Billing account and invoice reference.</p>
        </div>
        <Field className="min-w-0" data-invalid={Boolean(show.customer)}>
          <div className="flex items-center gap-2">
            <FieldLabel htmlFor={id + "customer"}>Customer</FieldLabel>
            <Hint
              name="Customer info"
              detail="Select a demo customer to fill in their tax ID and billing address, or type a new name."
            />
          </div>
          <Combobox
            items={customerNames}
            inputValue={draft.customer}
            value={customerNames.includes(draft.customer) ? draft.customer : null}
            onInputValueChange={(value, { reason }) => {
              if (reason === "input-change" || reason === "clear-press") changeCustomer(value);
            }}
            onValueChange={(next) => {
              if (next !== null) changeCustomer(next);
            }}
          >
            <ComboboxInput
              ref={customerInput}
              id={id + "customer"}
              aria-label="Customer"
              aria-invalid={Boolean(show.customer)}
              placeholder="Find or add customer..."
              showTrigger={false}
              className="w-full min-w-0"
              autoComplete="off"
            >
              {draft.customer && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    type="button"
                    size="icon-xs"
                    aria-label="Clear customer"
                    onClick={() => {
                      changeCustomer("");
                      customerInput.current?.focus();
                    }}
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </ComboboxInput>
            <ComboboxContent className="reui-reference">
              <ComboboxEmpty>This name will be used for the local invoice.</ComboboxEmpty>
              <ComboboxList>
                {(name) => (
                  <ComboboxItem key={name} value={name}>
                    {name}
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          {show.customer && <FieldError>{show.customer}</FieldError>}
        </Field>
        <Field>
          <div className="flex items-center gap-2">
            <FieldLabel htmlFor={id + "tax"}>Tax ID</FieldLabel>
            <Hint name="Tax ID info" detail="Use a sample business identifier for the preview." />
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Building2 />
            </InputGroupAddon>
            <InputGroupInput
              id={id + "tax"}
              autoComplete="off"
              value={draft.taxId}
              onChange={(event) => update({ taxId: event.currentTarget.value })}
            />
          </InputGroup>
        </Field>
        <Field data-invalid={Boolean(show.number)}>
          <div className="flex items-center gap-2">
            <FieldLabel htmlFor={id + "invoice"}>Invoice Number</FieldLabel>
            <Hint
              name="Invoice Number info"
              detail="This reference will appear on the local invoice receipt."
            />
          </div>
          <InputGroup>
            <InputGroupAddon>
              <Hash />
            </InputGroupAddon>
            <InputGroupInput
              id={id + "invoice"}
              aria-invalid={Boolean(show.number)}
              value={draft.number}
              onChange={(event) => update({ number: event.currentTarget.value })}
            />
          </InputGroup>
          {show.number && <FieldError>{show.number}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor={id + "po"}>PO Reference</FieldLabel>
          <Input
            id={id + "po"}
            value={draft.po}
            onChange={(event) => update({ po: event.currentTarget.value })}
          />
        </Field>
      </section>
      <Separator />
      <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Invoice terms">
        <div className="col-span-full grid gap-1">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            Terms <Badge variant="focus-light">{draft.terms}</Badge>
          </h3>
          <p className="text-muted-foreground">Dates, currency and payment collection.</p>
        </div>
        <DateChoice
          label="Issue Date"
          value={draft.issued}
          change={(next) => update(updateTerms(draft, draft.terms, next))}
        />
        <DateChoice
          label="Due Date"
          value={draft.due}
          change={(next) => update(updateDueDate(draft, next))}
          error={show.due}
        />
        <Choice
          label="Currency"
          value={draft.currency}
          options={invoiceCurrencies}
          change={(currency) => update({ currency })}
        />
        <Choice
          label="Payment Terms"
          value={draft.terms}
          options={paymentTerms}
          change={(term) => update(updateTerms(draft, term))}
        />
        <Choice
          label="Collection"
          value={draft.collection}
          options={collectionOptions}
          change={(collection) => update({ collection })}
        />
        <Field data-invalid={Boolean(show.address)}>
          <FieldLabel htmlFor={id + "address"}>Billing Address</FieldLabel>
          <Input
            id={id + "address"}
            value={draft.address}
            autoComplete="off"
            aria-invalid={Boolean(show.address)}
            onChange={(event) => update({ address: event.currentTarget.value })}
          />
          {show.address && <FieldError>{show.address}</FieldError>}
        </Field>
      </section>
    </div>
  );
}

export function NotesFields({ draft, update }: InvoiceFields) {
  const id = useId();
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor={id + "memo"}>Memo</FieldLabel>
        <Textarea
          id={id + "memo"}
          value={draft.memo}
          onChange={(event) => update({ memo: event.currentTarget.value })}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={id + "footer"}>Footer Note</FieldLabel>
        <Textarea
          id={id + "footer"}
          value={draft.footer}
          onChange={(event) => update({ footer: event.currentTarget.value })}
        />
      </Field>
    </div>
  );
}

export function LineFields({ draft, update }: InvoiceFields) {
  const { lines, currency } = draft;
  const nextId = useRef(Math.max(0, ...lines.map((item) => item.id)) + 1);
  const addButton = useRef<HTMLButtonElement>(null);
  const container = useRef<HTMLDivElement>(null);

  function focusLine(next?: BillingLine) {
    requestAnimationFrame(() => {
      const target = next
        ? container.current?.querySelector<HTMLButtonElement>('[data-line="' + next.id + '"]')
        : addButton.current;
      target?.focus();
    });
  }

  function add() {
    const line = newLine(nextId.current++);
    update({ lines: [...lines, line] });
    focusLine(line);
  }

  function remove(index: number) {
    const remaining = lines.filter((_, i) => i !== index);
    update({ lines: remaining });
    focusLine(remaining[index] ?? remaining.at(-1));
  }

  function change(id: number, patch: Partial<BillingLine>) {
    update({ lines: lines.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  }

  return (
    <div ref={container} className="grid min-w-0 grid-cols-1 gap-4">
      <Table aria-label="Invoice line items" className="table-fixed max-md:block">
        <TableHeader className="max-md:sr-only">
          <TableRow>
            <TableHead>Item</TableHead>
            <TableHead className="w-[10%]">Qty</TableHead>
            <TableHead className="w-[16%]">Rate</TableHead>
            <TableHead className="w-[16%]">Tax</TableHead>
            <TableHead className="w-[17%] text-right">Amount</TableHead>
            <TableHead className="w-11">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="max-md:block">
          {lines.map((line, index) => {
            const product = products.find((item) => item.name === line.product)!;
            const amount = lineAmount(line);
            const quantityBad =
              !line.quantity || !Number.isSafeInteger(line.quantity) || line.quantity < 1;
            const hint = "Line " + (index + 1);
            return (
              <TableRow
                key={line.id}
                aria-label={hint}
                className="hover:bg-transparent max-md:grid max-md:grid-cols-2 max-md:items-end max-md:gap-3 max-md:py-4 max-md:first:pt-0 max-md:last:pb-0 max-md:*:min-w-0 max-md:*:p-0"
              >
                <TableCell className="max-md:col-span-full max-md:row-start-1 max-md:pr-10!">
                  <div className="flex min-w-0 items-center gap-2">
                    <Select
                      value={product.name}
                      onValueChange={(name) => {
                        const next = products.find((item) => item.name === name);
                        if (next)
                          change(line.id, { product: name, rate: next.rate, tax: next.tax });
                      }}
                    >
                      <SelectTrigger
                        data-line={line.id}
                        aria-label={"Item for line-" + line.id}
                        className="w-full min-w-0 flex-1"
                      >
                        <SelectValue className="truncate" />
                      </SelectTrigger>
                      <SelectContent position="popper" className="reui-reference">
                        {products.map((item) => (
                          <SelectItem key={item.name} value={item.name}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Hint name={product.name + " details"} detail={product.detail} />
                  </div>
                </TableCell>
                <TableCell>
                  <span className="mb-1 block text-xs text-muted-foreground md:hidden">Qty</span>
                  <NumberField
                    value={line.quantity}
                    onValueChange={(quantity) => change(line.id, { quantity })}
                    step={1}
                    min={0}
                    format={{ useGrouping: false }}
                  >
                    <NumberFieldGroup>
                      <NumberFieldInput
                        aria-label={"Quantity for " + product.name}
                        inputMode="numeric"
                        aria-invalid={quantityBad}
                        className="text-left"
                      />
                    </NumberFieldGroup>
                  </NumberField>
                </TableCell>
                <TableCell>
                  <span className="mb-1 block text-xs text-muted-foreground md:hidden">Rate</span>
                  <InputGroup>
                    <InputGroupAddon>
                      {{ USD: "$", EUR: "€", GBP: "£", CAD: "CA$" }[currency]}
                    </InputGroupAddon>
                    <InputGroupInput
                      aria-label={"Rate for " + product.name}
                      value={line.rate}
                      inputMode="decimal"
                      autoComplete="off"
                      aria-invalid={!quantityBad && !amount}
                      onChange={(event) => change(line.id, { rate: event.currentTarget.value })}
                    />
                  </InputGroup>
                </TableCell>
                <TableCell>
                  <span className="mb-1 block text-xs text-muted-foreground md:hidden">Tax</span>
                  <Select
                    value={String(line.tax)}
                    onValueChange={(value) => {
                      if (value) change(line.id, { tax: Number(value) });
                    }}
                  >
                    <SelectTrigger
                      aria-label={"Tax rate for " + product.name}
                      className="w-full min-w-0 gap-1"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent position="popper" className="reui-reference">
                      {taxes.map((tax) => (
                        <SelectItem key={tax} value={String(tax)}>
                          {tax ? tax / 100 + "%" : "No tax"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="text-right font-medium whitespace-normal tabular-nums [overflow-wrap:anywhere]">
                  <span className="mb-1 block text-xs font-normal text-muted-foreground md:hidden">
                    Amount
                  </span>
                  {amount ? amountText(amount.subtotal, currency) : "—"}
                </TableCell>
                <TableCell className="text-right max-md:col-start-2 max-md:row-start-1 max-md:justify-self-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={"Remove " + product.name}
                    onClick={() => remove(index)}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {!lines.length ? (
        <FieldError>Add at least one invoice item.</FieldError>
      ) : (
        lines.some((line) => !lineAmount(line)) && (
          <FieldError>
            Use a positive whole quantity and a positive rate with up to two decimal places.
          </FieldError>
        )
      )}
      <Button
        type="button"
        ref={addButton}
        variant="outline"
        className="justify-self-end"
        onClick={add}
      >
        <Plus />
        Add item
      </Button>
    </div>
  );
}
