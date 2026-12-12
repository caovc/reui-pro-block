import type { BlockMeta } from "@/data/types";

export function specializedFormPanel({ category, name }: BlockMeta) {
  if (
    category === "sheet" &&
    /Cron|Deploy|Rollout|Firewall|SLO|Error Budget|Data|Connection|Audit/.test(name)
  ) {
    return "technical";
  }
  if (
    (category === "profile" || category === "settings") &&
    /Admin Permissions|Role Capabilities|Mailbox Accounts|Referral Rewards|Meeting Capture/.test(
      name,
    )
  ) {
    return "account";
  }
}
