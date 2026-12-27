import type { BlockProps } from "@/data/types";
import MailboxAccounts from "./account";
import AccountAdmin from "./account-admin";
import AccountCapabilities from "./account-capabilities";
import AccountCapture from "./account-capture";
import AccountReferrals from "./account-referrals";
import { specializedFormPanel } from "./form-panel";
import PreferenceBlock from "./preferences";
import { ProfileReturn } from "./preferences-return";

export function SettingsBlock({ block }: BlockProps) {
  switch (specializedFormPanel(block)) {
    case "account":
      return (
        <ProfileReturn label="Return to inboxes">
          {(openProfile) => <MailboxAccounts onBackToProfile={openProfile} />}
        </ProfileReturn>
      );
    case "account-admin":
      return <AccountAdmin />;
    case "account-capabilities":
      return <AccountCapabilities />;
    case "account-capture":
      return <AccountCapture />;
    case "account-referrals":
      return (
        <ProfileReturn label="Return to rewards">
          {(openProfile) => <AccountReferrals onBackToProfile={openProfile} />}
        </ProfileReturn>
      );
    default:
      return <PreferenceBlock block={block} />;
  }
}
