import { CircleCheck } from "lucide-react";
import { CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import mars from "./assets/invite/2k_mars.jpg";
import { CalloutGlobe } from "./callout-globe";
import { InvitePanel } from "./invite-panel";
import { BuilderPitch } from "./invite-pitch";

const proofs = ["Live integrations", "Agent ready", "Open standards"];

export default function ProofPoints({ block }: BlockProps) {
  return (
    <InvitePanel
      label={block.name}
      className="bg-[#1c184b] bg-[radial-gradient(ellipse_at_left_top,#1e255f,transparent_75%)]"
    >
      <CalloutGlobe
        kind="mars"
        texture={mars}
        period={155}
        longitude={-15}
        latitude={17}
        className="invite-mars absolute shadow-[0_0_64px_#fa845344]"
      />
      <CardContent className="invite-scene px-6 pt-8 pb-41">
        <BuilderPitch>
          <ul aria-label="Included capabilities" className="flex flex-wrap gap-x-5 gap-y-2">
            {proofs.map((proof, index) => (
              <li key={proof} className="flex items-center gap-1.5">
                <span aria-hidden="true" className="relative">
                  <span
                    className="invite-motion invite-pulse absolute inset-0 rounded-full border border-indigo-300"
                    style={{ animationDelay: index * 1.8 + "s" }}
                  />
                  <CircleCheck className="size-4 text-indigo-400" />
                </span>
                {proof}
              </li>
            ))}
          </ul>
        </BuilderPitch>
      </CardContent>
    </InvitePanel>
  );
}
