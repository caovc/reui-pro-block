import type { BlockMeta } from "@/data/types";

const entries = {
  "settings-1": "preferences-import",
  "settings-2": "preferences-privacy",
  "settings-3": "preferences-general",
  "settings-4": "preferences-connections",
  "settings-6": "preferences-events",
  "settings-7": "preferences-account",
  "settings-8": "preferences-webhooks",
  "settings-9": "preferences-display",
  "settings-10": "preferences-security",
  "settings-11": "preferences-channels",
  "settings-12": "preferences-delivery",
  "settings-13": "preferences-gallery",
  "settings-14": "preferences-integrations",
  "settings-15": "preferences-workspace",
  "settings-16": "preferences-apps",
  "profile-1": "preferences-team",
  "profile-3": "preferences-personal",
  "profile-5": "preferences-digest",
  "profile-8": "preferences-billing",
  "profile-9": "preferences-hub",
  "profile-10": "preferences-keys",
} as const;
export type PreferenceModule = (typeof entries)[keyof typeof entries];

export function preferencesModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
