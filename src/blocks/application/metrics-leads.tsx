// ReUI c-frame-1 and c-progress-1 with c-progress-8 segments from MetricGauge.
import { useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel, FrameTitle } from "@/components/reui/frame";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { Choice } from "../data/grid-advanced-shared";
import { MetricGauge } from "./metrics-gauge";
import { leadReports, leadShare, periods, type LeadPeriod } from "./metrics-renewals-model";
import { Hint } from "./wizard-billing-fields";

export default function LeadsOverview({ block }: BlockProps) {
  const [period, setPeriod] = useState<LeadPeriod>("This Month");
  const report = leadReports[period];
  const { percentage, total } = leadShare(report);
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto p-10 max-[380px]:px-4 lg:p-20"
    >
      <Frame className="mx-auto w-full max-w-md">
        <FramePanel className="pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FrameTitle>Leads Overview</FrameTitle>
            <Choice
              label="Leads period"
              value={period}
              options={["All Time", ...periods]}
              onChange={(next) => setPeriod(next as LeadPeriod)}
              className="w-32"
            />
          </div>
          <div className="mt-6 grid min-w-0 grid-cols-[1fr_auto_1fr] gap-x-6 max-[440px]:grid-cols-[0.86fr_auto_1fr] max-[380px]:gap-x-3">
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
                <strong className="text-2xl font-bold">
                  {report.fresh.toLocaleString("en-US")}
                </strong>
                <Badge variant="info-light">{percentage.toFixed(2)}%</Badge>
              </div>
              <p className="mt-auto text-sm font-medium text-muted-foreground">New leads</p>
              <Progress aria-label="New leads" value={percentage} className="h-2.5" />
            </div>
            <Separator orientation="vertical" className="bg-border/50 data-vertical:h-auto" />
            <div className="flex min-w-0 flex-col gap-2">
              <strong className="text-2xl font-bold">
                {report.returning.toLocaleString("en-US")}
              </strong>
              <p className="mt-auto text-sm font-medium text-muted-foreground">Returning leads</p>
              <MetricGauge
                label="Returning leads"
                measure={{ value: report.returning, total }}
                kind="leads"
                color="text-success"
              />
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-11 max-[440px]:grid-cols-[1fr_auto] text-sm font-medium max-[380px]:gap-x-3">
            <div>
              <dt className="flex h-5 items-center text-xs font-normal text-muted-foreground">
                Top Source
              </dt>
              <dd>{report.source}</dd>
            </div>
            <div>
              <dt className="flex min-h-5 items-center text-xs font-normal text-muted-foreground">
                Conversion Rate
                <TooltipProvider>
                  <Hint
                    name="About Conversion Rate"
                    detail="Percentage of leads converted to customers."
                  />
                </TooltipProvider>
              </dt>
              <dd>{report.conversion.toFixed(1)}%</dd>
            </div>
          </dl>
        </FramePanel>
      </Frame>
    </section>
  );
}
