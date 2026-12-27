import type { ReactNode } from "react";
import { Pause, Play, type LucideIcon } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { LaunchConsole, LaunchZoom, type ConsoleView } from "./launch-console";
import { usePlayback } from "./spotlight-playback";
import "./explainer-player.css";
import "./spotlight-tour.css";

type Step = {
  title: string;
  view: ConsoleView;
  screen?: ReactNode;
  caption?: string;
  icon?: LucideIcon;
  summary?: string;
};

export function SpotlightTour({ steps, side = false }: { steps: Step[]; side?: boolean }) {
  const { state, pause, select } = usePlayback(steps.length, 5000, side ? 5000 : 2000);
  const reduced = state.held.includes("motion");
  const manual = state.held.includes("manual");
  const label = manual ? "Resume slideshow" : "Pause slideshow";
  const onDialog = (open: boolean) => pause("dialog", open);

  return (
    <Card className="relative w-full gap-0 py-0">
      <Tabs
        value={String(state.index)}
        onValueChange={(value) => select(Number(value))}
        orientation={side ? "vertical" : "horizontal"}
        className={cn(
          "explainer-player spotlight-tour",
          side ? "explainer-side" : "spotlight-registry",
        )}
        data-motion={reduced ? "reduce" : "normal"}
        data-playing={state.deadline !== null}
        onPointerEnter={(event) => {
          if (event.pointerType !== "touch") pause("pointer", true);
        }}
        onPointerLeave={() => pause("pointer", false)}
        onFocusCapture={() => pause("focus", true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) pause("focus", false);
        }}
      >
        <TabsList aria-label={side ? "Registry features" : "Registry tour"}>
          {steps.map(({ title, icon: Icon, summary }, index) => (
            <TabsTrigger key={title} value={String(index)} aria-label={title}>
              {Icon && (
                <IconTile
                  size="sm"
                  variant={index === state.index ? "solid" : "outline"}
                  className={index === state.index ? "bg-indigo-600 text-white" : "bg-muted"}
                >
                  <Icon aria-hidden="true" />
                </IconTile>
              )}
              <span className={cn(side && "text-base font-medium")}>{title}</span>
              {summary && (
                <span className="text-sm font-normal text-muted-foreground">{summary}</span>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
        {steps.map(({ title, view, screen, caption }, index) => (
          <TabsContent
            key={title}
            value={String(index)}
            className="min-w-0 focus-visible:ring-2 focus-visible:ring-inset"
          >
            <div className={side ? "spotlight-prism" : "spotlight-sky"}>
              {screen ? (
                <div className="relative aspect-[1.4] w-full overflow-hidden rounded-lg bg-background">
                  <div role="img" aria-label={caption} className="launch-canvas absolute inset-0">
                    {screen}
                  </div>
                  <LaunchZoom view={view} onOpenChange={onDialog} />
                </div>
              ) : (
                <LaunchConsole view={view} interactive onOpenChange={onDialog} />
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
      {!reduced && (
        <Button
          variant="outline"
          size="icon-sm"
          className="absolute end-2 bottom-2 z-20 rounded-full bg-background/95 dark:bg-background/95"
          aria-label={label}
          title={label}
          onClick={() => pause("manual", !manual)}
        >
          {manual ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        </Button>
      )}
    </Card>
  );
}
