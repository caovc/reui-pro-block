// ReUI c-number-field-1, c-field-1 and c-progress-1 inside DashboardDialog.
import { useId, useState } from "react";
import { CreditCard, Download } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
} from "@/components/reui/number-field";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { DashboardDialog } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import { amountText } from "./wizard-invoice-model";
import {
  billingIssues,
  demoCard,
  estimateCharge,
  usageRows,
  type BillingDetails,
  type Receipt,
} from "./preferences-billing-model";

type DialogProps = { returnTo: HTMLElement | null; onClose: () => void };

export function PaymentDialog({
  linked,
  change,
  ...shared
}: DialogProps & { linked: boolean; change: (next: boolean) => void }) {
  return (
    <DashboardDialog
      {...shared}
      title={linked ? "Remove company card" : "Add company card"}
      description="Use the built-in demo card. This preview cannot collect card details or process payments."
    >
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <IconTile variant="elevated">
          <CreditCard />
        </IconTile>
        <div className="text-sm">
          <p className="font-medium">{demoCard.title}</p>
          <p className="text-muted-foreground">{demoCard.detail}</p>
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={shared.onClose}>
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => {
            change(!linked);
            shared.onClose();
          }}
        >
          {linked ? "Remove demo card" : "Use demo card"}
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export function PlanDialog({
  seats,
  change,
  ...shared
}: DialogProps & { seats: number; change: (value: number) => void }) {
  const [count, setCount] = useState<number | null>(seats);
  const cost = estimateCharge(count);
  return (
    <DashboardDialog
      {...shared}
      title="Manage plan"
      description="Preview seats for the Growth plan. Three active editors need seats. No subscription changes or charges are made."
    >
      <form
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (cost && count) {
            change(count);
            shared.onClose();
          }
        }}
      >
        <NumberField
          value={count}
          onValueChange={setCount}
          min={3}
          max={99}
          step={1}
          format={{ maximumFractionDigits: 0 }}
        >
          <NumberFieldScrubArea label="Editor seats" />
          <NumberFieldGroup>
            <NumberFieldDecrement aria-label="Decrease seats" />
            <NumberFieldInput aria-label="Editor seats" />
            <NumberFieldIncrement aria-label="Increase seats" />
          </NumberFieldGroup>
        </NumberField>
        {cost ? (
          <p className="flex justify-between text-sm">
            Monthly estimate <strong>{amountText(cost, "USD")}</strong>
          </p>
        ) : (
          <FieldError>Choose between 3 and 99 seats.</FieldError>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={shared.onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!cost}>
            Save plan
          </Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export function UsageDialog({ seats, ...shared }: DialogProps & { seats: number }) {
  return (
    <DashboardDialog
      {...shared}
      title="Usage"
      description="Current use compared with this preview’s plan limits."
    >
      {usageRows(seats).map(({ label, value, limit }) => (
        <div key={label} className="grid min-w-0 gap-2">
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            <span>{label}</span>
            <span className="text-muted-foreground">
              {value.toLocaleString("en-US")} of {limit.toLocaleString("en-US")}
            </span>
          </div>
          <Progress aria-label={label} value={Math.round((100 * value) / limit)} />
        </div>
      ))}
      <DialogFooter>
        <Button type="button" onClick={shared.onClose}>
          Done
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}

export function DetailsDialog({
  details,
  save,
  ...shared
}: DialogProps & { details: BillingDetails; save: (next: BillingDetails) => void }) {
  const id = useId();
  const [draft, setDraft] = useState(details);
  const [attempted, setAttempted] = useState(false);
  const errors = billingIssues(draft);
  const labels = { email: "Billing contact", company: "Legal entity", region: "Region" };
  return (
    <DashboardDialog
      {...shared}
      title="Edit details"
      description="Use sample billing details. These changes stay in this preview and do not alter past invoices."
    >
      <form
        noValidate
        className="grid min-w-0 gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          setAttempted(true);
          const invalid = Object.entries(errors).find(([, issue]) => issue);
          if (invalid) {
            document.getElementById(id + invalid[0])?.focus();
            return;
          }
          save({
            email: draft.email.trim(),
            company: draft.company.trim(),
            region: draft.region.trim(),
          });
          shared.onClose();
        }}
      >
        {(Object.keys(labels) as (keyof BillingDetails)[]).map((field) => (
          <Field key={field} data-invalid={attempted && !!errors[field]}>
            <FieldLabel htmlFor={id + field}>{labels[field]}</FieldLabel>
            <Input
              id={id + field}
              aria-invalid={attempted && !!errors[field]}
              type={field === "email" ? "email" : "text"}
              autoComplete="off"
              value={draft[field]}
              maxLength={80}
              onChange={(event) => setDraft({ ...draft, [field]: event.currentTarget.value })}
            />
            {attempted && errors[field] && <FieldError>{errors[field]}</FieldError>}
          </Field>
        ))}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={shared.onClose}>
            Cancel
          </Button>
          <Button type="submit">Save changes</Button>
        </DialogFooter>
      </form>
    </DashboardDialog>
  );
}

export function InvoiceDialog({ receipt, ...shared }: DialogProps & { receipt: Receipt }) {
  return (
    <DashboardDialog
      {...shared}
      title={receipt.invoice}
      description="Growth plan · Local invoice preview"
    >
      <dl className="grid gap-3 text-sm">
        {Object.entries(receipt).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground capitalize">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={shared.onClose}>
          Done
        </Button>
        <Button type="button" onClick={() => exportDashboard(receipt.invoice, [receipt])}>
          <Download />
          Download CSV
        </Button>
      </DialogFooter>
    </DashboardDialog>
  );
}
