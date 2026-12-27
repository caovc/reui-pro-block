import { useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize2, Pause, Play } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { DemoConsole } from "./demo-console";
import { StartBuilding } from "./explainer-adoption";
import { usePlayback } from "./spotlight-playback";
import "../reference.css";
import "./explainer-player.css";

export type TourStep = {
  title: string;
  summary: string;
  name: string;
  screen: ReactNode;
};

// Preserve the existing interactive demo separately from the seven
// non-interactive illustrations that follow the selected tab.
function ExploreConsole({
  index,
  onOpenChange,
}: {
  index: number;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          size="icon-sm"
          variant="outline"
          aria-label="Try interactive console"
          title="Try interactive console"
          className="rounded-full shadow-none"
        >
          <Maximize2 className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[90dvh] min-w-0 overflow-auto sm:max-w-4xl">
        <DialogHeader className="pe-6">
          <DialogTitle>Interactive console</DialogTitle>
          <DialogDescription>
            Explore the sample workspace. Changes stay in this preview.
          </DialogDescription>
        </DialogHeader>
        <div className="min-w-0 overflow-x-auto">
          <div className="min-w-[19rem]">
            <DemoConsole
              key={index}
              initial={["Overview", "People", "Activity", "Security"][index]}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Tabs own focus and selection. The timer adds per-tab dwell and independent
// pause reasons, without moving focus or creating a second tab stop per panel.
export function TourPlayer({
  steps,
  dwell,
  vertical = false,
  title,
  summary,
}: {
  steps: TourStep[];
  dwell: number;
  vertical?: boolean;
  title: string;
  summary: string;
}) {
  const region = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState(true);
  const { state, pause, select } = usePlayback(steps.length, dwell);
  const manual = state.held.includes("manual");
  const motion = state.held.includes("motion");
  const onDialog = (open: boolean) => pause("dialog", open);
  const action = manual ? "Resume tour" : "Pause tour";
  useEffect(() => {
    if (!region.current || vertical) return;
    const observer = new ResizeObserver(([entry]) => setStacked(entry.contentRect.width < 1024));
    observer.observe(region.current);
    return () => observer.disconnect();
  }, [vertical]);

  const heading = (
    <header
      className={cn("grid justify-items-center gap-6 text-center", vertical ? "mb-8" : "p-6")}
    >
      <div className="flex items-center gap-2">
        <StartBuilding onOpenChange={onDialog} />
        <ExploreConsole index={state.index} onOpenChange={onDialog} />
        {!motion && dwell > 0 && (
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={action}
            title={action}
            className="rounded-full shadow-none"
            onClick={() => pause("manual", !manual)}
          >
            {manual ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
          </Button>
        )}
      </div>
      <h2 className="text-3xl font-semibold @3xl:text-4xl">{title}</h2>
      <p className="max-w-2xl text-sm text-muted-foreground">{summary}</p>
    </header>
  );

  return (
    <div className="mx-auto max-w-7xl" ref={region}>
      {vertical && heading}
      <Card className="gap-0 rounded-2xl py-0">
        {!vertical && heading}
        <Tabs
          value={String(state.index)}
          onValueChange={(value) => select(Number(value))}
          orientation={vertical || stacked ? "vertical" : "horizontal"}
          className={cn("explainer-player", vertical ? "explainer-side" : "explainer-top")}
          data-playing={state.deadline !== null}
          data-motion={motion ? "reduce" : "normal"}
          onPointerEnter={(event) => {
            if (event.pointerType !== "touch") pause("pointer", true);
          }}
          onPointerLeave={() => pause("pointer", false)}
          onFocusCapture={() => pause("focus", true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) pause("focus", false);
          }}
        >
          <TabsList aria-label="Product tour">
            {steps.map(({ title: label, summary: description }, index) => (
              <TabsTrigger key={label} value={String(index)} aria-label={label}>
                <IconTile
                  size={vertical ? "sm" : "default"}
                  variant={vertical ? "outline" : "frame"}
                  className="text-base font-medium"
                  aria-hidden="true"
                >
                  {index + 1}
                </IconTile>
                <span className="min-w-0">
                  <span className={cn("block font-medium", vertical && "text-base")}>{label}</span>
                  <span
                    className={cn(
                      "block font-normal text-muted-foreground",
                      vertical ? "mt-2" : "mt-0.5",
                    )}
                  >
                    {description}
                  </span>
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          {steps.map(({ title: label, name, screen }, index) => (
            <TabsContent
              key={label}
              value={String(index)}
              className="min-w-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <div role="img" aria-label={name} className="explainer-frame">
                {screen}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </Card>
    </div>
  );
}
