import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { DriveBillingSettings } from "@/templates/collaboration/drive-settings-billing";
import { DriveSettingsDialog } from "@/templates/collaboration/drive-settings-components";
import { getDrivePlan } from "@/templates/collaboration/drive-workspace-model";
import type { DriveSettingsModel } from "@/templates/collaboration/drive-settings-model";
import { reviewTeamBilling } from "./preferences-team-model";

const plans = [
  { ...getDrivePlan("team"), seats: 16 },
  { ...getDrivePlan("business"), seats: 24 },
  { ...getDrivePlan("business"), name: "Business Plus", seats: 40, monthlyPrice: 229 },
] as const;

const fieldSelectors = {
  billingOwner: "#drive-billing-owner",
  approverIds: 'input[aria-label="Invoice approvers"]',
  invoiceEmail: "#drive-billing-email",
  costCenter: "#drive-billing-cost-center",
};

export function TeamBilling({ model }: { model: DriveSettingsModel }) {
  const [plan, setPlan] = useState<(typeof plans)[number]>(plans[1]);
  const [pricing, setPricing] = useState<HTMLElement | null>(null);
  const [message, setMessage] = useState("");
  const [issue, setIssue] = useState("");
  const saveBilling: DriveSettingsModel["saveBilling"] = (input) => {
    const { value, errors } = reviewTeamBilling(input, model.members);
    const first = Object.keys(errors)[0] as keyof typeof errors | undefined;
    if (first) {
      setIssue(errors[first]!);
      setMessage("");
      document.querySelector<HTMLElement>(fieldSelectors[first])?.focus();
      return;
    }
    setIssue("");
    model.saveBilling({
      ...value,
      plan: plan.name,
      seatSelection: value.seatSelection ?? plan.seats,
    });
    setMessage("Billing updated for " + value.invoiceEmail + " in this preview.");
  };
  return (
    <>
      {issue && (
        <p className="text-sm font-medium text-destructive" role="alert">
          {issue}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {message}
        </p>
      )}
      <DriveBillingSettings
        model={{ ...model, saveBilling }}
        pricingHref={window.location.href}
        onPricing={() => setPricing(document.activeElement as HTMLElement | null)}
        currentPlan={plan}
        updateLabel="Update billing"
        reviewDescription="Review billing roles and approvers before renewal."
      />
      {pricing && (
        <DriveSettingsDialog
          title="Workspace plans"
          description="Compare capacities and monthly prices. Switching in this preview only updates the local estimate."
          onClose={() => setPricing(null)}
          returnFocus={pricing}
        >
          {plans.map((option) => (
            <Item key={option.name} variant="outline">
              <ItemContent>
                <ItemTitle>{option.name}</ItemTitle>
                <ItemDescription>
                  {option.seats} seats · {"$"}
                  {option.monthlyPrice} per month
                </ItemDescription>
              </ItemContent>
              {option.name === plan.name ? (
                <Badge variant="success-light">Current</Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPlan(option);
                    model.resetBillingCapacity();
                    setMessage(option.name + " plan selected for this preview.");
                    setPricing(null);
                  }}
                >
                  Choose {option.name}
                </Button>
              )}
            </Item>
          ))}
        </DriveSettingsDialog>
      )}
    </>
  );
}
