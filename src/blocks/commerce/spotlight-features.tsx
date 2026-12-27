import { BookOpen, Bot, PanelsTopLeft, Workflow } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { LaunchActions } from "./launch-actions";
import { CatalogPill, CursorIcon } from "./spotlight-links";
import { SpotlightTour } from "./spotlight-tour";

const features = [
  {
    title: "Design with ready-made blocks",
    summary:
      "Start with a curated shadcn registry of components, blocks and templates. Try an order queue with revenue charts and check every state before you connect your data.",
    view: "analytics" as const,
    icon: PanelsTopLeft,
  },
  {
    title: "Build with MCP workflows",
    summary:
      "Give agents the component APIs and your data model so they can adapt an interface to your project.",
    view: "staffing" as const,
    icon: Workflow,
  },
  {
    title: "Ship with Agent Skills",
    summary:
      "Give agents clear instructions to review the team calendar, verify totals and check small screens.",
    view: "people" as const,
    icon: Bot,
  },
];

export default function FeatureSwap({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container w-full px-4 py-12">
      <div className="mx-auto grid max-w-7xl gap-8">
        <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-col items-start gap-4">
            <CatalogPill layout="features" text="Meet 600+ Bricklane Blocks" />
            <h1 className="max-w-xl text-4xl font-semibold max-sm:leading-tight lg:text-5xl">
              Design-ready shadcn <span className="text-muted-foreground lg:block">MCP native</span>
            </h1>
          </div>
          <div className="grid max-w-md gap-4">
            <p className="text-base text-muted-foreground">
              Build faster with ready-made blocks, MCP support, and a curated shadcn registry.
            </p>
            <LaunchActions
              primary={
                <>
                  <CursorIcon /> Start with Cursor
                </>
              }
              primaryClassName="bg-indigo-600 text-white hover:bg-indigo-700"
              secondary={
                <>
                  <BookOpen aria-hidden="true" /> Read Docs
                </>
              }
              secondaryKind="docs"
            />
          </div>
        </header>
        <SpotlightTour side steps={features} />
      </div>
    </section>
  );
}
