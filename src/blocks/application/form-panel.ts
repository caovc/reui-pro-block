import type { BlockMeta } from "@/data/types";

export function specializedFormPanel({ id, category, name }: BlockMeta) {
  if (
    category === "sheet" &&
    /Cron|Deploy|Rollout|Firewall|SLO|Error Budget|Data|Connection|Audit/.test(name)
  ) {
    return "technical";
  }
  switch (id) {
    case "profile-2":
      return "account-admin";
    case "profile-4":
      return "account";
    case "profile-6":
      return "account-referrals";
    case "profile-7":
      return "account-capture";
    case "settings-5":
      return "account-capabilities";
  }
}
