import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
  TableCell,
  TableFooter,
} from "@/components/ui/table";
import { Badge } from "@/components/reui/badge";
import { DashboardDialog } from "../application/dash-shared";
import { PlanningNumber } from "./grid-advanced-planning-controls";
import { invoiceDate } from "./grid-advanced-invoice-manager-model";
import { Initial, SalesFields } from "./pipeline-common";
import { dollars } from "./pipeline-record-model";
import { type DeskDeal, type DeskLine, priceLine, totals } from "./pipeline-desk-model";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Collapsible defaultOpen className="overflow-hidden rounded-2xl border">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-2 p-3 text-left text-sm font-medium hover:bg-muted/40 focus-visible:outline-offset-[-3px] aria-expanded:[&_svg]:rotate-180">
        {title}
        <ChevronDown className="size-4 text-muted-foreground transition-transform" />
      </CollapsibleTrigger>
      <CollapsibleContent className="min-w-0 border-t">{children}</CollapsibleContent>
    </Collapsible>
  );
}
export function DeskFacts({ deal, compose }: { deal: DeskDeal; compose: () => void }) {
  const account = deal.account;
  const domain = account.company.replaceAll(" ", "").toLowerCase() + ".example";
  const email = account.contact.split(" ")[0].toLowerCase() + "@" + domain;
  const category = {
    "Closed Won": "Won",
    "Closed Lost": "Lost",
    Negotiation: "Commit",
    Proposal: "Best case",
    Qualified: "Pipeline",
    Discovery: "Pipeline",
  }[deal.stage];
  return (
    <Section title="Details">
      <div className="grid gap-4 p-3 @xl:grid-cols-2">
        <div className="min-w-0">
          <h4 className="mb-3 text-xs font-medium text-muted-foreground">Deal</h4>
          <SalesFields
            className="grid-cols-[minmax(0,0.45fr)_minmax(0,1fr)]"
            pairs={[
              [
                "Forecast",
                <Badge key="forecast" variant="success-light">
                  {category}
                </Badge>,
              ],
              ["Close Date", invoiceDate(deal.close) + ", 2026"],
              ["Source", deal.source],
              ["Next Step", deal.next],
              [
                "Created",
                invoiceDate(deal.created) +
                  ", 2026 by " +
                  (deal.created === "2026-05-08" ? "Emma Wilson" : "Mira Stone"),
              ],
            ]}
          />
        </div>
        <div className="min-w-0">
          <h4 className="mb-3 text-xs font-medium text-muted-foreground">Account</h4>
          <SalesFields
            className="grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)]"
            pairs={[
              [
                "Contact",
                <span key="contact" className="flex items-center gap-2">
                  <Initial name={account.contact} />
                  {account.contact}
                </span>,
              ],
              ["Title", account.title],
              [
                "Email",
                <button key="email" className="text-left hover:underline" onClick={compose}>
                  {email}
                </button>,
              ],
              ["Phone", "+1 415 555 0142"],
              ["Website", domain],
              ["Segment", account.segment],
            ]}
          />
        </div>
      </div>
    </Section>
  );
}
function LineEditor({
  line,
  back,
  submit,
  cancel,
}: {
  line: DeskLine;
  back: HTMLElement;
  submit: (line: DeskLine) => void;
  cancel: () => void;
}) {
  const [draft, setDraft] = useState(line);
  const valid = draft.qty > 0 && draft.price > 0 && draft.discount >= 0 && draft.discount <= 10000;
  const update = (key: "qty" | "price" | "discount") => (value: number | null) =>
    setDraft((current) => ({ ...current, [key]: value ?? 0 }));
  return (
    <DashboardDialog
      title="Edit line item"
      description={line.name + " · " + line.term}
      returnTo={back}
      onClose={cancel}
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) submit(draft);
        }}
      >
        <PlanningNumber
          label="Quantity"
          kind="count"
          max={10000}
          value={draft.qty}
          onCommit={update("qty")}
        />
        <PlanningNumber
          label="Unit price"
          kind="money"
          max={99999999.99}
          value={draft.price}
          onCommit={update("price")}
        />
        <PlanningNumber
          label="Discount (%)"
          kind="percent"
          max={100}
          value={draft.discount}
          onCommit={update("discount")}
        />
        {valid ? (
          <p aria-live="polite" className="font-semibold">
            Line total {dollars(priceLine(draft).total)}
          </p>
        ) : (
          <p role="alert" className="text-sm text-destructive">
            Quantity and unit price must be positive.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={cancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid}>
            Save changes
          </Button>
        </div>
      </form>
    </DashboardDialog>
  );
}
export function DeskLines({ deal, change }: { deal: DeskDeal; change: (deal: DeskDeal) => void }) {
  const [edit, setEdit] = useState<{ index: number; trigger: HTMLButtonElement }>();
  const summary = totals(deal);
  return (
    <Section title="Line Items">
      <Table
        aria-label="Deal line items"
        className="min-w-[33rem] text-right text-sm tabular-nums [&_td]:px-3 [&_th]:px-3 [&_th]:text-right"
      >
        <TableHeader>
          <TableRow>
            {["Product", "Qty", "Unit Price", "Discount", "Total"].map((name, i) => (
              <TableHead key={name} className={i === 0 ? "text-left!" : ""}>
                {name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {deal.lines.map((line, i) => (
            <TableRow key={i}>
              <TableCell className="text-left">
                <button
                  className="max-w-48 truncate text-left font-medium underline-offset-2 hover:underline"
                  aria-label={"Edit " + line.name}
                  onClick={(event) => setEdit({ index: i, trigger: event.currentTarget })}
                >
                  {line.name}
                </button>
                <p className="text-xs text-muted-foreground">{line.term}</p>
              </TableCell>
              <TableCell>{line.qty}</TableCell>
              <TableCell>{dollars(line.price)}</TableCell>
              <TableCell className="text-muted-foreground">
                {line.discount ? line.discount / 100 + "%" : "None"}
              </TableCell>
              <TableCell>{dollars(priceLine(line).total)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="text-left">
              Deal Total
              <p className="text-xs font-normal text-muted-foreground">
                {dollars(summary.saving)} off list
              </p>
            </TableCell>
            <TableCell colSpan={4}>{dollars(summary.total)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      {edit && (
        <LineEditor
          line={deal.lines[edit.index]}
          back={edit.trigger}
          cancel={() => setEdit(undefined)}
          submit={(line) => {
            change({ ...deal, lines: deal.lines.map((l, i) => (edit.index === i ? line : l)) });
            setEdit(undefined);
          }}
        />
      )}
    </Section>
  );
}
