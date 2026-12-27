import {
  amountText,
  customerErrors,
  invoiceTotals,
  lineAmount,
  type InvoiceDraft,
} from "./wizard-invoice-model.ts";

// Use the same per-line rounding, pre-discount tax and invoice-level discount
// as the step-by-step editor. Only a validated draft can produce a receipt.
export function previewInvoice(draft: InvoiceDraft) {
  const details = customerErrors(draft);
  const totals = invoiceTotals(draft.lines, draft.discount);
  const error =
    Object.values(details)[0] ??
    (!draft.lines.length
      ? "Add at least one invoice item."
      : !totals.linesValid
        ? "Check the quantities and rates before sending."
        : totals.discount === null
          ? "Enter a discount from 0 to 100."
          : !totals.total
            ? "Adjust the discount so the total is positive."
            : undefined);
  return { totals, error };
}

export function receiptText(draft: InvoiceDraft) {
  const { totals, error } = previewInvoice(draft);
  if (error || totals.total === null || totals.discount === null) return null;
  const money = (cents: number) => amountText(cents, draft.currency);
  return [
    "Bricklane · Invoice preview",
    "Local simulation. No invoice was sent or payment requested.",
    "",
    draft.number + " · " + draft.currency,
    draft.customer,
    draft.address,
    draft.taxId && "Tax ID " + draft.taxId,
    draft.po && "Purchase order " + draft.po,
    "Issued " + draft.issued + " · Due " + draft.due,
    draft.terms + " · " + draft.collection,
    "",
    ...draft.lines.map((line) => {
      const values = lineAmount(line)!;
      return [
        line.product,
        line.quantity + " × " + money(values.subtotal / line.quantity!),
        money(values.subtotal),
        "Tax " + money(values.tax),
      ].join(" · ");
    }),
    "",
    "Subtotal " + money(totals.subtotal),
    "Discount " + draft.discount + "% · " + money(totals.discount),
    "Tax " + money(totals.tax),
    "Total due " + money(totals.total),
    "",
    draft.memo,
    draft.footer,
  ].join("\n");
}
