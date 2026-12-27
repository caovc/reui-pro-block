// ReUI c-alert-1, c-card-1, c-item-1 and c-table-1 composed with the
// existing profile return view, invoice helpers and local CSV exporter.
import { useState } from "react";
import {
  CircleDollarSign,
  CreditCard,
  Download,
  FileText,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import {
  Table,
  TableHead,
  TableHeader,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { exportDashboard } from "./dash-shared-csv";
import {
  DetailsDialog,
  InvoiceDialog,
  PaymentDialog,
  PlanDialog,
  UsageDialog,
} from "./preferences-billing-dialog";
import {
  demoCard,
  editorRate,
  history,
  initialBilling,
  renewalDay,
  usageRows,
  type BillingDetails,
  type Receipt,
} from "./preferences-billing-model";
import { PreferenceHeading, ProfileHeader } from "./preferences-digest-header";
import { ProfileReturn } from "./preferences-return";
import { Hint } from "./wizard-billing-fields";
import { amountText } from "./wizard-invoice-model";

type Action = "card" | "plan" | "usage" | "edit";
type Panel = { anchor: HTMLElement } & (
  | { action: Action }
  | { action: "invoice"; receipt: Receipt }
);
type OpenPanel = (next: Panel) => void;

function Plan({ linked, seats, open }: { linked: boolean; seats: number; open: OpenPanel }) {
  const icons = [Users, FileText, CircleDollarSign];
  const facts = [
    ["Renewal date", renewalDay],
    ["Renewal status", linked ? "Card added" : "Card required"],
    ["Billing owner", "Jordan Ellis"],
  ];
  return (
    <section className="grid min-w-0 gap-4">
      <PreferenceHeading
        className="mb-1"
        title="Plan"
        description="Current subscription and core usage."
      />
      <Card className="gap-5 pt-5">
        <CardContent className="grid gap-6 px-5 sm:grid-cols-[1fr_12rem] sm:px-6">
          <div className="flex min-w-0 items-start gap-4">
            <IconTile variant="elevated" className="size-[42px]">
              <CreditCard />
            </IconTile>
            <div className="grid max-w-sm content-start gap-1.5">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-medium">Growth</h3>
                <Badge size="sm" variant="warning-light">
                  Trial
                </Badge>
              </div>
              <p className="text-muted-foreground">
                <span className="font-medium text-foreground">{amountText(editorRate, "USD")}</span>{" "}
                per editor / month
              </p>
              <p className="leading-6 text-muted-foreground">
                Growth keeps audit history, automations, and workspace permissions on one monthly
                plan.
              </p>
            </div>
          </div>
          <dl className="grid gap-4">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  {label}
                </dt>
                <dd className="mt-0.5 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
        <CardFooter className="flex-col items-start justify-between gap-2 px-5 py-3 text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          {linked
            ? "A demo card is ready for renewal."
            : "Renewal stays paused until a company card is added."}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-foreground"
            onClick={(event) => open({ action: "plan", anchor: event.currentTarget })}
          >
            Manage plan
          </Button>
        </CardFooter>
      </Card>
      <Card className="gap-0 py-0">
        <CardContent className="grid px-0 sm:grid-cols-3 sm:divide-x">
          {usageRows(seats).map(({ label, description, value, limit }, index) => {
            const Icon = icons[index];
            return (
              <div key={label} className="grid min-w-0 gap-4 px-5 py-5 sm:px-6">
                <div className="flex items-center gap-3">
                  <IconTile variant="elevated" size="sm" className="[--icon-tile-size:2.25rem]">
                    <Icon />
                  </IconTile>
                  <div>
                    <h3 className="font-medium">{label}</h3>
                    <p className="text-muted-foreground">{description}</p>
                  </div>
                </div>
                <strong className="text-lg font-semibold">
                  {index === 0 ? value + " of " + limit : value.toLocaleString("en-US")}
                </strong>
              </div>
            );
          })}
        </CardContent>
        <CardFooter className="flex-col items-start justify-between gap-2 px-5 py-3 text-muted-foreground sm:flex-row sm:items-center sm:px-6">
          Usage counters reset on {renewalDay} with the next billing cycle.
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-foreground"
            onClick={(event) => open({ action: "usage", anchor: event.currentTarget })}
          >
            View usage
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

function BillingRows({
  details,
  linked,
  open,
}: {
  details: BillingDetails;
  linked: boolean;
  open: OpenPanel;
}) {
  const rows = [
    {
      label: "Billing contact",
      detail: "Receives invoices and renewal notices.",
      value: details.email,
      hint: "Use a shared finance inbox so billing messages do not depend on one person.",
    },
    { label: "Legal entity", detail: "Shown on invoices and receipts.", value: details.company },
    {
      label: "Region",
      detail: "Used for tax and invoice formatting.",
      value: details.region,
      hint: "Use the business address for invoice tax formatting.",
    },
    {
      label: "Payment method",
      detail: "Required before the trial renews.",
      value: linked ? demoCard.detail : "No company card added",
      hint: "A company card is needed for automatic renewal.",
      missing: !linked,
    },
  ];
  return (
    <section className="grid min-w-0 gap-5">
      <PreferenceHeading
        className="max-sm:flex-col max-sm:items-start max-sm:gap-3"
        title="Billing Details"
        description="Invoice contact and payment readiness."
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(event) => open({ action: "edit", anchor: event.currentTarget })}
          >
            <Pencil />
            Edit details
          </Button>
        }
      />
      <Card className="py-0">
        <ItemGroup className="gap-0 divide-y">
          {rows.map((row) => (
            <Item
              role="listitem"
              key={row.label}
              className="flex-col items-start justify-between gap-4 rounded-none border-0 px-5 py-4 sm:flex-row"
            >
              <ItemContent className="min-w-0 gap-1">
                <ItemTitle className="line-clamp-none flex-wrap overflow-visible">
                  {row.label}
                  {row.missing && <Badge variant="warning-light">Action required</Badge>}
                  {row.hint && <Hint name={row.label + " details"} detail={row.hint} />}
                </ItemTitle>
                <ItemDescription className="line-clamp-none leading-5">
                  {row.detail}
                </ItemDescription>
              </ItemContent>
              <p
                className={cn(
                  "max-w-full font-medium wrap-anywhere sm:max-w-[45%] sm:text-end",
                  row.missing && "font-normal text-muted-foreground",
                )}
              >
                {row.value}
              </p>
            </Item>
          ))}
        </ItemGroup>
      </Card>
    </section>
  );
}

function InvoiceHistory({ open }: { open: OpenPanel }) {
  return (
    <section className="grid min-w-0 gap-5">
      <PreferenceHeading
        className="max-sm:flex-col max-sm:items-start max-sm:gap-3"
        title="Invoice History"
        description="Recent invoices."
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => exportDashboard("billing-invoices", history)}
          >
            <Download />
            Download all
          </Button>
        }
      />
      <Card className="min-w-0 py-0">
        <Table aria-label="Invoice History" className="min-w-[42rem]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[22%]">Invoice</TableHead>
              <TableHead className="w-[22%]">Period</TableHead>
              <TableHead className="w-[18%]">Date</TableHead>
              <TableHead>Total</TableHead>
              <TableHead className="text-end">Status</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Download</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {history.map((receipt) => (
              <TableRow key={receipt.invoice}>
                <TableCell>
                  <Button
                    type="button"
                    variant="link"
                    className="h-7 px-0"
                    onClick={(event) =>
                      open({ action: "invoice", receipt, anchor: event.currentTarget })
                    }
                  >
                    {receipt.invoice}
                  </Button>
                </TableCell>
                <TableCell className="text-muted-foreground">{receipt.period}</TableCell>
                <TableCell className="text-muted-foreground">{receipt.date}</TableCell>
                <TableCell className="font-semibold">{receipt.total}</TableCell>
                <TableCell className="text-end">
                  <Badge variant={receipt.status === "Paid" ? "success-light" : "warning-light"}>
                    {receipt.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-end">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    aria-label={"Download " + receipt.invoice}
                    onClick={() => exportDashboard(receipt.invoice, [receipt])}
                  >
                    <Download />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  );
}

export default function BillingSettings({ block }: BlockProps) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [linked, setLinked] = useState(false);
  const [seats, setSeats] = useState(5);
  const [details, setDetails] = useState(initialBilling);
  const shared = { returnTo: panel?.anchor ?? null, onClose: () => setPanel(null) };
  const Shield = linked ? ShieldCheck : ShieldAlert;
  return (
    <ProfileReturn label="Return to billing">
      {(openProfile) => (
        <TooltipProvider>
          <section aria-label={block.name} className="reui-reference w-full p-4 sm:py-12">
            <div className="mx-auto flex max-w-3xl flex-col gap-10">
              <ProfileHeader
                title="Billing"
                description="Review the current plan, billing contact, and recent invoices."
                backLabel="Back to profile"
                onBack={openProfile}
              />
              <Alert variant={linked ? "success" : "destructive"}>
                <Shield />
                <AlertTitle>{linked ? "Company card added." : "Renewal is blocked."}</AlertTitle>
                <AlertDescription>
                  {linked
                    ? "This demo card updates your local preview only."
                    : "No company card is saved. Add one before " +
                      renewalDay +
                      " so renewal, seat changes, and receipt delivery can continue normally."}
                </AlertDescription>
                <AlertAction>
                  <Button
                    type="button"
                    className="h-7.5"
                    onClick={(event) => setPanel({ action: "card", anchor: event.currentTarget })}
                  >
                    {linked ? "Remove company card" : "Add company card"}
                  </Button>
                </AlertAction>
              </Alert>
              <Plan linked={linked} seats={seats} open={setPanel} />
              <BillingRows details={details} linked={linked} open={setPanel} />
              <InvoiceHistory open={setPanel} />
            </div>
            {panel?.action === "card" && (
              <PaymentDialog linked={linked} change={setLinked} {...shared} />
            )}
            {panel?.action === "plan" && <PlanDialog seats={seats} change={setSeats} {...shared} />}
            {panel?.action === "usage" && <UsageDialog seats={seats} {...shared} />}
            {panel?.action === "edit" && (
              <DetailsDialog details={details} save={setDetails} {...shared} />
            )}
            {panel?.action === "invoice" && <InvoiceDialog receipt={panel.receipt} {...shared} />}
          </section>
        </TooltipProvider>
      )}
    </ProfileReturn>
  );
}
