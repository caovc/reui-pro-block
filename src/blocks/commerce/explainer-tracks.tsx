import { CalendarCheck, CalendarOff } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { NumberedStep } from "./explainer-numbered";
import { ReadingLinks, WorkflowHelp } from "./explainer-resources";

const prompting = [
  ["Describe the Screen", "Write out every field, action and state."],
  ["Compare the Answers", "Read each reply and save the useful parts."],
  ["Build Common Controls", "Recreate the table, search box and menu."],
  ["Repair the Imports", "Check guessed file names and missing props."],
  ["Ask for Another Pass", "Start a new round for each missed detail."],
];

const library = [
  ["Search the Registry", "Look up a layout by the task it solves."],
  ["Choose an Example", "Try the controls before taking the files."],
  ["Review the Source", "Check the imports and included dependencies."],
  ["Adapt the Block", "Connect your own records and style tokens."],
  ["Test the Result", "Check mobile widths and keyboard navigation."],
];

function Track({ highlighted = false }: { highlighted?: boolean }) {
  const steps = highlighted ? library : prompting;
  const Calendar = highlighted ? CalendarCheck : CalendarOff;
  const title = highlighted ? "Bricklane Workflow" : "Traditional Prompting";
  return (
    <section className="grid min-w-0 @3xl:row-span-7 @3xl:grid-rows-subgrid">
      <h3 className="border-b px-6 py-4 text-xl font-medium">{title}</h3>
      <ol aria-label={title} className="grid @3xl:row-span-5 @3xl:grid-rows-subgrid">
        {steps.map(([label, detail], index) => (
          <NumberedStep
            key={label}
            title={label}
            detail={detail}
            step={index + 1}
            highlighted={highlighted}
            compact
          />
        ))}
      </ol>
      <p
        className={cn(
          "flex items-center justify-between gap-4 border-t px-6 py-4 font-medium",
          highlighted ? "border-lime-600/15 bg-lime-500 text-lime-950" : "bg-muted",
        )}
      >
        {highlighted ? "An editable block ready to test" : "Another round of prompts and repairs"}
        <Calendar className="size-4 shrink-0" aria-hidden="true" />
      </p>
    </section>
  );
}

export default function WorkflowTracks({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <Card className="mx-auto w-full max-w-7xl gap-0 rounded-2xl py-0">
        <header className="grid gap-4 p-6">
          <WorkflowHelp />
          <h2 className="text-3xl leading-[1.33] font-semibold @3xl:text-4xl">
            Build from a working UI{" "}
            <mark className="rounded-md bg-lime-300 px-1.5 whitespace-nowrap text-lime-950">
              in 5 steps
            </mark>
          </h2>
          <div className="flex flex-col gap-5 @5xl:flex-row @5xl:items-end @5xl:justify-between">
            <p className="max-w-[54rem] text-base text-muted-foreground">
              Give your coding agent a working example. Search the registry for a screen, try the
              controls and inspect the source before you add it to your app. Use your own records
              and colors, then check the result on a phone and a desktop.
            </p>
            <ReadingLinks />
          </div>
        </header>
        <div className="grid border-t @3xl:grid-cols-[1fr_2.5rem_1fr]">
          <Track />
          <div className="border-y bg-[repeating-linear-gradient(-45deg,var(--border)_0_1px,transparent_1px_3px)] py-4 text-center font-medium @3xl:row-span-7 @3xl:border-x @3xl:border-y-0 @3xl:pt-5">
            VS
          </div>
          <Track highlighted />
        </div>
      </Card>
    </section>
  );
}
