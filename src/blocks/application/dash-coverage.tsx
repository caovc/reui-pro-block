import {
  Activity,
  CalendarClock,
  Download,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Users,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import {
  Frame,
  FrameHeader,
  FramePanel,
  FrameTitle,
  FrameDescription,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "@/components/ui/table";
import type { BlockMeta } from "@/data/types";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { DashboardPath } from "./dash-shared";
import { exportDashboard } from "./dash-shared-csv";
import ReportRangePicker from "./dash-shared-range";
import {
  coverageDate,
  shortCoverageDate,
  coverageRange,
  coveragePresets,
  crews,
  demandFor,
} from "./dash-coverage-model";
import { DemandMix } from "./dash-coverage-demand";
import CoverageQueue from "./dash-coverage-queue";

const overview = [
  [CalendarClock, "Open Gaps", "12", "before kickoff", "-5%", "warning-light", "text-amber-500"],
  [Users, "Standby Pool", "27", "ready workers", "+6", "success-light", "text-emerald-500"],
  [TriangleAlert, "Swap Risk", "9%", "open requests", "-3%", "destructive-light", "text-rose-500"],
  [ShieldCheck, "Check Score", "4.7", "site average", "+0.2", "focus-light", "text-violet-500"],
  [Activity, "Crew Tenure", "152d", "rolling median", "+7d", "invert-light", "text-foreground"],
] as const;
const markers = {
  Stable: ["success-light", "[&_[data-slot=progress-indicator]]:bg-emerald-500"],
  Watch: ["warning-light", "[&_[data-slot=progress-indicator]]:bg-amber-500"],
  Critical: ["destructive-light", "[&_[data-slot=progress-indicator]]:bg-rose-500"],
  Pending: ["focus-light", "[&_[data-slot=progress-indicator]]:bg-violet-500"],
} as const;

function CrewReview() {
  return (
    <Frame role="region" aria-label="Coverage Review" className="min-w-0 lg:col-span-2">
      <FrameHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <FrameTitle>Coverage Review</FrameTitle>
          <FrameDescription>Crew health by district</FrameDescription>
        </div>
        <Badge variant="focus-light">{crews.length} crews</Badge>
      </FrameHeader>
      <FramePanel className="p-0">
        <Table aria-label="Crew coverage by district" className="min-w-[34rem]">
          <TableHeader>
            <TableRow>
              <TableHead className="h-10 min-w-52">Crew Lead</TableHead>
              <TableHead className="hidden xl:table-cell">District</TableHead>
              <TableHead>Coverage</TableHead>
              <TableHead>Relief</TableHead>
              <TableHead>Handoffs</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {crews.map((row) => {
              const [variant, tint] = markers[row.status];
              return (
                <TableRow key={row.name}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>
                          {row.name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{row.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {row.role}
                          <span className="xl:hidden"> · {row.district}</span>
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden xl:table-cell">{row.district}</TableCell>
                  <TableCell className="min-w-28 xl:min-w-48">
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="font-medium">{row.coverage}%</span>
                      <span className="hidden text-xs text-muted-foreground xl:block">
                        {row.note}
                      </span>
                    </div>
                    <Progress
                      aria-label={row.name + " coverage"}
                      value={row.coverage}
                      className={cn("h-1.5", tint)}
                    />
                  </TableCell>
                  <TableCell>{row.relief}h</TableCell>
                  <TableCell>{row.handoffs}</TableCell>
                  <TableCell>
                    <Badge variant={variant}>{row.status}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </FramePanel>
    </Frame>
  );
}

export default function WorkforceCoverage({ block }: { block: BlockMeta }) {
  const [range, setRange] = useState(coverageRange);
  const home = useRef<HTMLElement>(null);
  const workforce = useRef<HTMLDivElement>(null);
  const mobile = useIsMobile();
  const demand = demandFor(range);
  function exportDemand() {
    exportDashboard(
      "workforce-demand",
      demand.days.map(({ label, scheduled, standby, forecast }) => ({
        Date: label,
        Scheduled: scheduled,
        Standby: standby,
        Forecast: forecast,
        Gap: scheduled + standby - forecast,
      })),
    );
    toast.success("Demand report exported", { description: coverageDate(range) });
  }

  return (
    <section
      ref={home}
      tabIndex={-1}
      aria-label={block.name}
      className="reui-reference mx-auto grid min-h-svh w-full max-w-[80rem] min-w-0 grid-cols-1 content-start gap-4 px-4 py-5 text-sm outline-none sm:px-8 sm:py-9"
    >
      <h1 className="sr-only">Coverage Desk</h1>
      <header className="mb-1 flex min-w-0 items-center gap-2">
        <DashboardPath
          className="me-auto"
          current="Coverage"
          links={[
            { name: "Home", go: () => home.current?.focus() },
            { name: "Workforce", go: () => workforce.current?.focus() },
          ]}
        />
        <ReportRangePicker
          value={range}
          onChange={setRange}
          initialRange={coverageRange}
          minDate={coverageRange.from}
          maxDate={coverageRange.to}
          presets={coveragePresets}
          formatLabel={mobile ? shortCoverageDate : coverageDate}
          ariaLabel={"Demand range, " + coverageDate(range)}
          className="w-[9rem] min-[370px]:w-40 sm:w-60"
        />
        <Button size="sm" aria-label="Export" onClick={exportDemand}>
          <Download />
          <span className="hidden min-[350px]:inline">Export</span>
        </Button>
      </header>
      <Frame
        role="region"
        aria-label="Staffing metrics"
        className="grid min-w-0 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5"
      >
        {overview.map(([Icon, title, value, note, change, variant, color]) => (
          <FramePanel key={title}>
            <div className="mb-2 flex items-center gap-2.5 font-medium">
              <IconTile variant="elevated" className={cn("size-9", color)}>
                <Icon />
              </IconTile>
              {title}
            </div>
            <div className="flex items-end justify-between gap-1">
              <div>
                <div className="text-2xl font-semibold leading-7 tabular-nums">{value}</div>
                <div className="text-xs text-muted-foreground">{note}</div>
              </div>
              <Badge variant={variant}>
                {change.startsWith("-") ? <TrendingDown /> : <TrendingUp />}
                {change}
              </Badge>
            </div>
          </FramePanel>
        ))}
      </Frame>
      <div
        ref={workforce}
        tabIndex={-1}
        className="grid min-w-0 grid-cols-1 gap-4 outline-none lg:grid-cols-3"
      >
        <CrewReview />
        <CoverageQueue />
      </div>
      <DemandMix range={range} demand={demand} />
    </section>
  );
}
