import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { preferencesModule, type PreferenceModule } from "./preferences-entries";
import PreferencesImport from "./preferences-import";
import PreferencesPrivacy from "./preferences-privacy";
import PreferencesGeneral from "./preferences-general";
import PreferencesConnections from "./preferences-connections";
import PreferencesEvents from "./preferences-events";
import PreferencesAccount from "./preferences-account";
import PreferencesWebhooks from "./preferences-webhooks";
import PreferencesDisplay from "./preferences-display";
import PreferencesSecurity from "./preferences-security";
import PreferencesChannels from "./preferences-channels";
import PreferencesDelivery from "./preferences-delivery";
import PreferencesGallery from "./preferences-gallery";
import PreferencesIntegrations from "./preferences-integrations";
import PreferencesWorkspace from "./preferences-workspace";
import PreferencesApps from "./preferences-apps";
import PreferencesTeam from "./preferences-team";
import PreferencesPersonal from "./preferences-personal";
import PreferencesDigest from "./preferences-digest";
import PreferencesBilling from "./preferences-billing";
import PreferencesHub from "./preferences-hub";
import PreferencesKeys from "./preferences-keys";

const views = {
  "preferences-import": PreferencesImport,
  "preferences-privacy": PreferencesPrivacy,
  "preferences-general": PreferencesGeneral,
  "preferences-connections": PreferencesConnections,
  "preferences-events": PreferencesEvents,
  "preferences-account": PreferencesAccount,
  "preferences-webhooks": PreferencesWebhooks,
  "preferences-display": PreferencesDisplay,
  "preferences-security": PreferencesSecurity,
  "preferences-channels": PreferencesChannels,
  "preferences-delivery": PreferencesDelivery,
  "preferences-gallery": PreferencesGallery,
  "preferences-integrations": PreferencesIntegrations,
  "preferences-workspace": PreferencesWorkspace,
  "preferences-apps": PreferencesApps,
  "preferences-team": PreferencesTeam,
  "preferences-personal": PreferencesPersonal,
  "preferences-digest": PreferencesDigest,
  "preferences-billing": PreferencesBilling,
  "preferences-hub": PreferencesHub,
  "preferences-keys": PreferencesKeys,
} satisfies Record<PreferenceModule, ComponentType<BlockProps>>;

export default function PreferenceBlock({ block }: BlockProps) {
  const name = preferencesModule(block);
  if (!name) throw new Error("Unknown preference block " + block.id);
  const View = views[name];
  return (
    <div data-preference={block.id}>
      <View key={block.id} block={block} />
    </div>
  );
}
