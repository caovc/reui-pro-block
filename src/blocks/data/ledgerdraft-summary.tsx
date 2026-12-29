// ReUI c-card-1, c-item-1 and c-input-group-5. MIT (c) Keenthemes.
// The tax step and the final receipt read the same cent amounts.
import { format, parseISO } from "date-fns";
import { ReceiptText } from "lucide-react";
import { useId } from "react";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { amountText, hundredths, lineAmount } from "../application/wizard-invoice-model";
import { invoiceOwners } from "./grid-advanced-invoice-manager-model";
import { accounts, taxLabel, type DraftFields, type invoiceStatus } from "./ledgerdraft-model";

type Summary = Pick<DraftFields, "draft"> & Pick<ReturnType<typeof invoiceStatus>, "totals">;

function Totals({ draft, totals, review }: Summary & { review?: boolean }) {
  const pairs: [string, number | null][] = [
    ["Subtotal", totals.subtotal],
    [
      totals.discount === null ? "Discount" : "Discount (" + Number(draft.discount) + "%)",
      totals.discount === null ? null : -totals.discount || 0,
    ],
    ["Tax", totals.tax],
  ];
  const money = (value: number | null) =>
    value === null ? "—" : amountText(value, draft.currency);

  return (
    <dl
      className={cn(
        "grid w-full min-w-0 wrap-anywhere tabular-nums",
        review ? "ms-auto max-w-72 gap-1.5" : "gap-2.5 rounded-lg border bg-muted/30 p-3",
      )}
    >
      {pairs.map(([title, value], index) => (
        <div className="flex justify-between gap-2" key={title}>
          <dt className={cn(review && "text-muted-foreground")}>{title}</dt>
          <dd
            className={cn(
              "text-right",
              review && "font-medium",
              review && index === 1 && "text-success",
            )}
          >
            {money(value)}
          </dd>
        </div>
      ))}
      {review && <Separator className="my-1" />}
      <div
        className={cn(
          "flex items-center justify-between gap-2 font-medium",
          review && "text-base font-semibold",
        )}
      >
        <dt>Total Due</dt>
        <dd className={cn("text-right font-semibold", review ? "text-lg font-bold" : "text-base")}>
          {money(totals.total)}
        </dd>
      </div>
    </dl>
  );
}

export function InvoiceTax({
  draft,
  update,
  totals,
  error,
}: Summary & DraftFields & { error: string }) {
  const id = useId();
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 rounded-lg border p-4 shadow-xs">
      <Field className="sm:ms-auto sm:max-w-44" data-invalid={!!error}>
        <FieldLabel htmlFor={id}>Invoice Discount</FieldLabel>
        <InputGroup>
          <InputGroupInput
            id={id}
            type="number"
            aria-label="Invoice discount percentage"
            inputMode="decimal"
            min="0"
            max="100"
            step="0.01"
            className="[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            aria-invalid={!!error}
            aria-describedby={error ? id + "error" : undefined}
            value={draft.discount}
            onChange={(event) => update({ discount: event.currentTarget.value })}
          />
          <InputGroupAddon align="inline-end">%</InputGroupAddon>
        </InputGroup>
        {error && <FieldError id={id + "error"}>{error}</FieldError>}
      </Field>
      <Totals draft={draft} totals={totals} />
    </div>
  );
}

const date = (value: string) => format(parseISO(value), "MMM d, yyyy");
const caption =
  "mb-2 text-[10px] leading-3.5 font-semibold tracking-[0.2em] text-muted-foreground uppercase";
const owner = invoiceOwners[0].name;

export function InvoiceReview({ draft, totals, sent }: Summary & { sent: boolean }) {
  const account = accounts.find(({ name }) => name === draft.customer);
  const money = (cents: number) => amountText(cents, draft.currency);

  return (
    <div className="grid grid-cols-1 gap-4 wrap-anywhere">
      <Card>
        <CardContent className="grid grid-cols-1 gap-5">
          <header className="flex flex-col gap-5 sm:flex-row sm:justify-between">
            <div className="grid min-w-0 justify-items-start gap-2">
              <Badge variant={sent ? "success-light" : "focus-light"} radius="full">
                <ReceiptText />
                {sent ? "Sent locally" : "Draft"}
              </Badge>
              <h2 className="text-xl font-medium tracking-tight">Invoice {draft.number}</h2>
              <p className="leading-relaxed text-muted-foreground">
                Billed to <span className="font-medium text-foreground">{draft.customer}</span>
                {" · "}
                {account?.email}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[11px] leading-3.5 font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                Total Due
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                {totals.total !== null && money(totals.total)}
              </p>
              <p className="text-xs text-muted-foreground">Due {date(draft.due)}</p>
            </div>
          </header>
          <div className="divide-y">
            {draft.lines.map((line) => {
              const rate = hundredths(line.rate);
              const amount = lineAmount(line);
              return (
                <article key={line.id} className="py-4 first:pt-0 last:pb-0">
                  <Item className="items-start justify-between gap-2 border-0 p-0">
                    <ItemContent className="min-w-32 gap-px">
                      <ItemTitle className="line-clamp-none font-semibold">
                        <h3>{line.product}</h3>
                      </ItemTitle>
                      <ItemDescription className="line-clamp-none text-xs leading-4">
                        {line.quantity} × {rate !== null && money(rate)} · {taxLabel(line.tax)}
                        {line.tax ? " tax" : ""}
                      </ItemDescription>
                    </ItemContent>
                    <span className="ms-auto text-right font-semibold tabular-nums">
                      {amount && money(amount.subtotal)}
                    </span>
                  </Item>
                </article>
              );
            })}
          </div>
        </CardContent>
        <CardFooter className="py-4.5">
          <Totals draft={draft} totals={totals} review />
        </CardFooter>
      </Card>
      <Card className="grid grid-cols-1 gap-6 px-4 text-xs text-muted-foreground sm:grid-cols-3 sm:gap-8">
        <div className="min-w-0">
          <h3 className={caption}>Bill To</h3>
          <p className="text-sm font-medium text-foreground">{draft.customer}</p>
          <p>{account?.label}</p>
          <p>{draft.address}</p>
          <p>{draft.taxId}</p>
        </div>
        <div>
          <h3 className={caption}>Terms</h3>
          <p className="text-sm font-medium text-foreground">{draft.terms}</p>
          <p className="mt-0.5">Issued {date(draft.issued)}</p>
          <p className="mt-0.5">Due {date(draft.due)}</p>
        </div>
        <div>
          <h3 className={caption}>Collection</h3>
          <p className="text-sm font-medium text-foreground">{draft.collection}</p>
          <p className="mt-0.5">
            {draft.po && "PO " + draft.po + " · "}
            {draft.currency}
          </p>
          <p className="mt-1.5 flex items-center gap-1.5">
            <Avatar className="size-4">
              <AvatarFallback className="text-[9px]">
                {owner
                  .split(" ")
                  .map((part) => part.charAt(0))
                  .join("")}
              </AvatarFallback>
            </Avatar>
            Prepared by {owner}
          </p>
        </div>
      </Card>
    </div>
  );
}
