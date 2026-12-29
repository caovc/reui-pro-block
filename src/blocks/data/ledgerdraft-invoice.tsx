// ReUI c-stepper-8 with numbered states and c-card-1. MIT (c) Keenthemes.
// A single live panel lets all four triggers point to the current content.
import { ArrowLeft, ArrowRight, Download, Send } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Badge } from "@/components/reui/badge";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { downloadFile } from "@/lib/download";
import { cn } from "@/lib/utils";
import { receiptText } from "../application/editor-invoice-model";
import { amountText, type InvoiceDraft } from "../application/wizard-invoice-model";
import { AccountFields } from "./ledgerdraft-account";
import { InvoiceItems } from "./ledgerdraft-items";
import { createDraft, invoiceStatus, steps } from "./ledgerdraft-model";
import { InvoiceReview, InvoiceTax } from "./ledgerdraft-summary";

type Snapshot = { draft: InvoiceDraft; step: number };

function Progress({
  step,
  go,
  panelId,
  sent,
}: {
  step: number;
  go: (value: number) => void;
  panelId: string;
  sent: boolean;
}) {
  return (
    <Stepper
      role="navigation"
      aria-orientation={undefined}
      aria-label="Invoice progress"
      className="flex w-full"
      value={step}
      onValueChange={go}
    >
      {steps.map(({ title }, index) => (
        <StepperItem
          key={title}
          step={index + 1}
          disabled={sent}
          completed={sent}
          className="relative min-w-0 flex-1 items-start"
        >
          <StepperTrigger
            id={panelId + "-" + index}
            type="button"
            role="button"
            aria-current={step === index + 1 ? "step" : undefined}
            aria-selected={undefined}
            aria-controls={panelId}
            aria-label={title}
            className="w-full min-w-0 flex-col gap-2 rounded-md disabled:opacity-100"
          >
            <StepperIndicator className="border border-border bg-background text-foreground data-[state=active]:border-dashed data-[state=active]:border-primary data-[state=active]:bg-primary/10 data-[state=active]:text-foreground data-[state=completed]:border-primary">
              {index + 1}
            </StepperIndicator>
            <StepperTitle className="leading-[18px] max-[370px]:text-xs">{title}</StepperTitle>
          </StepperTrigger>
          {index < steps.length - 1 && (
            <StepperSeparator className="absolute top-3 left-[calc(50%+1.125rem)] m-0 h-0.5 w-[calc(100%-2.25rem)] group-data-[state=completed]/step:bg-primary" />
          )}
        </StepperItem>
      ))}
    </Stepper>
  );
}

export default function InvoiceBuilder({ block }: BlockProps) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const sequence = useRef(20437);
  const [draft, setDraft] = useState(() => createDraft());
  const [step, setStep] = useState(1);
  const [validate, setValidate] = useState(false);
  const [saved, setSaved] = useState<Snapshot | null>(null);
  const [sent, setSent] = useState(false);
  const { errors, totals, itemsError, discountError, problemStep } = invoiceStatus(draft);
  const current = steps[step - 1];
  const review = step === steps.length;
  const update = (changes: Partial<InvoiceDraft>) =>
    setDraft((value) => ({ ...value, ...changes }));

  function focusPanel(invalid = false) {
    requestAnimationFrame(() => {
      const control = invalid && panel.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (control) {
        control.focus();
      } else {
        panel.current?.focus({ preventScroll: true });
        form.current?.scrollIntoView({ block: "start" });
      }
    });
  }

  function go(next: number) {
    if (sent || step === next) return;
    if (problemStep && next > problemStep) {
      setStep(problemStep);
      setValidate(true);
      focusPanel(true);
      return;
    }
    setStep(next);
    focusPanel();
  }

  function submit() {
    if (sent) return;
    if (!review || problemStep) {
      go(step + 1);
      return;
    }
    setSent(true);
    setSaved(null);
    focusPanel();
  }

  function reset(snapshot?: Snapshot) {
    setSent(false);
    setValidate(false);
    setStep(snapshot?.step ?? 1);
    setDraft(snapshot?.draft ?? createDraft("INV-" + ++sequence.current));
    focusPanel();
  }

  const count = draft.lines.length;
  return (
    <main aria-label={block.name} className="reui-reference w-full min-w-0 p-3 sm:p-4">
      <form
        ref={form}
        aria-label="Invoice builder wizard"
        autoComplete="off"
        className="mx-auto w-full min-w-0 max-w-4xl scroll-mt-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Card className="gap-0 py-0">
          <CardHeader className="flex min-w-0 items-center justify-between gap-3 border-b px-5 pt-4 sm:px-6">
            <div className="grid min-w-0 gap-0.5">
              <CardTitle>
                <h1>{sent ? "Invoice preview" : "New Invoice"}</h1>
              </CardTitle>
              <CardDescription>
                {sent ? "Completed in this preview." : current.description}
              </CardDescription>
            </div>
            <Badge
              variant={sent ? "success-outline" : "warning-outline"}
              className="max-w-1/2 gap-1.5 sm:max-w-[44%]"
            >
              <span
                className={cn("size-1.5 shrink-0 rounded-full", sent ? "bg-success" : "bg-warning")}
              />
              <span className="truncate">
                {sent ? "Sent " : "Draft "}
                {draft.number}
              </span>
            </Badge>
          </CardHeader>
          <CardContent className="grid min-w-0 grid-cols-1 gap-10 px-5 pt-9 pb-5 sm:px-6 sm:pt-10 sm:pb-6">
            <Progress step={step} go={go} panelId={id} sent={sent} />
            <div
              ref={panel}
              id={id}
              role="group"
              aria-label="Invoice builder wizard"
              tabIndex={-1}
              className="grid min-w-0 grid-cols-1 gap-4 outline-none sm:gap-5"
            >
              {!review && (
                <div className="grid gap-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold">{current.title}</h2>
                    {step === 1 && <Badge variant="success-light">Required</Badge>}
                    {step === 2 && (
                      <Badge variant="secondary">
                        {count} {count === 1 ? "item" : "items"}
                      </Badge>
                    )}
                    {step === 3 && (
                      <Badge variant="success-light">
                        {totals.total === null ? "—" : amountText(totals.total, draft.currency)}
                      </Badge>
                    )}
                  </div>
                  <p className="text-muted-foreground">{current.description}</p>
                </div>
              )}
              {step === 1 && (
                <AccountFields
                  draft={draft}
                  update={update}
                  errors={validate ? errors : { due: errors.due }}
                />
              )}
              {step === 2 && (
                <InvoiceItems
                  draft={draft}
                  update={update}
                  subtotal={totals.subtotal}
                  error={itemsError}
                />
              )}
              {step === 3 && (
                <InvoiceTax draft={draft} update={update} totals={totals} error={discountError} />
              )}
              {sent && (
                <p role="status" className="rounded-lg border p-3">
                  Invoice complete in this preview. No email was sent or payment requested.
                </p>
              )}
              {review && <InvoiceReview draft={draft} totals={totals} sent={sent} />}
            </div>
          </CardContent>
          <CardFooter
            className={cn(
              "flex-wrap justify-between gap-2.5 px-5 sm:px-6",
              step === 1 && "sm:py-4.5",
            )}
          >
            {sent ? (
              <>
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => {
                    const text = receiptText(draft);
                    if (text) downloadFile("invoice-preview.txt", text);
                  }}
                >
                  <Download />
                  Download preview
                </Button>
                <Button type="button" onClick={() => reset()}>
                  New invoice
                </Button>
              </>
            ) : (
              <>
                {step > 1 && (
                  <Button type="button" variant="outline" onClick={() => go(step - 1)}>
                    <ArrowLeft data-icon="inline-start" />
                    Previous
                  </Button>
                )}
                {saved && (
                  <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                    {saved.draft === draft ? (
                      <span role="status">Draft saved in this preview.</span>
                    ) : (
                      <Button type="button" size="sm" variant="ghost" onClick={() => reset(saved)}>
                        Restore saved draft
                      </Button>
                    )}
                  </div>
                )}
                <div className="ms-auto flex items-center gap-2">
                  <Button
                    type="button"
                    className="hidden sm:inline-flex"
                    variant="outline"
                    onClick={() => setSaved({ draft, step })}
                  >
                    Save draft
                  </Button>
                  <Button
                    type="submit"
                    aria-describedby={review ? id + "-simulation" : undefined}
                    className={cn(!review && "sm:min-w-32")}
                  >
                    {review ? (
                      <>
                        Send invoice
                        <Send data-icon="inline-end" />
                      </>
                    ) : (
                      <>
                        Next step
                        <ArrowRight data-icon="inline-end" />
                      </>
                    )}
                  </Button>
                  {review && (
                    <span id={id + "-simulation"} className="sr-only">
                      Local simulation only.
                    </span>
                  )}
                </div>
              </>
            )}
          </CardFooter>
        </Card>
      </form>
    </main>
  );
}
