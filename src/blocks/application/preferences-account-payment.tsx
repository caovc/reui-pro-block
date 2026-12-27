import { useId, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { echoBillingFields, type EchoSettingsModel } from "@/templates/workflow/echo-settings-data";
import { DashboardDialog } from "./dash-shared";
import {
  SettingsChoice,
  SettingsFields,
  SettingsRow,
} from "./dialog-variants/workspace/settings-panel";
import { PaymentDialog } from "./preferences-billing-dialog";
import { demoCard } from "./preferences-billing-model";
import { AccountCard } from "./preferences-personal-layout";
import { accountPlans, invoiceIssues } from "./preferences-account-model";

const alternateCard = demoCard.detail.slice(-4);
function Plans({ model }: { model: EchoSettingsModel }) {
  const uid = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [selected, setSelected] = useState(accountPlans[1]!);
  const [message, setMessage] = useState("");
  return (
    <>
      <AccountCard
        title="Plan and billing"
        description="Current subscription"
        footer={
          message ? (
            <span role="status" className="text-xs text-muted-foreground">
              {message}
            </span>
          ) : undefined
        }
      >
        {accountPlans.map((plan) => {
          const active = model.plan === plan.name;
          return (
            <SettingsRow
              key={plan.name}
              title={plan.name}
              badge={
                active && (
                  <Badge variant="focus-light" size="sm">
                    Current
                  </Badge>
                )
              }
              description={
                <>
                  <span className="font-medium text-foreground">{plan.price}</span> /{" "}
                  {plan.features}
                </>
              }
            >
              <Button
                variant={active ? "outline" : "ghost"}
                size="sm"
                className="self-start md:self-end"
                aria-label={(active ? "Manage " : "Switch to ") + plan.name}
                onClick={(event) => {
                  setAnchor(event.currentTarget);
                  setSelected(plan);
                }}
              >
                {active ? "Manage" : "Switch"}
              </Button>
            </SettingsRow>
          );
        })}
      </AccountCard>
      {anchor && (
        <DashboardDialog
          title="Manage plan"
          description="Compare plans for this local preview. No subscription or payment will be created."
          returnTo={anchor}
          onClose={() => setAnchor(null)}
        >
          <Field>
            <FieldLabel htmlFor={uid}>Preview plan</FieldLabel>
            <SettingsChoice
              id={uid}
              options={accountPlans.map((plan) => plan.name)}
              value={selected.name}
              onChange={(next) => setSelected(accountPlans.find((plan) => plan.name === next)!)}
            />
          </Field>
          <p className="text-sm">
            <strong>{selected.price}</strong> / {selected.features}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAnchor(null)}>
              Cancel
            </Button>
            <Button
              disabled={selected.name === model.plan}
              onClick={() => {
                model.setPlan(selected.name);
                setMessage(selected.name + " plan selected locally.");
                setAnchor(null);
              }}
            >
              Switch plan
            </Button>
          </DialogFooter>
        </DashboardDialog>
      )}
    </>
  );
}

export function AccountPayment({ model }: { model: EchoSettingsModel }) {
  const uid = useId();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [message, setMessage] = useState("");
  const { draft, paymentLast4 } = model;
  const issues = invoiceIssues(
    String(draft.billingEmail).trim(),
    String(draft.company),
    String(draft.country),
  );
  const linked = paymentLast4 === alternateCard;
  const companyId = uid + "-company";
  const countryId = uid + "-country";
  function change(key: string, value: string | boolean) {
    model.change(key, value);
    setMessage("");
  }
  function save() {
    const first = Object.keys(issues)[0];
    setAttempted(true);
    if (first) {
      document.getElementById(uid + "-" + first)?.focus();
      return;
    }
    if (!model.save("Billing")) {
      document.getElementById(uid + "-billingEmail")?.focus();
      return;
    }
    setAttempted(false);
    setMessage("Billing details updated locally.");
  }
  return (
    <>
      <Plans model={model} />
      <form
        noValidate
        aria-label="Billing details"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <AccountCard
          title="Billing details"
          description="Invoices and payments"
          footer={
            <>
              <span className="me-auto text-xs text-muted-foreground empty:hidden" role="status">
                {message}
              </span>
              <Button type="submit">Update billing</Button>
            </>
          }
        >
          <SettingsFields
            idPrefix={uid}
            value={draft}
            onValueChange={change}
            fields={[
              {
                ...echoBillingFields[0]!,
                description: "Receives invoices and renewal notices.",
                error: attempted ? issues.billingEmail || model.errors.billingEmail : undefined,
              },
            ]}
          />
          <SettingsRow
            title="Invoice profile"
            description="Business details used on receipts and tax forms."
          >
            <div className="grid min-w-0 gap-4">
              <Field data-invalid={attempted && !!issues.company}>
                <FieldLabel htmlFor={companyId}>{echoBillingFields[1]!.label}</FieldLabel>
                <Input
                  id={companyId}
                  value={String(draft.company)}
                  onChange={(event) => change("company", event.target.value)}
                  aria-invalid={attempted && !!issues.company}
                  aria-describedby={attempted && issues.company ? companyId + "-error" : undefined}
                />
                {attempted && issues.company && (
                  <FieldError id={companyId + "-error"}>{issues.company}</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor={countryId}>{echoBillingFields[2]!.label}</FieldLabel>
                <SettingsChoice
                  id={countryId}
                  value={String(draft.country)}
                  options={echoBillingFields[2]!.options!}
                  onChange={(country) => change("country", country)}
                />
              </Field>
            </div>
          </SettingsRow>
          <SettingsFields
            idPrefix={uid}
            value={draft}
            onValueChange={change}
            fields={[
              {
                ...echoBillingFields[3]!,
                description: "Optional number used for VAT or company invoices.",
              },
            ]}
          />
          <SettingsRow title="Card on file" description="Used for monthly renewals.">
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              <span className="text-muted-foreground">
                {linked ? demoCard.detail : "Visa ending in " + paymentLast4}
              </span>
              <Button
                variant="outline"
                type="button"
                onClick={(event) => setAnchor(event.currentTarget)}
              >
                Update
              </Button>
            </div>
          </SettingsRow>
        </AccountCard>
      </form>
      {anchor && (
        <PaymentDialog
          linked={linked}
          returnTo={anchor}
          change={(useDemo) => {
            model.setPaymentLast4(useDemo ? alternateCard : "4242");
            setMessage(useDemo ? "Demo debit card selected." : "Restored the original demo card.");
          }}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
}
