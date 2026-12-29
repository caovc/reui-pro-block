// ReUI c-combobox-6 with two-line account results, c-calendar-24 and c-select-1
// via the existing billing fields. MIT (c) Keenthemes.
import { Building2, Hash, X } from "lucide-react";
import { useId, useRef } from "react";
import { Badge } from "@/components/reui/badge";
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
import { Separator } from "@/components/ui/separator";
import { Choice, DateChoice } from "../application/wizard-billing-fields";
import { customerFields, updateTerms } from "../application/wizard-invoice-model";
import {
  accounts,
  currencies,
  methods,
  selectDueDate,
  terms,
  type accountErrors,
  type DraftFields,
} from "./ledgerdraft-model";

const names = accounts.map(({ name }) => name);

export function AccountFields({
  draft,
  update,
  errors,
}: DraftFields & {
  errors: ReturnType<typeof accountErrors>;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);

  function setCustomer(value: string) {
    if (value !== draft.customer) update(customerFields(value));
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-7">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field className="min-w-0" data-invalid={!!errors.customer}>
          <FieldLabel htmlFor={id + "account"}>Customer</FieldLabel>
          <Combobox
            items={names}
            value={names.includes(draft.customer) ? draft.customer : null}
            inputValue={draft.customer}
            onValueChange={(next) => {
              if (next) setCustomer(next);
            }}
            onInputValueChange={(value, { reason }) => {
              if (reason === "input-change" || reason === "clear-press") setCustomer(value);
            }}
          >
            <ComboboxInput
              ref={input}
              id={id + "account"}
              aria-label="Customer"
              aria-invalid={!!errors.customer}
              aria-describedby={errors.customer ? id + "account-error" : undefined}
              autoComplete="off"
              placeholder="Select a customer"
              showTrigger={false}
              className="w-full min-w-0"
            >
              {draft.customer && (
                <InputGroupAddon align="inline-end" className="pr-1 has-[>button]:mr-0">
                  <InputGroupButton
                    type="button"
                    size="icon-xs"
                    aria-label="Clear customer"
                    onClick={() => {
                      setCustomer("");
                      input.current?.focus();
                    }}
                  >
                    <X />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </ComboboxInput>
            <ComboboxContent className="reui-reference">
              <ComboboxEmpty>No matching accounts.</ComboboxEmpty>
              <ComboboxList>
                {(name) => (
                  <ComboboxItem key={name} value={name}>
                    <span className="grid">
                      {name}
                      <span className="text-xs text-muted-foreground">
                        {accounts.find((item) => item.name === name)?.label}
                      </span>
                    </span>
                  </ComboboxItem>
                )}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
          {errors.customer && <FieldError id={id + "account-error"}>{errors.customer}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor={id + "tax"}>Tax ID</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Building2 />
            </InputGroupAddon>
            <InputGroupInput
              id={id + "tax"}
              readOnly
              value={draft.taxId}
              placeholder="Select a customer first"
            />
          </InputGroup>
        </Field>
        <Field data-invalid={!!errors.number}>
          <FieldLabel htmlFor={id + "invoice"}>Invoice Number</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Hash />
            </InputGroupAddon>
            <InputGroupInput
              id={id + "invoice"}
              value={draft.number}
              aria-invalid={!!errors.number}
              aria-describedby={errors.number ? id + "number-error" : undefined}
              onChange={(event) => update({ number: event.currentTarget.value })}
            />
          </InputGroup>
          {errors.number && <FieldError id={id + "number-error"}>{errors.number}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor={id + "po"}>PO Reference</FieldLabel>
          <Input
            id={id + "po"}
            value={draft.po}
            onChange={(event) => update({ po: event.currentTarget.value })}
          />
        </Field>
      </div>
      <Separator />
      <section className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5">
        <div className="grid gap-0.5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Terms</h2>
            <Badge variant="focus-light">{draft.terms}</Badge>
          </div>
          <p className="text-muted-foreground">Dates, currency, and collection method.</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateChoice
            label="Issue Date"
            value={draft.issued}
            change={(issued) => update(updateTerms(draft, draft.terms, issued))}
          />
          <DateChoice
            label="Due Date"
            value={draft.due}
            change={(due) => update(selectDueDate(draft, due))}
            error={errors.due}
          />
          <Choice
            label="Currency"
            value={draft.currency}
            options={currencies}
            change={(currency) => update({ currency })}
          />
          <Choice
            label="Payment Terms"
            value={draft.terms}
            options={draft.terms === "Custom" ? [...terms, "Custom"] : terms}
            change={(value) => update(updateTerms(draft, value))}
          />
          <Choice
            label="Collection"
            value={draft.collection}
            options={methods}
            change={(collection) => update({ collection })}
          />
          <Field data-invalid={!!errors.address}>
            <FieldLabel htmlFor={id + "address"}>Billing Address</FieldLabel>
            <Input
              id={id + "address"}
              value={draft.address}
              aria-invalid={!!errors.address}
              aria-describedby={errors.address ? id + "address-error" : undefined}
              placeholder="Select a customer first"
              onChange={(event) => update({ address: event.currentTarget.value })}
            />
            {errors.address && <FieldError id={id + "address-error"}>{errors.address}</FieldError>}
          </Field>
        </div>
      </section>
    </div>
  );
}
