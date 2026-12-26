// Free ReUI c-stepper-8, c-radio-group-17 and c-slider-7, with the shared
// billing calendar and select. MIT (c) Keenthemes.
import { format, parseISO } from "date-fns";
import { ArrowLeft, ArrowRight, CheckCircle2, FileText } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { Choice, DateChoice, Hint } from "./wizard-billing-fields";
import {
  cleanUpgrade,
  creditPercent,
  currentSeats,
  cycles,
  initialUpgrade,
  maxSeats,
  methods,
  reasons,
  upgradeErrors,
  upgradePlans,
  upgradeTotals,
  type Upgrade,
  type UpgradeErrors,
} from "./wizard-upgrade-model";

const steps = [
  ["Plan", "Select tier", "Choose the tier for the seat increase."],
  ["Seats", "Set seats", "Set capacity before finance review."],
  ["Payment", "Choose terms", "Route the invoice to finance."],
  ["Review", "Approve", "Check contract and finance routing."],
];
const { format: dollars } = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function renewalLabel(values: Upgrade) {
  return format(parseISO(values.renewal), "MMM d, yyyy");
}

type Editor = { values: Upgrade; update: (patch: Partial<Upgrade>) => void; errors: UpgradeErrors };

function Plans({ values, update }: Editor) {
  return (
    <RadioGroup
      aria-label="Available plans"
      className="gap-2.5"
      value={values.plan}
      onValueChange={(name) => {
        const plan = upgradePlans.find((option) => option.name === name);
        if (plan) update({ plan: plan.name });
      }}
    >
      {upgradePlans.map(({ name, rate, description }) => (
        <FieldLabel
          key={name}
          className="min-w-0 cursor-pointer rounded-lg border has-data-checked:border-foreground has-data-checked:bg-muted has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-muted"
        >
          <Field
            orientation="horizontal"
            className="flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
          >
            <RadioGroupItem aria-label={name} value={name} className="sm:self-center" />
            <FieldContent className="min-w-0">
              <FieldTitle className="flex-wrap gap-2">
                {name}
                {name === "Business" && (
                  <Badge size="xs" variant="success-light">
                    Recommended
                  </Badge>
                )}
              </FieldTitle>
              <FieldDescription>{description}</FieldDescription>
            </FieldContent>
            <span className="shrink-0 self-end font-normal text-muted-foreground sm:self-center">
              <span className="font-medium text-foreground">{dollars(rate)}</span>/seat/mo
            </span>
          </Field>
        </FieldLabel>
      ))}
    </RadioGroup>
  );
}

function ContactField({
  field,
  label,
  description,
  values,
  errors,
  update,
}: Editor & { field: "owner" | "invoice" | "po"; label: string; description: string }) {
  const id = useId();
  const error = field === "po" ? "" : errors[field];
  return (
    <Field
      data-invalid={!!error}
      className="min-w-0 sm:grid sm:grid-cols-[44%_1fr] sm:items-center sm:gap-x-6"
    >
      <div className="space-y-1">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <FieldDescription>{description}</FieldDescription>
      </div>
      <div className="min-w-0 space-y-1.5">
        <Input
          id={id}
          type={field === "po" ? "text" : "email"}
          required={field !== "po"}
          maxLength={field === "po" ? 64 : 254}
          autoComplete="off"
          value={values[field]}
          aria-invalid={!!error}
          aria-describedby={error ? id + "-error" : undefined}
          onChange={(event) => update({ [field]: event.target.value })}
        />
        {error && <FieldError id={id + "-error"}>{error}</FieldError>}
      </div>
    </Field>
  );
}

function Capacity(editor: Editor) {
  const { values, update } = editor;
  const prefix = useId();
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid items-center gap-3 sm:grid-cols-[44%_1fr] sm:gap-x-6">
        <div className="space-y-1">
          <div className="font-medium">Seat count</div>
          <p className="text-muted-foreground">
            {currentSeats} current, {values.seats - currentSeats} added.
          </p>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">{currentSeats} minimum</span>
            <output className="font-semibold">{values.seats} seats</output>
          </div>
          <Slider
            aria-label="Seat count"
            aria-valuetext={values.seats + " seats"}
            min={currentSeats}
            max={maxSeats}
            step={1}
            value={[values.seats]}
            onValueChange={([seats]) => update({ seats })}
          />
        </div>
      </div>
      <div className="grid items-center gap-3 sm:grid-cols-[44%_1fr] sm:gap-x-6">
        <div className="space-y-1">
          <div className="font-medium">Billing cycle</div>
          <p className="max-w-44 text-muted-foreground">
            {values.cycle === "Annual"
              ? "Annual keeps one approval window."
              : "Monthly bills one month at a time."}
          </p>
        </div>
        <RadioGroup
          aria-label="Billing cycle"
          className="flex flex-wrap gap-4"
          value={values.cycle}
          onValueChange={(value) => {
            const cycle = cycles.find((item) => item === value);
            if (cycle) update({ cycle });
          }}
        >
          {cycles.map((cycle) => (
            <div key={cycle} className="flex items-center gap-1">
              <Label className="cursor-pointer" htmlFor={prefix + cycle}>
                <RadioGroupItem id={prefix + cycle} value={cycle} aria-label={cycle} />
                {cycle}
              </Label>
              <Hint
                name={cycle + " billing cycle details"}
                detail={
                  cycle === "Annual"
                    ? "Pay for 12 months with a " + creditPercent + "% credit on seat charges."
                    : "One month of seat charges with no term credit."
                }
              />
            </div>
          ))}
        </RadioGroup>
      </div>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">Request details</h3>
        <Badge size="sm" variant="outline">
          Seat change
        </Badge>
      </div>
      <ContactField
        {...editor}
        field="owner"
        label="Request owner"
        description="Receives finance follow-up."
      />
      <Choice
        label="Upgrade reason"
        description="Adds context for approval."
        value={values.reason}
        options={reasons}
        change={(reason) => update({ reason })}
      />
    </div>
  );
}

function Payment(editor: Editor) {
  const { values, update } = editor;
  return (
    <div className="space-y-6">
      <Choice
        label="Payment method"
        description="Sets the approval path."
        value={values.method}
        options={methods}
        change={(method) => update({ method })}
      />
      <DateChoice
        label="Renewal date"
        description="Used for contract and invoice terms."
        value={values.renewal}
        change={(renewal) => update({ renewal })}
      />
      <ContactField
        {...editor}
        field="invoice"
        label="Invoice email"
        description="Receives the draft invoice."
      />
      <ContactField
        {...editor}
        field="po"
        label="Purchase order"
        description="Shown on the invoice."
      />
      <Alert variant="info">
        <FileText />
        <AlertTitle>Draft invoice</AlertTitle>
        <AlertDescription>
          One local draft includes the seat change, renewal date and PO. No payment is taken.
        </AlertDescription>
      </Alert>
    </div>
  );
}

function Pair({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="flex min-w-0 justify-between gap-3">
      <dt className="shrink-0">
        {label}
        {detail && <span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span>}
      </dt>
      <dd className="min-w-0 text-right font-medium wrap-anywhere tabular-nums">{value}</dd>
    </div>
  );
}

function Review({ values, issued }: { values: Upgrade; issued: boolean }) {
  return (
    <div className="space-y-4">
      <dl className="space-y-3">
        <Pair label="Plan" value={values.plan} />
        <Pair label="Seats" value={values.seats + " total"} />
        <Pair label="Cycle" value={values.cycle} />
        <Pair label="Renewal" value={renewalLabel(values)} />
        <Pair label="Approval" value={values.method} />
        <Pair label="Reason" value={values.reason} />
        <Pair label="Owner" value={values.owner} />
        <Pair label="Invoice" value={values.invoice} />
        <Pair label="PO" value={values.po || "—"} />
      </dl>
      {issued && (
        <Alert role="status" variant="success">
          <CheckCircle2 />
          <AlertTitle>Draft issued locally</AlertTitle>
          <AlertDescription>
            No invoice was sent. Going back reopens this draft for editing.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}

function InvoicePreview({ values, issued }: { values: Upgrade; issued: boolean }) {
  const { subtotal, discount, support, due } = upgradeTotals(values);
  const term = values.seats + " seats, " + values.cycle.toLowerCase();
  return (
    <aside
      aria-label="Invoice preview"
      className="min-w-0 space-y-5 border-t pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6"
    >
      <div className="space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold">Invoice preview</h2>
          <Badge variant="outline">{values.cycle}</Badge>
        </div>
        <p className="text-muted-foreground">
          {issued ? "Issued in this preview." : "Draft before approval."}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed bg-muted/30 p-3">
        <div className="space-y-0.5">
          <div className="font-medium">Due today</div>
          <div className="text-xs text-muted-foreground">
            {values.plan}, {term}
          </div>
        </div>
        <output aria-label="Due today" className="text-lg font-semibold tabular-nums">
          {dollars(due)}
        </output>
      </div>
      <div>
        <h3 className="mb-2.5 flex items-center gap-1 font-medium">
          Cost breakdown{" "}
          <Hint
            name="Cost breakdown details"
            detail="A full period of seat charges plus one support fee. Excludes taxes and proration."
          />
        </h3>
        <dl className="space-y-2.5">
          <Pair label="Seats" value={dollars(subtotal)} detail={term} />
          <Pair
            label="Discount"
            value={dollars(discount ? -discount : 0)}
            detail={discount ? creditPercent + "% term credit" : "None"}
          />
          <Pair label="Support" value={dollars(support)} />
        </dl>
      </div>
      <div>
        <h3 className="mb-2.5 flex items-center gap-1 font-medium">
          Invoice routing{" "}
          <Hint
            name="Invoice routing details"
            detail="Review the renewal date and purchase order before issuing the local draft."
          />
        </h3>
        <dl className="space-y-2.5">
          <Pair label="Renewal" value={renewalLabel(values)} />
          <Pair label="PO" value={values.po.trim() || "—"} />
        </dl>
      </div>
    </aside>
  );
}

export default function PlanUpgrade({ block }: { block: BlockMeta }) {
  const id = useId();
  const [step, setStep] = useState(1);
  const [values, setValues] = useState(initialUpgrade);
  const [issued, setIssued] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [unlocked, setUnlocked] = useState(1);
  const panel = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const errors = upgradeErrors(values, step);
  const editor: Editor = {
    values,
    update: (patch) => setValues((prior) => ({ ...prior, ...patch })),
    errors: attempted ? errors : {},
  };

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    const target =
      panel.current?.querySelector<HTMLElement>("[aria-invalid=true]") ?? panel.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }, [step, attempted, issued]);

  function go(next: number) {
    if (next === step || next < 1 || next > steps.length + 1) return;
    // Revisiting an earlier step must not bypass an invalid contact on a
    // previously unlocked step.
    if (next > step) {
      const invalid = upgradeErrors(values, next - 1);
      const first = invalid.owner ? 2 : invalid.invoice ? 3 : undefined;
      if (first) {
        if (attempted && first === step) {
          panel.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
        } else {
          moveFocus.current = true;
          setStep(first);
          setAttempted(true);
        }
        return;
      }
    }
    moveFocus.current = true;
    setAttempted(false);
    if (next > step) setValues(cleanUpgrade(values));
    setIssued(next > steps.length);
    if (next <= steps.length) {
      setStep(next);
      setUnlocked((prior) => Math.max(prior, next));
    }
  }

  return (
    <TooltipProvider>
      <div className="reui-reference grid min-h-svh place-items-center p-4">
        <form
          className="w-full min-w-0 max-w-4xl"
          aria-label={block.name}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!issued) go(step + 1);
          }}
        >
          <Card className="min-w-0 gap-0 overflow-hidden py-0 text-sm shadow-none">
            <CardHeader className="flex items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
              <div className="space-y-0.5">
                <h1 className="text-base font-medium">Billing upgrade</h1>
                <p className="text-muted-foreground">
                  Change plan, seats and payment terms before renewal.
                </p>
              </div>
              <Badge variant="outline" className="shrink-0">
                <span
                  className={
                    issued ? "size-1.5 rounded-full bg-success" : "size-1.5 rounded-full bg-warning"
                  }
                />
                {issued ? "Issued" : "Draft"}
              </Badge>
            </CardHeader>
            <CardContent className="grid min-w-0 gap-9 px-5 pt-9 pb-5 sm:px-6 sm:pt-10 sm:pb-6">
              <Stepper value={step} onValueChange={go} aria-label="Upgrade steps">
                <StepperNav>
                  {steps.map(([title, hint], index) => (
                    <StepperItem
                      key={title}
                      step={index + 1}
                      disabled={index + 1 > unlocked}
                      completed={issued}
                      className="relative min-w-0 flex-1"
                    >
                      <StepperTrigger
                        type="button"
                        id={id + "-tab-" + (index + 1)}
                        aria-controls={id + "-panel-" + (index + 1)}
                        aria-label={title}
                        className="flex-col gap-1.5 rounded-md disabled:opacity-100"
                      >
                        <StepperIndicator className="border border-border bg-background data-[state=active]:border-dashed data-[state=active]:border-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground">
                          {index + 1}
                        </StepperIndicator>
                        <div className="space-y-1">
                          <StepperTitle className="max-[370px]:text-xs">{title}</StepperTitle>
                          <StepperDescription className="hidden sm:block">
                            {hint}
                          </StepperDescription>
                        </div>
                      </StepperTrigger>
                      {index < steps.length - 1 && (
                        <StepperSeparator className="absolute top-3 left-[calc(50%+1.125rem)] m-0 w-[calc(100%-2.25rem)] data-[state=completed]:bg-primary" />
                      )}
                    </StepperItem>
                  ))}
                </StepperNav>
              </Stepper>
              <div className="grid min-w-0 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(17rem,36%)]">
                <div
                  role="tabpanel"
                  aria-labelledby={id + "-tab-" + step}
                  id={id + "-panel-" + step}
                  tabIndex={-1}
                  ref={panel}
                  className="min-w-0 scroll-mt-4 space-y-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-4 sm:space-y-7"
                >
                  <div className="space-y-0.5">
                    <h2 className="text-base font-semibold">{steps[step - 1][0]}</h2>
                    <p className="text-muted-foreground">{steps[step - 1][2]}</p>
                  </div>
                  {step === 1 && <Plans {...editor} />}
                  {step === 2 && <Capacity {...editor} />}
                  {step === 3 && <Payment {...editor} />}
                  {step === 4 && <Review issued={issued} values={values} />}
                </div>
                <InvoicePreview values={values} issued={issued} />
              </div>
            </CardContent>
            <CardFooter className="flex-wrap justify-end gap-2 border-t bg-muted/30 px-5 py-4 sm:px-6">
              {step > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  className="mr-auto"
                  onClick={() => go(step - 1)}
                >
                  <ArrowLeft />
                  Previous
                </Button>
              )}
              <Button type="submit" disabled={issued}>
                {issued ? "Issued" : step === 4 ? "Issue draft" : "Next"}
                {step < 4 && <ArrowRight />}
              </Button>
            </CardFooter>
          </Card>
        </form>
      </div>
    </TooltipProvider>
  );
}
