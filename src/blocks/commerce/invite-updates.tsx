import { CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import earth from "./assets/invite/2k_earth_nightmap.jpg";
import { CalloutGlobe } from "./callout-globe";
import { InvitePanel } from "./invite-panel";
import { Signup } from "./callout-signup";

export default function ReleaseUpdates({ block }: BlockProps) {
  return (
    <InvitePanel
      label={block.name}
      className="bg-black bg-[radial-gradient(ellipse_at_left_top,#00141c,transparent_65%)]"
    >
      <div
        aria-hidden="true"
        className="invite-motion invite-glow absolute rounded-full bg-sky-500/30 blur-3xl"
      />
      <CalloutGlobe
        kind="earth"
        texture={earth}
        period={96}
        longitude={104}
        className="invite-updates absolute shadow-[0_0_54px_#196f995c]"
      />
      <CardContent className="invite-scene p-6 pb-41">
        <div className="relative flex max-w-md flex-col gap-7">
          <h2 className="text-3xl font-semibold lg:text-4xl">Stay Updated</h2>
          <p className="text-white/70">
            New blocks, catalog updates and an occasional teardown in one short email, sent when we
            have something worth sharing.
          </p>
          <Signup release />
        </div>
      </CardContent>
    </InvitePanel>
  );
}
