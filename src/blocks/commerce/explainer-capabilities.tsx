import { useId, useState } from "react";
import { CircleMinus, Info } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { WorkflowHelp } from "./explainer-resources";

import type { Capability } from "./explainer-comparison-data";

export function ComparisonIntro() {
  return (
    <header className="mx-auto mb-8 flex max-w-2xl flex-col items-center gap-6 px-5 text-center @sm:px-0">
      <WorkflowHelp />
      <h2 className="max-w-[36rem] text-3xl font-semibold text-balance @3xl:text-4xl">
        Build a Screen with Your Agent{" "}
        <mark className="rounded-md bg-amber-300 px-1.5 whitespace-nowrap text-neutral-950">
          Step by Step
        </mark>{" "}
        with Bricklane
      </h2>
      <p className="text-sm text-muted-foreground">
        Give your agent a working example, the component API and installation steps. See how each
        part of the workflow changes when you start from a block.
      </p>
    </header>
  );
}

export function CapabilityLabel({
  feature,
  compact = false,
}: {
  feature: Capability;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [hint, setHint] = useState(false);
  const id = useId();
  const name = compact ? feature.compact : feature.name;
  return (
    <div
      className={cn(
        "flex min-w-0 items-start gap-2 font-medium @2xl:items-center @2xl:gap-3",
        compact && "items-center gap-3",
      )}
    >
      <IconTile
        variant="frame"
        size="sm"
        aria-hidden="true"
        className={cn(
          !compact && "@max-xs:hidden",
          compact &&
            "border-black/10 bg-black/10 text-emerald-100/80 after:border-white/10 after:bg-emerald-800",
        )}
      >
        <feature.icon className="size-3.5" />
      </IconTile>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        {name}{" "}
        <Tooltip open={hint && !expanded} onOpenChange={setHint}>
          <TooltipTrigger asChild>
            <Button
              size="icon-xs"
              variant="ghost"
              type="button"
              className={cn(
                "-m-1 inline-flex rounded-full align-middle text-muted-foreground",
                compact &&
                  "text-emerald-100/75 hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white",
              )}
              aria-label={"About " + name}
              aria-expanded={expanded}
              aria-controls={id}
              onClick={() => {
                setHint(false);
                setExpanded(!expanded);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setExpanded(false);
              }}
            >
              <Info className="size-3.5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent
            sideOffset={4}
            className="reui-reference max-w-[min(15rem,calc(100vw-2rem))]"
          >
            {feature.hint}
          </TooltipContent>
        </Tooltip>
        <p
          id={id}
          hidden={!expanded}
          className={cn(
            "mt-2 text-xs leading-5 font-normal",
            compact ? "text-emerald-50" : "text-muted-foreground",
          )}
        >
          {feature.example}
        </p>
      </div>
    </div>
  );
}

export function ManualCost({ children }: { children: string }) {
  return (
    <div className="flex gap-2.5 font-medium text-muted-foreground [overflow-wrap:anywhere]">
      <CircleMinus className="mt-0.5 size-3.5 shrink-0 opacity-45" aria-hidden="true" />
      {children}
    </div>
  );
}
