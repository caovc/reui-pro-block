import {
  driveMembersInitial,
  type DriveWorkspaceDetails,
  type DriveSettingsMember,
  type DriveBillingSetup,
} from "../../templates/collaboration/drive-settings-data.ts";
import { validHostLabel } from "./preferences-workspace-model.ts";
import { reviewAddress } from "./editor-member-model.ts";

export const landingViews = [
  ["Priority inbox", "New assignments and mentions"],
  ["Pipeline board", "Work grouped by project phase"],
  ["Team calendar", "Upcoming milestones and handoffs"],
] as const;

export const teamPreviewMembers = driveMembersInitial.filter(({ id }) =>
  ["alex-rivera", "elijah-morgan", "kenji-tan", "leo-grant", "mira-stone", "priya-patel"].includes(
    id,
  ),
);
export function reviewWorkspace(input: DriveWorkspaceDetails) {
  const value = {
    workspaceName: input.workspaceName.trim(),
    subdomain: input.subdomain.toLowerCase().trim(),
    supportEmail: input.supportEmail.trim().toLowerCase(),
  };
  const errors: Partial<Record<keyof DriveWorkspaceDetails, string>> = {};
  if (!value.workspaceName) errors.workspaceName = "Enter a workspace name.";
  if (!validHostLabel(value.subdomain))
    errors.subdomain = "Use 1–63 letters, numbers or internal hyphens.";
  const issue = reviewAddress(value.supportEmail).error;
  if (issue) errors.supportEmail = issue;
  return { value, errors };
}

export function reviewTeamBilling(input: DriveBillingSetup, members: DriveSettingsMember[]) {
  const value = {
    ...input,
    billingOwner: input.billingOwner.trim().toLowerCase(),
    invoiceEmail: input.invoiceEmail.trim().toLowerCase(),
    costCenter: input.costCenter.trim(),
    approverIds: input.approverIds.filter((id) => members.some((member) => member.id === id)),
  };
  const errors: Partial<
    Record<"billingOwner" | "approverIds" | "invoiceEmail" | "costCenter", string>
  > = {};
  if (reviewAddress(value.billingOwner).error)
    errors.billingOwner = "Enter a valid billing owner email.";
  if (value.approverIds.length === 0)
    errors.approverIds = "Pick at least one current member to approve invoices.";
  if (reviewAddress(value.invoiceEmail).error) errors.invoiceEmail = "Enter a valid invoice email.";
  if (!value.costCenter) errors.costCenter = "Enter a cost center.";
  return { value, errors };
}
