import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { CapabilityLabel, ComparisonIntro, ManualCost } from "./explainer-capabilities";
import { capabilities } from "./explainer-comparison-data";
import "./explainer-matrix.css";

const comparisons = capabilities.slice(0, 7);

export default function ToolOrManual({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <ComparisonIntro />
      <div className="mx-auto grid max-w-3xl gap-y-8 text-sm @3xl:grid-cols-2 @3xl:gap-0">
        <TooltipProvider>
          <section className="explainer-green grid rounded-2xl shadow-2xl @3xl:row-span-8 @3xl:grid-rows-subgrid">
            <h3 className="px-4 pt-6 pb-4 text-center text-lg font-medium">Bricklane Approach</h3>
            <ul
              aria-label="Bricklane approach"
              className="grid @3xl:row-span-7 @3xl:grid-rows-subgrid"
            >
              {comparisons.map((feature) => (
                <li
                  key={feature.name}
                  className="flex min-h-[67px] items-center border-t border-white/10 px-6 py-4 last:pb-6"
                >
                  <CapabilityLabel feature={feature} compact />
                </li>
              ))}
            </ul>
          </section>
        </TooltipProvider>
        <section className="grid @3xl:row-span-8 @3xl:grid-rows-subgrid">
          <h3 className="px-4 pt-6 pb-4 text-center text-lg font-medium">Prompt-Only Approach</h3>
          <ul
            aria-label="Prompt-only approach"
            className="grid @3xl:row-span-7 @3xl:grid-rows-subgrid"
          >
            {comparisons.map((feature) => (
              <li
                key={feature.name}
                className="flex min-h-[67px] items-center border-t px-6 py-4 last:pb-6 @xs:px-10 @3xl:px-12"
              >
                <ManualCost>{feature.shortManual}</ManualCost>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
