import { Card } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { StartBuilding } from "./explainer-adoption";
import { NumberedStep } from "./explainer-numbered";
import { ReadingLinks } from "./explainer-resources";

const steps = [
  ["Browse the Registry", "Explore working examples, individual controls and complete screens."],
  [
    "Check the Install Steps",
    "Review the package files and add the dependencies for your project.",
  ],
  ["Adapt the Example", "Connect your records, adjust the theme and test each action."],
];

export default function AdoptionSteps({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <Card className="mx-auto w-full max-w-7xl gap-0 rounded-2xl py-0">
        <header className="grid gap-4 p-6">
          <StartBuilding outline />
          <h2 className="text-3xl font-semibold @3xl:text-4xl">From Sketch to Screen</h2>
          <div className="flex flex-col gap-8 @5xl:flex-row @5xl:items-end @5xl:justify-between">
            <p className="max-w-2xl text-base text-muted-foreground">
              Find a layout in the Bricklane registry, bring the files into your project and adjust
              the controls to fit the way your team works.
            </p>
            <ReadingLinks />
          </div>
        </header>
        <ol
          aria-label="Setup steps"
          className="grid gap-px border-t bg-border *:bg-card @4xl:grid-cols-3"
        >
          {steps.map(([title, detail], index) => (
            <NumberedStep key={title} step={index + 1} title={title} detail={detail} />
          ))}
        </ol>
      </Card>
    </section>
  );
}
