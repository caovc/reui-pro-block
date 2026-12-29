import { Target } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { TabsContent } from "@/components/ui/tabs";
import type { BlockProps } from "@/data/types";
import { PipelineBoard } from "./pipeline-board";
import { PipelineNotice } from "./pipeline-common";
import { PipelineActions, PipelineViews } from "./pipeline-controls";
import { usePipeline } from "./pipeline-manager";
import { PipelineCalendar } from "./pipeline-calendar";
import { PipelineTimeline } from "./pipeline-timeline";
import { abbreviated, pipelineSummary } from "./pipeline-workspace-model";
import { PipelineGrid } from "./pipeline-workspace-grid";
import { PipelinePanel } from "./pipeline-workspace-panel";

export default function PipelineWorkspace({ block }: BlockProps) {
  const state = usePipeline(false);
  const { amount, weighted, overdue } = pipelineSummary(state.rows);
  return (
    <main
      aria-label="Deal pipeline"
      className="reui-reference min-h-dvh w-full min-w-0 bg-background text-sm"
    >
      <h1 className="sr-only">{block.name}</h1>
      <header className="flex min-w-0 items-center gap-2 px-3 pt-3 sm:gap-3 sm:px-4 sm:pt-4">
        <IconTile variant="elevated">
          <Target />
        </IconTile>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Pipeline</h2>
            {overdue > 0 && (
              <Badge variant="destructive-light" className="max-sm:hidden">
                {overdue} overdue
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {state.rows.length} {state.rows.length === 1 ? "deal" : "deals"}
            <span className="mx-1 text-muted-foreground/50 max-sm:hidden">•</span>
            <span className="max-sm:block">
              {abbreviated(amount)} open, {abbreviated(weighted)} weighted
            </span>
          </p>
        </div>
        <PipelineActions state={state} />
      </header>
      <PipelineNotice message={state.notice} />
      <PipelineViews state={state}>
        <TabsContent value="Table" className="min-w-0">
          <PipelineGrid state={state} />
        </TabsContent>
        <TabsContent value="Board" className="min-w-0">
          <PipelineBoard state={state} />
        </TabsContent>
        <TabsContent value="Calendar" className="min-w-0">
          <PipelineCalendar state={state} />
        </TabsContent>
        <TabsContent value="Timeline" className="min-w-0">
          <PipelineTimeline state={state} />
        </TabsContent>
      </PipelineViews>
      <PipelinePanel state={state} />
    </main>
  );
}
