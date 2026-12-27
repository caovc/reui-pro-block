import { Check } from "lucide-react";
import { CardContent } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { InvitePanel } from "./invite-panel";
import { BuilderActions } from "./invite-pitch";

const outcomes = [
  "Ship polished pages without rebuilding",
  "Connect AI agents with MCP tools",
  "Keep keyboard access consistent across screens and workflows",
  "Reuse design tokens as your product grows",
];

export default function OutcomeChecklist({ block }: BlockProps) {
  return (
    <InvitePanel
      label={block.name}
      className="bg-[#004e3c] bg-[radial-gradient(ellipse_at_top_left,#80bd211f,transparent_50%),radial-gradient(ellipse_at_bottom_right,#8aca1b20,transparent_45%)]"
    >
      <CardContent className="invite-checklist relative grid items-center gap-8 px-6 py-10">
        <div className="flex max-w-xl flex-col gap-6">
          <h2 className="text-3xl font-semibold tracking-tight">
            Build Production-Ready Interfaces with Bricklane
          </h2>
          <p className="text-base text-white/70">
            Start with flexible Bricklane blocks, AI tools and accessible components you can adapt
            to your product.
          </p>
          <BuilderActions accent="bg-amber-300 text-amber-950 hover:bg-amber-200" />
        </div>
        <ul aria-label="What you can build" className="flex flex-col gap-5">
          {outcomes.map((text) => (
            <li key={text} className="flex items-start gap-1">
              <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {text}
            </li>
          ))}
        </ul>
      </CardContent>
    </InvitePanel>
  );
}
