// Free ReUI Stepper, Badge and c-card-1 adapted for a full-page editor.
// All drafts, line changes and receipts belong to this preview only.
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CircleCheck,
  FileText,
  ListChecks,
  ReceiptText,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Stepper, StepperItem, StepperNav, StepperTrigger } from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { CustomerFields, LineFields, NotesFields } from "./wizard-invoice-fields";
import {
  amountText,
  customerErrors,
  invoiceTotals,
  newInvoice,
  type InvoiceDraft,
} from "./wizard-invoice-model";

const steps = [
  {
    label: "Customer",
    title: "Customer Details",
    description: "Customer, invoice references and billing terms.",
  },
  { label: "Items", title: "Line Items", description: "Products, quantities, rates and taxes." },
  { label: "Notes", title: "Notes", description: "Add a message and payment instructions." },
  {
    label: "Review",
    title: "Review And Send",
    description: "Check the totals and review the invoice before sending.",
  },
];
type Totals = ReturnType<typeof invoiceTotals>;

export function Summary({
  draft,
  totals,
  change,
}: {
  draft: InvoiceDraft;
  totals: Totals;
  change?: (discount: string) => void;
}) {
  const id = useId();
  const rows: [string, number | null][] = [
    ["Subtotal", totals.subtotal],
    ["Discount", totals.discount],
    ["Tax", totals.tax],
    ["Total Due", totals.total],
  ];
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 rounded-lg border p-4 shadow-xs">
      {change && (
        <Field data-invalid={totals.discount === null}>
          <div className="grid gap-2 min-[420px]:grid-cols-[minmax(0,1fr)_7rem] min-[420px]:items-center">
            <div className="grid gap-1">
              <FieldLabel htmlFor={id}>Invoice Discount</FieldLabel>
              <p className="text-xs text-muted-foreground">
                Based on the subtotal. Tax uses each line’s original rate.
              </p>
            </div>
            <InputGroup>
              <InputGroupInput
                id={id}
                autoComplete="off"
                inputMode="decimal"
                aria-label="Invoice discount percentage"
                aria-invalid={totals.discount === null}
                value={draft.discount}
                onChange={(event) => change(event.currentTarget.value)}
              />
              <InputGroupAddon align="inline-end">%</InputGroupAddon>
            </InputGroup>
          </div>
          {totals.discount === null && (
            <FieldError>Enter 0 to 100 with up to two decimal places.</FieldError>
          )}
          {totals.total === 0 && (
            <FieldError>Adjust the discount so the total is positive.</FieldError>
          )}
        </Field>
      )}
      <dl
        className="grid min-w-0 grid-cols-1 gap-2 rounded-lg border bg-muted/30 p-3 text-sm tabular-nums"
        aria-live="polite"
      >
        {rows.map(([name, cents]) => (
          <div
            key={name}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 last:font-semibold"
          >
            <dt>{name}</dt>
            <dd
              className={
                name === "Total Due"
                  ? "text-base [overflow-wrap:anywhere]"
                  : "[overflow-wrap:anywhere]"
              }
            >
              {cents === null
                ? "—"
                : (name === "Discount" && cents > 0 ? "-" : "") + amountText(cents, draft.currency)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Review({
  draft,
  totals,
  change,
}: {
  draft: InvoiceDraft;
  totals: Totals;
  change: (discount: string) => void;
}) {
  const ready = totals.total !== null && totals.total > 0;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-5">
      <div className="space-y-1">
        <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold">
          Send Readiness
          <Badge variant={ready ? "success-light" : "warning-light"}>
            {ready ? "Ready" : "Check discount"}
          </Badge>
        </h3>
        <p className="text-muted-foreground">
          Review the recipient, collection method, taxes and discount.
        </p>
      </div>
      <div className="grid min-w-0 grid-cols-1 items-start gap-6 md:grid-cols-2">
        <div className="grid min-w-0 grid-cols-1 gap-3 [overflow-wrap:anywhere]">
          <div className="flex flex-wrap gap-2">
            <Badge variant="focus-light">
              <CircleCheck />
              Local preview
            </Badge>
            <Badge variant="outline">{draft.collection}</Badge>
          </div>
          <p className="font-medium">
            {draft.number.trim()} · {draft.customer.trim()}
          </p>
          <p className="text-muted-foreground">{draft.address.trim()}</p>
          <p className="text-muted-foreground">
            {draft.lines.length} {draft.lines.length === 1 ? "item" : "items"} · Due {draft.due}
          </p>
          {draft.memo.trim() && <p className="whitespace-pre-wrap">{draft.memo.trim()}</p>}
          {draft.footer.trim() && (
            <p className="whitespace-pre-wrap text-muted-foreground">{draft.footer.trim()}</p>
          )}
          <p className="text-xs text-muted-foreground">
            This demo creates a local receipt. No email or payment request leaves this page.
          </p>
        </div>
        <Summary {...{ draft, totals, change }} />
      </div>
    </div>
  );
}

type Snapshot = { draft: InvoiceDraft; step: number; visited: number };

export default function InvoiceWizard({ block }: { block: BlockMeta }) {
  const [draft, setDraft] = useState(newInvoice);
  const [step, setStep] = useState(1);
  const [visited, setVisited] = useState(1);
  const [saved, setSaved] = useState<Snapshot | null>(null);
  const [phase, setPhase] = useState<"editing" | "closed" | "sending" | "receipt">("editing");
  const [validate, setValidate] = useState(false);
  const [message, setMessage] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const focusPanel = useRef(false);
  const sending = phase === "sending";
  const done = phase === "receipt";
  const totals = invoiceTotals(draft.lines, draft.discount);
  const detailsValid = Object.keys(customerErrors(draft)).length === 0;
  const ready = detailsValid && totals.linesValid && totals.total !== null && totals.total > 0;
  const current = steps[step - 1];

  function update(changes: Partial<InvoiceDraft>) {
    setDraft((previous) => ({ ...previous, ...changes }));
    setMessage("");
  }

  useEffect(() => {
    if (phase === "closed") {
      launcher.current?.focus();
      return;
    }
    if (focusPanel.current || phase === "receipt") {
      focusPanel.current = false;
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    }
  }, [phase, step]);

  useEffect(() => {
    if (!sending) return;
    const timer = window.setTimeout(() => {
      setSaved(null);
      setPhase("receipt");
    }, 500);
    return () => window.clearTimeout(timer);
  }, [sending]);

  function go(next: number) {
    if (phase !== "editing" || next === step || next < 1 || next > steps.length) return;
    if (next > step) {
      if (!detailsValid) {
        setValidate(true);
        requestAnimationFrame(() =>
          panel.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
        );
        return;
      }
      if (next > 2 && !totals.linesValid) return;
    }
    setMessage("");
    focusPanel.current = true;
    setVisited((current) => Math.max(current, next));
    setStep(next);
  }
  function resume(snapshot?: Snapshot) {
    if (snapshot) {
      setDraft(snapshot.draft);
      setStep(snapshot.step);
      setVisited(snapshot.visited);
      setValidate(false);
    }
    focusPanel.current = true;
    setPhase("editing");
  }
  function startNew() {
    setSaved(null);
    resume({ draft: newInvoice(), step: 1, visited: 1 });
  }

  if (phase === "closed")
    return (
      <div className="reui-reference grid min-h-svh place-items-center p-4">
        <div className="grid w-full max-w-sm justify-items-center gap-4 text-center">
          <ReceiptText className="size-6 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Invoice editor closed</h1>
          {saved && (
            <p className="max-w-full text-sm text-muted-foreground [overflow-wrap:anywhere]">
              Saved in this preview · {saved.draft.number} · {saved.draft.customer}
            </p>
          )}
          <Button type="button" variant="outline" ref={launcher} onClick={() => resume()}>
            Reopen invoice editor
          </Button>
          {saved && (
            <Button type="button" onClick={() => resume(saved)}>
              Restore saved draft
            </Button>
          )}
        </div>
      </div>
    );

  return (
    <TooltipProvider>
      <div className="reui-reference flex min-h-svh w-full min-w-0 flex-col bg-background">
        <header className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_minmax(3rem,22%)_auto] items-center gap-2 border-b bg-background px-3 py-3 sm:grid-cols-[1fr_minmax(0,18rem)_1fr] sm:px-8">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            {!done && (
              <>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  type="button"
                  disabled={sending}
                  aria-label="Close invoice editor"
                  onClick={() => {
                    setPhase("closed");
                    setMessage("");
                  }}
                >
                  <X />
                </Button>
                <Separator orientation="vertical" className="h-4!" />
              </>
            )}
            <h1 className="text-sm font-medium sm:text-base">Send invoice</h1>
          </div>
          <Stepper aria-label={block.name + " steps"} value={step} onValueChange={go}>
            <StepperNav>
              {steps.map(({ label }, index) => (
                <StepperItem
                  step={index + 1}
                  key={label}
                  className="min-w-0 flex-1"
                  completed={done}
                  disabled={
                    sending ||
                    done ||
                    index + 1 > visited ||
                    (index > 0 && !detailsValid) ||
                    (index > 1 && !totals.linesValid)
                  }
                >
                  <StepperTrigger
                    type="button"
                    aria-label={label}
                    className="h-8 w-full rounded-none disabled:opacity-100"
                  >
                    <span
                      aria-hidden
                      className={
                        "block h-1.5 w-full " +
                        (index === 0 ? "rounded-l-full " : "") +
                        (index === steps.length - 1 ? "rounded-r-full " : "") +
                        (index < step ? "bg-primary" : "bg-muted")
                      }
                    />
                  </StepperTrigger>
                </StepperItem>
              ))}
            </StepperNav>
          </Stepper>
          <p className="justify-self-end text-sm whitespace-nowrap text-muted-foreground tabular-nums">
            {step} / {steps.length}
          </p>
        </header>

        <div
          ref={panel}
          id={"stepper-panel-" + step}
          aria-labelledby={"stepper-tab-" + step}
          role="tabpanel"
          tabIndex={-1}
          className="mx-auto w-full min-w-0 max-w-[50rem] flex-1 scroll-mt-16 px-4 py-7 outline-none sm:py-9"
        >
          <Card className="gap-0 overflow-visible py-0 shadow-none">
            <CardHeader className="min-w-0 gap-1 border-b p-5 sm:px-6">
              <CardTitle>
                <h2>{done ? "Demo invoice complete" : current.title}</h2>
              </CardTitle>
              <CardDescription>
                {done ? "Your local receipt is ready. No invoice was sent." : current.description}
              </CardDescription>
              <CardAction className="self-center">
                {step === 1 ? (
                  <Badge variant="outline">
                    <Banknote />
                    {draft.currency}
                  </Badge>
                ) : step === 2 ? (
                  <Badge variant="secondary">
                    <ListChecks />
                    {draft.lines.length} {draft.lines.length === 1 ? "item" : "items"}
                  </Badge>
                ) : step === 3 ? (
                  <Badge variant="outline">
                    <FileText />
                    Optional
                  </Badge>
                ) : (
                  <Badge
                    variant={ready ? "success-light" : "warning-light"}
                    className="max-w-[32vw] text-right whitespace-normal [overflow-wrap:anywhere]"
                  >
                    <ReceiptText />
                    {totals.total !== null
                      ? amountText(totals.total, draft.currency)
                      : "Check total"}
                  </Badge>
                )}
              </CardAction>
            </CardHeader>
            <CardContent className="min-w-0 p-5 sm:p-6">
              {step === 1 && <CustomerFields {...{ draft, update, validate }} />}
              {step === 2 && <LineFields {...{ draft, update }} />}
              {step === 3 && <NotesFields {...{ draft, update }} />}
              {step === 4 && !done && (
                <fieldset className="min-w-0" disabled={sending}>
                  <Review {...{ draft, totals }} change={(discount) => update({ discount })} />
                </fieldset>
              )}
              {done && (
                <div className="grid min-w-0 grid-cols-1 gap-5 [overflow-wrap:anywhere] md:grid-cols-2">
                  <div className="space-y-2">
                    <CircleCheck className="size-6 text-emerald-600" />
                    <h3 className="text-base font-semibold">
                      {draft.number.trim()} · {draft.customer.trim()}
                    </h3>
                    <p>{draft.address.trim()}</p>
                    <p>
                      {draft.collection} · Due {draft.due}
                    </p>
                    <p className="whitespace-pre-wrap">{draft.memo}</p>
                    <p className="whitespace-pre-wrap text-muted-foreground">{draft.footer}</p>
                  </div>
                  <Summary {...{ draft, totals }} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <footer className="sticky bottom-0 z-10 border-t bg-background">
          <div className="mx-auto flex w-full max-w-[50rem] flex-wrap items-center gap-2 px-4 py-4">
            {message && (
              <p role="status" className="w-full text-xs text-muted-foreground">
                {message}
              </p>
            )}
            {done ? (
              <Button type="button" className="ml-auto" onClick={startNew}>
                New invoice
              </Button>
            ) : (
              <>
                {step > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={sending}
                    onClick={() => go(step - 1)}
                    aria-label="Previous"
                    className="max-[420px]:px-2"
                  >
                    <ArrowLeft />
                    <span className="max-[420px]:sr-only">Previous</span>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="ml-auto max-[360px]:px-2"
                  disabled={sending}
                  onClick={() => {
                    setSaved({ draft, step, visited });
                    setMessage("Draft saved in this preview. Reopen it from the closed editor.");
                  }}
                >
                  {message && <Check className="max-sm:hidden" />}Save draft
                </Button>
                <Button
                  type="button"
                  className="max-[360px]:px-2 sm:min-w-32"
                  disabled={sending || (step === 2 && !totals.linesValid) || (step === 4 && !ready)}
                  aria-busy={sending}
                  onClick={() => {
                    if (step < 4) go(step + 1);
                    else if (ready && !sending) {
                      setMessage("");
                      setPhase("sending");
                    }
                  }}
                >
                  {step === 4 ? "Send invoice" : "Next step"}
                  {sending ? <Spinner aria-hidden /> : <ArrowRight />}
                </Button>
              </>
            )}
          </div>
        </footer>
      </div>
    </TooltipProvider>
  );
}
