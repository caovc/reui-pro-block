// The active cell uses the shared playback model. Pointer, focus, manual
// pause and the motion preference each hold it independently.
import { ArrowRight, LayoutPanelLeft, Package, Pause, Play, Workflow } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { LaunchAction } from "./launch-actions";
import { Announcement, RegistryActions } from "./maker-shared";
import { usePlayback } from "./spotlight-playback";
import "../reference.css";

const features = [
  {
    title: "Design with ready-made blocks",
    description: "Start with polished patterns for screens and consistent shadcn/ui styling.",
    icon: LayoutPanelLeft,
    kind: "console",
  },
  {
    title: "Build directly with MCP",
    description: "Search components and inspect APIs from your coding assistant.",
    icon: Workflow,
    kind: "connect",
  },
  {
    title: "Ship from one registry",
    description: "Find components, blocks, and templates in the Bricklane catalog.",
    icon: Package,
    kind: "registry",
  },
] as const;

export default function FeatureSpotlight() {
  const { state, pause, select } = usePlayback(features.length, 2200);
  const stopped = state.held.includes("manual");
  return (
    <section
      aria-labelledby="feature-heading"
      className="reui-reference mx-auto flex min-h-svh max-w-[83rem] items-center px-4 py-12 sm:px-6"
    >
      <Card className="relative w-full gap-0 overflow-hidden rounded-2xl border bg-background p-0 shadow-none ring-0">
        <header className="flex max-w-[51rem] flex-col items-start gap-4 px-6 pt-16 pb-6 lg:pt-32">
          <Announcement>Bricklane is live!</Announcement>
          <h1
            id="feature-heading"
            className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.05]"
          >
            Build better shadcn/ui products from design to production.
          </h1>
          <p className="text-base leading-6 text-muted-foreground">
            A design-led <strong className="font-medium text-foreground">shadcn/ui</strong> toolkit
            with ready-made blocks,{" "}
            <strong className="font-medium text-foreground">MCP tools</strong>, reusable patterns,
            and a curated registry. Keep your product consistent from the first draft through the
            final release with less repetition and{" "}
            <strong className="font-medium text-foreground">faster delivery</strong>.
          </p>
          <div className="mt-2">
            <RegistryActions />
          </div>
        </header>
        {!state.held.includes("motion") && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute end-3 top-3 text-muted-foreground"
            aria-label={stopped ? "Play feature rotation" : "Pause feature rotation"}
            onClick={() => pause("manual", !stopped)}
          >
            {stopped ? <Play /> : <Pause />}
          </Button>
        )}
        <ItemGroup
          aria-label="Product features"
          role="group"
          className="grid grid-cols-1 gap-0 divide-y border-t lg:grid-cols-3 lg:divide-x lg:divide-y-0"
          onPointerEnter={() => pause("pointer", true)}
          onPointerLeave={() => pause("pointer", false)}
          onFocusCapture={() => pause("focus", true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) pause("focus", false);
          }}
        >
          {features.map(({ title, description, icon: Icon, kind }, index) => {
            const active = state.index === index;
            return (
              <Item
                key={title}
                data-highlighted={active}
                // Closing a dialog can reveal another item under a stationary pointer.
                // Preserve keyboard focus until the pointer actually moves.
                onPointerMove={(event) => {
                  if (
                    !active &&
                    event.pointerType !== "touch" &&
                    (event.movementX || event.movementY)
                  )
                    select(index);
                }}
                onFocusCapture={() => select(index)}
                className={cn(
                  "relative flex-nowrap items-start gap-2.5 rounded-none border-0 p-6 motion-safe:transition-colors",
                  active && "bg-muted",
                )}
              >
                <IconTile
                  variant={active ? "outline" : "soft"}
                  className={cn("size-8", active && "bg-background")}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </IconTile>
                <ItemContent className="min-w-0 gap-1">
                  <ItemTitle className="line-clamp-none text-sm leading-5">{title}</ItemTitle>
                  <ItemDescription className="line-clamp-none text-sm leading-5">
                    {description}
                  </ItemDescription>
                </ItemContent>
                <ArrowRight
                  className="size-4 shrink-0 self-center text-muted-foreground"
                  aria-hidden="true"
                />
                <LaunchAction
                  kind={kind}
                  variant="ghost"
                  className="absolute inset-0 h-full w-full rounded-none p-0 hover:bg-transparent focus-visible:-ring-offset-4"
                >
                  <span className="sr-only">{title}</span>
                </LaunchAction>
              </Item>
            );
          })}
        </ItemGroup>
      </Card>
    </section>
  );
}
