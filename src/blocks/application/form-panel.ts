import type { BlockMeta } from "@/data/types";

export function specializedFormPanel({ id }: BlockMeta) {
  switch (id) {
    case "sheet-12":
    case "sheet-13":
      return "technical-cron";
    case "sheet-14":
      return "technical-audit";
    case "sheet-15":
    case "sheet-16":
      return "technical-deploy";
    case "sheet-17":
    case "sheet-18":
    case "sheet-19":
      return "technical-firewall";
    case "sheet-20":
    case "sheet-21":
      return "technical-slo";
    case "sheet-22":
    case "sheet-23":
    case "sheet-24":
      return "technical-data";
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
