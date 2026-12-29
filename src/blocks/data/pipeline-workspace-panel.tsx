import { useState, type ReactNode } from "react";
import { Check, ChevronDown, CircleDollarSign, Copy, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Choice, DateChoice } from "../application/wizard-billing-fields";
import { ExampleConfirmation } from "../application/preferences-keys-confirm";
import { invoiceDate, invoiceDaySpan } from "./grid-advanced-invoice-manager-model";
import { Dot, SalesFields, StageBadge, Quantity } from "./pipeline-common";
import { dollars, salesStages, closed } from "./pipeline-record-model";
import {
  accountList,
  anchor,
  reps,
  calls,
  temps,
  actions,
  motions,
  sources,
  defaultChance,
  type Opportunity,
} from "./pipeline-workspace-data";
import {
  accountFor,
  checkOpportunity,
  restage,
  staleDays,
  signalsFor,
} from "./pipeline-workspace-model";
import type { PipelineState, PageRequest } from "./pipeline-manager";

function Fold({
  title,
  summary,
  children,
}: {
  title: string;
  summary?: string;
  children: ReactNode;
}) {
  return (
    <Collapsible className="border-b" defaultOpen={!summary}>
      <CollapsibleTrigger className="flex w-full items-center gap-3 py-3 text-xs font-medium aria-expanded:[&_svg]:rotate-180">
        <span className="shrink-0 uppercase text-muted-foreground">{title}</span>
        <span className="ms-auto truncate font-normal">{summary}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </CollapsibleTrigger>
      <CollapsibleContent className="grid gap-4 pb-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}
function Edit({ state, request }: { state: PipelineState; request: PageRequest }) {
  const [row, set] = useState(request.row);
  const [attempted, check] = useState(false);
  const issue = checkOpportunity(row);
  const creating = request.mode === "new";
  function patch(values: Partial<Opportunity>) {
    set((current) => ({ ...current, ...values }));
  }
  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        check(true);
        if (!issue) state.apply([row], creating ? "Created " + row.title + "." : "Changes saved.");
      }}
    >
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-4 sm:px-5">
        <Fold title="Deal">
          <Field>
            <FieldLabel htmlFor="deal-title">Title</FieldLabel>
            <Input
              id="deal-title"
              aria-invalid={attempted && !row.title.trim()}
              value={row.title}
              maxLength={100}
              placeholder="Growth Plan, 60 seats"
              onChange={(e) => patch({ title: e.target.value })}
            />
          </Field>
          <div className="grid min-w-0 grid-cols-1 gap-x-3 gap-y-4 min-[500px]:grid-cols-2">
            <Choice
              label="Stage"
              value={row.stage}
              options={salesStages}
              change={(stage) => set(restage(row, stage))}
            />
            <Choice
              label="Owner"
              value={row.owner}
              options={reps}
              change={(owner) => patch({ owner })}
            />
            <Quantity
              label="Amount"
              max={99999999}
              value={row.amount}
              change={(amount) => patch({ amount })}
            />
            <div className="min-w-0">
              <DateChoice
                label="Close date"
                value={row.close}
                change={(close) => patch({ close })}
              />
              {creating && (
                <p className="mt-2 text-xs text-muted-foreground">A 45-day default cycle.</p>
              )}
            </div>
          </div>
        </Fold>
        <Fold
          title="Outlook"
          summary={row.forecast + " · " + row.confidence + "% · " + row.priority}
        >
          <Choice
            label="Forecast"
            value={row.forecast}
            options={calls}
            change={(forecast) => patch({ forecast })}
          />
          {!closed(row.stage) && (
            <Quantity
              value={row.confidence}
              label="Confidence"
              max={100}
              change={(confidence) => patch({ confidence })}
            />
          )}
          <Choice
            label="Priority"
            value={row.priority}
            options={temps}
            change={(priority) => patch({ priority })}
          />
        </Fold>
        <Fold title="Next step" summary={row.next || "No next step"}>
          <Field>
            <FieldLabel htmlFor="next-step">Activity</FieldLabel>
            <Input
              id="next-step"
              maxLength={90}
              value={row.next}
              onChange={(e) => patch({ next: e.target.value, due: row.due || anchor })}
            />
          </Field>
          <Choice
            label="Activity type"
            value={row.kind}
            options={actions}
            change={(kind) => patch({ kind })}
          />
          <DateChoice
            label="Activity date"
            value={row.due || anchor}
            change={(due) => patch({ due })}
          />
          <Field>
            <FieldLabel htmlFor="activity-clock">Time (blank for all day)</FieldLabel>
            <Input
              type="time"
              id="activity-clock"
              value={row.time}
              onChange={(e) => patch({ time: e.target.value })}
            />
          </Field>
        </Fold>
        <Fold title="Details" summary={row.motion + " via " + row.source}>
          <Choice
            label="Account"
            value={row.account}
            options={accountList.map(([name]) => name)}
            change={(account) => patch({ account })}
          />
          <Choice
            label="Type"
            value={row.motion}
            options={motions}
            change={(motion) => patch({ motion })}
          />
          <Choice
            label="Source"
            value={row.source}
            options={sources}
            change={(source) => patch({ source })}
          />
          <DateChoice label="Opened" value={row.opened} change={(opened) => patch({ opened })} />
        </Fold>
        <Fold title="Note" summary={row.note || "No note"}>
          <Textarea
            aria-label="Note"
            maxLength={2000}
            value={row.note}
            onChange={(event) => patch({ note: event.target.value })}
          />
        </Fold>
      </div>
      <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t bg-muted/30 p-3">
        {attempted && issue && (
          <p role="alert" className="w-full text-xs text-destructive">
            {issue}
          </p>
        )}
        <Button type="button" variant="outline" onClick={state.close}>
          Cancel
        </Button>
        <Button type="submit">{creating ? "Create deal" : "Save changes"}</Button>
      </footer>
    </form>
  );
}
function Detail({ state, request }: { state: PipelineState; request: PageRequest }) {
  const { row, trigger } = request;
  const days = invoiceDaySpan(anchor, row.close);
  const [company, , contact] = accountFor(row);
  const flags = signalsFor(row);
  const time = new Date(row.due + "T" + (row.time || "00:00") + ":00Z");
  const clock = (date: Date) =>
    date.toLocaleString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "UTC" });
  const due = row.due
    ? invoiceDate(row.due) +
      (row.time
        ? ", " + clock(time) + " to " + clock(new Date(time.getTime() + row.minutes * 60000))
        : " · All day")
    : "—";
  return (
    <>
      <div className="min-h-0 flex-1 divide-y overflow-y-auto px-4 sm:px-5 [&_h3]:text-xs [&_h3]:font-medium [&_h3]:uppercase [&_h3]:text-muted-foreground [&_section]:space-y-2.5 [&_section]:py-4">
        <section>
          <h3>Close</h3>
          <SalesFields
            pairs={[
              [
                "Close date",
                (closed(row.stage) ? "Closed " : "Closes ") +
                  invoiceDate(row.close) +
                  (closed(row.stage)
                    ? ""
                    : days < 0
                      ? " · " + -days + " days overdue"
                      : " · in " + days + " days"),
              ],
              [
                "Opened",
                invoiceDate(row.opened) +
                  ", " +
                  row.opened.slice(0, 4) +
                  " · " +
                  invoiceDaySpan(row.opened, row.close) +
                  "-day cycle",
              ],
            ]}
          />
        </section>
        <section>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3>Next step</h3>
            {!row.locked && row.next && (
              <Button variant="ghost" size="xs" onClick={() => state.complete(row)}>
                <Check />
                Mark done
              </Button>
            )}
          </div>
          <SalesFields
            pairs={[
              ["Activity", row.next || "No next step"],
              ["When", due],
              ["Last activity", invoiceDate(row.last) + " · " + staleDays(row) + " days ago"],
            ]}
          />
        </section>
        <section>
          <h3>Deal</h3>
          <SalesFields
            pairs={[
              ["Owner", row.owner],
              ["Account", company],
              ["Contact", contact],
              ["Plan", row.title],
              ["Type", row.motion],
              ["Forecast", row.forecast],
              ["Priority", row.priority],
              ["Source", row.source],
              [
                "Flags",
                row.locked
                  ? "Locked by finance"
                  : flags.join(", ") || (row.stage === "Qualified" ? "Budget unconfirmed" : "None"),
              ],
            ]}
          />
        </section>
        <section>
          <h3>Financials</h3>
          <SalesFields
            pairs={[
              ["Amount", dollars(row.amount * 100) + " ARR"],
              ["Existing ARR", "None"],
              ["Net new", "+" + dollars(row.amount * 100)],
              [
                "Confidence",
                row.confidence +
                  "% · " +
                  (row.confidence === defaultChance[row.stage] ? "stage default" : "custom"),
              ],
              ["Weighted", dollars(row.amount * row.confidence)],
            ]}
          />
        </section>
        <section>
          <h3>Note</h3>
          <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{row.note || "No note"}</p>
        </section>
        <p className="py-3 text-xs text-muted-foreground">
          Last activity {invoiceDate(row.last)}
          <Dot />
          Updated {invoiceDate(row.updated)}
        </p>
      </div>
      <footer className="flex shrink-0 flex-wrap gap-2 border-t bg-muted/30 p-3">
        <Button
          variant="outline"
          size="sm"
          className="me-auto"
          disabled={row.locked}
          onClick={() => state.open("delete", row, trigger)}
        >
          <Trash2 />
          Delete
        </Button>
        <Button variant="outline" size="sm" onClick={() => state.clone(row)}>
          <Copy />
          Duplicate
        </Button>
        <Button variant="outline" size="sm" onClick={state.close}>
          Close
        </Button>
        <Button disabled={row.locked} size="sm" onClick={() => state.open("edit", row, trigger)}>
          <Pencil />
          Edit
        </Button>
      </footer>
    </>
  );
}

export function PipelinePanel({ state }: { state: PipelineState }) {
  const request = state.panel;
  if (!request) return null;
  const { row, mode, trigger } = request;
  if (mode === "delete")
    return (
      <ExampleConfirmation
        title="Delete deal"
        description={"Remove " + row.title + " from the local pipeline?"}
        destructive
        anchor={trigger}
        fallback={state.fallback}
        close={state.close}
        label="Delete deal"
        apply={() => state.remove(row)}
      />
    );
  const view = mode === "view";
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) state.close();
      }}
    >
      <SheetContent
        className="reui-reference min-w-0 gap-0 overflow-hidden rounded-xl bg-background data-[side=right]:w-[min(24rem,100vw)] data-[side=right]:sm:max-w-sm"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (!document.querySelector('[role="alertdialog"]'))
            (trigger?.isConnected ? trigger : state.fallback.current)?.focus();
        }}
      >
        <header className="shrink-0 space-y-2 border-b px-4 py-3 sm:px-5">
          {view && (
            <p className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <CircleDollarSign className="size-3.5" />
              {row.id}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pe-7">
            <SheetTitle className="max-w-full truncate">
              {view ? row.title : mode === "new" ? "New Deal" : "Edit Deal"}
            </SheetTitle>
            {view && <StageBadge stage={row.stage} />}
          </div>
          <SheetDescription>
            {row.account}
            <Dot />
            {view ? accountFor(row)[2] : <Badge variant="outline">Pro Annual</Badge>}
          </SheetDescription>
          {view && !row.locked && (
            <div className="flex gap-2">
              <Button size="sm" onClick={() => state.outcome(row, true)}>
                <Check />
                Mark won
              </Button>
              <Button variant="outline" size="sm" onClick={() => state.outcome(row, false)}>
                Mark lost
              </Button>
            </div>
          )}
        </header>
        {view ? (
          <Detail state={state} request={request} />
        ) : (
          <Edit state={state} request={request} />
        )}
      </SheetContent>
    </Sheet>
  );
}
