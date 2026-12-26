import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { formFlowModule, type FlowModule } from "./form-flow-entries";
import WizardBilling from "./wizard-billing";
import WizardVendor from "./wizard-vendor";
import WizardInvoice from "./wizard-invoice";
import WizardUpgrade from "./wizard-upgrade";
import WizardInvites from "./wizard-invites";
import WizardProduct from "./wizard-product";
import WizardTransfer from "./wizard-transfer";
import OnboardingShowcase from "./onboarding-showcase";
import OnboardingSidebar from "./onboarding-sidebar";
import OnboardingProgress from "./onboarding-progress";
import OnboardingModal from "./onboarding-modal";
import OnboardingAgent from "./onboarding-agent";
import OnboardingTerminal from "./onboarding-terminal";

const flows = {
  "wizard-billing": WizardBilling,
  "wizard-vendor": WizardVendor,
  "wizard-invoice": WizardInvoice,
  "wizard-upgrade": WizardUpgrade,
  "wizard-invites": WizardInvites,
  "wizard-product": WizardProduct,
  "wizard-transfer": WizardTransfer,
  "onboarding-showcase": OnboardingShowcase,
  "onboarding-sidebar": OnboardingSidebar,
  "onboarding-progress": OnboardingProgress,
  "onboarding-modal": OnboardingModal,
  "onboarding-agent": OnboardingAgent,
  "onboarding-terminal": OnboardingTerminal,
} satisfies Record<FlowModule, ComponentType<BlockProps>>;

export default function FormFlow({ block }: BlockProps) {
  const name = formFlowModule(block);
  if (!name) throw new Error("Unknown setup flow " + block.id);
  const View = flows[name];
  return <View key={block.id} block={block} />;
}
