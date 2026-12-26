import type { BlockMeta } from "@/data/types";

const entries = {
  "wizard-1": "wizard-billing",
  "wizard-2": "wizard-vendor",
  "wizard-3": "wizard-invoice",
  "wizard-4": "wizard-upgrade",
  "wizard-5": "wizard-invites",
  "wizard-6": "wizard-product",
  "wizard-7": "wizard-transfer",
  "onboarding-1": "onboarding-showcase",
  "onboarding-2": "onboarding-sidebar",
  "onboarding-3": "onboarding-sidebar",
  "onboarding-4": "onboarding-progress",
  "onboarding-5": "onboarding-modal",
  "onboarding-6": "onboarding-agent",
  "onboarding-7": "onboarding-showcase",
  "onboarding-8": "onboarding-terminal",
  "onboarding-9": "onboarding-showcase",
} as const;
export type FlowModule = (typeof entries)[keyof typeof entries];

export function formFlowModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
