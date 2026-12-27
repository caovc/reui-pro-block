import { LayoutGrid } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { Highlights, StartBuilding } from "./explainer-adoption";
import { Docs, Registry } from "./explainer-resources";
import "./explainer-matrix.css";

const steps = [
  [
    "Set Up Bricklane",
    "Choose a component library and a theme. Check that the sample uses the same versions as your project.",
  ],
  [
    "Find Components",
    "Browse the registry for the layout, controls and icons you need to complete one task.",
  ],
  [
    "Add the Files",
    "Open the source tab and check the package list. Keep the shared styles with your local copy.",
  ],
  [
    "Customize",
    "Replace the example data, update the labels and match the colors to your own product.",
  ],
  [
    "Review and Ship",
    "Check each action with a keyboard, try a phone layout and fix any missing states before launch.",
  ],
];

export default function SetupGuide({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <div className="mx-auto grid max-w-7xl gap-8">
        <header className="grid gap-6 @5xl:grid-cols-[1fr_24rem] @5xl:items-end">
          <div className="grid gap-4">
            <StartBuilding />
            <h2 className="text-3xl font-semibold @3xl:text-4xl">Five Steps to Launch</h2>
            <p className="max-w-[38rem] text-muted-foreground">
              Pick an example, add the files to your project and connect your data before you
              publish your first screen.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Registry
                trigger={
                  <Button size="lg" className="bg-amber-300 text-amber-950 hover:bg-amber-400">
                    <LayoutGrid data-icon="inline-start" />
                    Browse Registry
                  </Button>
                }
              />
              <Docs />
            </div>
          </div>
          <Highlights framed />
        </header>
        <ol aria-label="Launch steps" className="grid gap-6 @2xl:grid-cols-3 @6xl:grid-cols-5">
          {steps.map(([title, detail], index) => (
            <li key={title}>
              <Card className="explainer-green relative h-full gap-4 rounded-2xl p-5 ring-emerald-600 before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(ellipse_at_0%_0%,#bef26412,transparent_65%)]">
                <IconTile
                  variant="frame"
                  className="border-black/10 bg-black/10 text-lg font-medium text-white after:border-white/10 after:bg-emerald-800"
                >
                  {index + 1}
                </IconTile>
                <h3 className="text-base font-medium">{title}</h3>
                <p className="text-emerald-50/80">{detail}</p>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
