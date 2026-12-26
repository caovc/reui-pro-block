// Free ReUI Stepper's inline labels (c-stepper-9) with a validated billing flow.
import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { BlockMeta } from "@/data/types";
import {
  billingOwner,
  ownerErrors,
  paymentErrors,
  type BillingOwner,
  type BillingErrors,
} from "./wizard-billing-model";

type Key = Exclude<keyof BillingOwner, "alerts">;
const steps = ["Information", "Payment", "Completed"];
const countries: Record<string, string> = {
  "United States": "US",
  "United Kingdom": "UK",
  France: "FR",
  Germany: "DE",
  Canada: "CA",
  Japan: "JP",
};
const headings = [
  ["Your Information", "Billing owner details."],
  ["Payment Details", "Billing controls."],
  ["Ready To Complete", "Confirm before activation."],
];
function Summary({ title, rows }: { title: string; rows: [string, string][] }) {
  return (
    <section className="min-w-0 rounded-lg border p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <dl className="grid min-w-0 grid-cols-1 gap-2.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-w-0 justify-between gap-2">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 text-right font-medium [overflow-wrap:anywhere]">
              {value.trim() || "—"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function BillingSetup({ block }: { block: BlockMeta }) {
  const [values, setValues] = useState(billingOwner);
  const [step, setStep] = useState(1);
  const [unlocked, unlock] = useState(1);
  const [attempted, setAttempted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const issues = [ownerErrors(values), paymentErrors(values)];
  const errors: BillingErrors = attempted ? (issues[step - 1] ?? {}) : {};

  function go(next: number) {
    const invalid = issues.findIndex(
      (group, index) => index + 1 < next && Object.keys(group).length > 0,
    );
    if (invalid !== -1) {
      setStep(invalid + 1);
      setAttempted(true);
      requestAnimationFrame(() =>
        panel.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }
    setAttempted(false);
    if (next > steps.length) {
      setSubmitted(true);
    } else {
      setStep(next);
      unlock(Math.max(unlocked, next));
    }
    requestAnimationFrame(() => panel.current?.focus());
  }
  function update(change: Partial<BillingOwner>) {
    setValues((current) => ({ ...current, ...change }));
    setSubmitted(false);
  }
  function input(
    key: Key,
    label: string,
    {
      prefix,
      choices,
      type,
      placeholder,
    }: { prefix?: string; choices?: string[]; type?: string; placeholder?: string } = {},
  ) {
    const fieldId = id + key;
    const invalid = errors[key];
    const required = [
      "firstName",
      "lastName",
      "company",
      "email",
      "billingEmail",
      "cycle",
    ].includes(key);
    const common = {
      id: fieldId,
      "aria-label": label,
      "aria-required": required,
      "aria-invalid": Boolean(invalid),
      "aria-describedby": invalid
        ? fieldId + "-error"
        : key === "email"
          ? fieldId + "-help"
          : undefined,
    };
    const props = {
      ...common,
      type,
      placeholder,
      value: values[key],
      inputMode: key === "limit" ? ("decimal" as const) : undefined,
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        update({ [key]: event.target.value }),
    };
    return (
      <Field className="min-w-0 gap-1.5" data-invalid={Boolean(invalid)}>
        <FieldLabel htmlFor={fieldId}>
          {label}
          {required && (
            <span aria-hidden className="text-destructive">
              *
            </span>
          )}
        </FieldLabel>
        {choices ? (
          <Select value={values[key]} onValueChange={(value) => update({ [key]: value })}>
            <SelectTrigger {...common} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {choices.map((choice) => (
                <SelectItem key={choice} value={choice}>
                  {choice}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : prefix ? (
          <InputGroup>
            <InputGroupAddon>{prefix}</InputGroupAddon>
            <InputGroupInput {...props} />
          </InputGroup>
        ) : (
          <Input {...props} />
        )}
        {key === "email" && (
          <p id={fieldId + "-help"} className="text-muted-foreground">
            Receipts go here.
          </p>
        )}
        <FieldError id={fieldId + "-error"}>{invalid}</FieldError>
      </Field>
    );
  }
  return (
    <div className="flex min-h-svh min-w-0 items-center justify-center p-4 min-[385px]:p-6">
      <form
        aria-label={block.name}
        autoComplete="off"
        className="w-full min-w-0 max-w-xl"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          go(step + 1);
        }}
      >
        <Card className="gap-3 pt-5">
          <CardHeader className="grid-cols-1 pb-1">
            <Stepper
              aria-label="Billing steps"
              value={step}
              onValueChange={go}
              indicators={{ completed: <Check className="size-3.5" /> }}
            >
              <StepperNav>
                {steps.map((label, index) => (
                  <StepperItem
                    key={label}
                    step={index + 1}
                    disabled={index + 1 > unlocked}
                    completed={submitted}
                  >
                    <StepperTrigger
                      type="button"
                      aria-label={label}
                      id={id + "-tab-" + (index + 1)}
                      aria-controls={id + "-panel-" + (index + 1)}
                      className="gap-1.5 max-[379px]:flex-col"
                    >
                      <StepperIndicator className="data-[state=active]:border data-[state=active]:border-dashed data-[state=active]:border-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground">
                        {index + 1}
                      </StepperIndicator>
                      <StepperTitle className="max-[409px]:text-xs">{label}</StepperTitle>
                    </StepperTrigger>
                    {index < 2 && (
                      <StepperSeparator className="mx-1 data-[state=completed]:bg-primary sm:mx-2.5" />
                    )}
                  </StepperItem>
                ))}
              </StepperNav>
            </Stepper>
          </CardHeader>
          <Separator />
          <CardContent>
            <div
              ref={panel}
              tabIndex={-1}
              role="tabpanel"
              id={id + "-panel-" + step}
              aria-labelledby={id + "-tab-" + step}
              className="grid min-w-0 grid-cols-1 gap-3 outline-none"
            >
              <div className="space-y-1">
                <h2 className="text-base font-semibold">{headings[step - 1][0]}</h2>
                <p className="text-muted-foreground">{headings[step - 1][1]}</p>
              </div>
              {step === 1 ? (
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  {input("firstName", "First Name")}
                  {input("lastName", "Last Name")}
                  {input("company", "Company")}
                  {input("handle", "Public Handle", { prefix: "@" })}
                  {input("role", "Role", {
                    choices: [
                      "Procurement owner",
                      "Account manager",
                      "Finance lead",
                      "Administrator",
                    ],
                  })}
                  {input("country", "Country", { choices: Object.keys(countries) })}
                  {input("email", "Email Address", { type: "email" })}
                  {input("mobile", "Mobile", { type: "tel", prefix: countries[values.country] })}
                </div>
              ) : step === 2 ? (
                <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                  {input("billingEmail", "Billing Email", { type: "email" })}
                  {input("receiptCopies", "Receipt Copies")}
                  {input("cycle", "Billing Cycle", {
                    choices: ["Monthly", "Quarterly", "Annually"],
                  })}
                  {input("taxId", "Tax ID")}
                  {input("poNumber", "PO Number")}
                  {input("limit", "Spend Limit", { prefix: "$" })}
                  <div className="col-span-full space-y-0.5">
                    <div className="flex items-center gap-3">
                      <FieldLabel htmlFor={id + "-alerts"}>Billing alerts</FieldLabel>
                      <Switch
                        aria-label="Billing alerts"
                        aria-describedby={id + "-alerts-help"}
                        id={id + "-alerts"}
                        checked={values.alerts}
                        onCheckedChange={(alerts) => update({ alerts })}
                      />
                    </div>
                    <p id={id + "-alerts-help"} className="text-xs text-muted-foreground">
                      Send renewal and receipt reminders
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid min-w-0 grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
                  <Summary
                    title="Account"
                    rows={[
                      ["Owner", values.firstName.trim() + " " + values.lastName.trim()],
                      ["Company", values.company],
                      ["Handle", values.handle.trim() ? "@" + values.handle.trim() : ""],
                      ["Role", values.role],
                    ]}
                  />
                  <Summary
                    title="Billing"
                    rows={[
                      ["Email", values.billingEmail],
                      ["Cycle", values.cycle],
                      ["Limit", values.limit.trim() ? "$" + values.limit.trim() : "No limit"],
                    ]}
                  />
                  <section className="col-span-full rounded-lg border p-4">
                    <h3 className="mb-3 font-semibold">Activation</h3>
                    <dl className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="mb-1 text-muted-foreground">Country</dt>
                        <dd className="font-medium">{values.country}</dd>
                      </div>
                      <div>
                        <dt className="mb-1 text-muted-foreground">Billing alerts</dt>
                        <dd>
                          <Badge size="sm" variant={values.alerts ? "success-light" : "secondary"}>
                            {values.alerts ? "Enabled" : "Disabled"}
                          </Badge>
                        </dd>
                      </div>
                    </dl>
                  </section>
                  {submitted && (
                    <p role="status" className="col-span-full text-sm text-muted-foreground">
                      Billing setup completed in this preview. No changes were sent.
                    </p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex-wrap justify-end gap-2">
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => go(step - 1)}
                className="max-[360px]:px-1.5 max-[360px]:text-xs"
              >
                <ArrowLeft className="size-3.5" />
                Previous Step
              </Button>
            )}
            <Button
              type="submit"
              className="max-[360px]:px-1.5 max-[360px]:text-xs"
              disabled={step === 3 && submitted}
            >
              {step === 3 ? (
                submitted ? (
                  "Completed"
                ) : (
                  "Complete Setup"
                )
              ) : (
                <>
                  Next Step
                  <ArrowRight className="size-3.5" />
                </>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
