import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { marketingModule, type MarketingModule } from "./marketing-entries";
import JournalIndex from "./journal-index";
import JournalCovers from "./journal-covers";
import JournalSlider from "./journal-slider";
import JournalNews from "./journal-news";
import JournalFeature from "./journal-feature";
import JournalNext from "./journal-next";
import ExplainerTracks from "./explainer-tracks";
import ExplainerMatrix from "./explainer-matrix";
import ExplainerManual from "./explainer-manual";
import ExplainerSteps from "./explainer-steps";
import ExplainerTiles from "./explainer-tiles";
import ExplainerGuide from "./explainer-guide";
import ExplainerTour from "./explainer-tour";
import ExplainerWorkspace from "./explainer-workspace";
import CalloutNewsletter from "./callout-newsletter";
import CalloutFeatures from "./callout-features";
import CalloutBrief from "./callout-brief";
import CalloutProof from "./callout-proof";
import CalloutAurora from "./callout-aurora";
import CalloutStreams from "./callout-streams";
import CalloutAgency from "./callout-agency";
import CalloutEarth from "./callout-earth";
import InviteSpace from "./invite-space";
import InviteHandoff from "./invite-handoff";
import InviteTower from "./invite-tower";
import InviteMars from "./invite-mars";
import InviteTools from "./invite-tools";
import InviteUpdates from "./invite-updates";
import InviteChecklist from "./invite-checklist";
import InviteContact from "./invite-contact";
import InviteRating from "./invite-rating";
import LaunchUsage from "./launch-usage";
import LaunchRevenue from "./launch-revenue";
import LaunchBlocks from "./launch-blocks";
import LaunchPeople from "./launch-people";
import LaunchIntegrations from "./launch-integrations";
import LaunchSecurity from "./launch-security";
import LaunchCrew from "./launch-crew";
import LaunchWaitlist from "./launch-waitlist";
import SpotlightRegistry from "./spotlight-registry";
import SpotlightEditor from "./spotlight-editor";
import SpotlightFeatures from "./spotlight-features";
import SpotlightBrands from "./spotlight-brands";
import MakerCommunity from "./maker-community";
import MakerSplit from "./maker-split";
import MakerFeatures from "./maker-features";
import MakerShipping from "./maker-shipping";

const views: Record<MarketingModule, ComponentType<BlockProps>> = {
  "journal-index": JournalIndex,
  "journal-covers": JournalCovers,
  "journal-slider": JournalSlider,
  "journal-news": JournalNews,
  "journal-feature": JournalFeature,
  "journal-next": JournalNext,
  "explainer-tracks": ExplainerTracks,
  "explainer-matrix": ExplainerMatrix,
  "explainer-manual": ExplainerManual,
  "explainer-steps": ExplainerSteps,
  "explainer-tiles": ExplainerTiles,
  "explainer-guide": ExplainerGuide,
  "explainer-tour": ExplainerTour,
  "explainer-workspace": ExplainerWorkspace,
  "callout-newsletter": CalloutNewsletter,
  "callout-features": CalloutFeatures,
  "callout-brief": CalloutBrief,
  "callout-proof": CalloutProof,
  "callout-aurora": CalloutAurora,
  "callout-streams": CalloutStreams,
  "callout-agency": CalloutAgency,
  "callout-earth": CalloutEarth,
  "invite-space": InviteSpace,
  "invite-handoff": InviteHandoff,
  "invite-tower": InviteTower,
  "invite-mars": InviteMars,
  "invite-tools": InviteTools,
  "invite-updates": InviteUpdates,
  "invite-checklist": InviteChecklist,
  "invite-contact": InviteContact,
  "invite-rating": InviteRating,
  "launch-usage": LaunchUsage,
  "launch-revenue": LaunchRevenue,
  "launch-blocks": LaunchBlocks,
  "launch-people": LaunchPeople,
  "launch-integrations": LaunchIntegrations,
  "launch-security": LaunchSecurity,
  "launch-crew": LaunchCrew,
  "launch-waitlist": LaunchWaitlist,
  "spotlight-registry": SpotlightRegistry,
  "spotlight-editor": SpotlightEditor,
  "spotlight-features": SpotlightFeatures,
  "spotlight-brands": SpotlightBrands,
  "maker-community": MakerCommunity,
  "maker-split": MakerSplit,
  "maker-features": MakerFeatures,
  "maker-shipping": MakerShipping,
};

export default function MarketingBlock({ block }: BlockProps) {
  const entry = marketingModule(block);
  if (!entry) throw new Error("Unsupported marketing example " + block.id);
  const View = views[entry];
  return (
    <div data-marketing={block.id}>
      <View key={block.id} block={block} />
    </div>
  );
}
