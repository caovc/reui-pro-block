import { useId } from "react";
import { Activity, Globe, ShieldCheck, Users } from "lucide-react";
import { Area, AreaChart, Bar, BarChart, XAxis } from "recharts";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";
import { ConsoleStats, Illustration, Meter } from "./explainer-console";

const events = [
  ["Traffic", 48, 33],
  ["Mail", 76, 41],
  ["Forms", 43, 29],
  ["Files", 38, 24],
  ["Identity", 81, 62],
  ["Access", 55, 43],
  ["Requests", 49, 37],
  ["Routes", 47, 30],
].map(([type, blocked, review]) => ({ type, blocked, review }));

const volume = [
  { month: "Feb", requests: 51, jobs: 24 },
  { month: "Mar", requests: 84, jobs: 37 },
  { month: "Apr", requests: 67, jobs: 29 },
  { month: "May", requests: 91, jobs: 44 },
];

const load = [
  21, 31, 18, 56, 35, 68, 41, 88, 37, 57, 47, 63, 79, 55, 42, 61, 21, 35, 27, 47, 39, 68, 52, 91,
  54, 41, 75, 53, 28, 65, 49, 53,
].map((value) => ({
  normal: value < 70 ? value : 0,
  busy: value >= 70 && value < 85 ? value : 0,
  peak: value >= 85 ? value : 0,
}));

// Adapt the free c-chart-12 grouped bars and c-chart-14 area series to
// a static status display. All numbers below belong to the sample screen.
export function SecurityReport() {
  const id = useId();
  return (
    <Illustration active="Security" workspace="Operations">
      <ConsoleStats
        charts
        stats={[
          ["Risk level", "Elevated", "five cases", "+7%", ShieldCheck],
          ["Uptime", "99.96%", "38 zones", "+0.2%", Activity],
          ["Traffic", "3.7 GB/s", "incoming", "-4%", Globe],
          ["Sessions", "14.8k", "this week", "+6%", Users],
        ]}
      />
      <div className="grid grid-cols-[1.6fr_1fr] gap-3">
        <Card className="rounded-2xl p-4">
          <div>
            <h3 className="font-semibold">Event categories</h3>
            <p className="text-muted-foreground">Blocked and under review</p>
          </div>
          <ChartContainer
            className="h-[326px] w-full"
            config={{
              blocked: { label: "Blocked", color: "#0ea5e9" },
              review: { label: "Review", color: "#8b5cf6" },
            }}
          >
            <BarChart data={events} accessibilityLayer={false} barCategoryGap="14%">
              <defs>
                <pattern id={id} patternUnits="userSpaceOnUse" width="7" height="7">
                  <path d="M0 0L7 7" stroke="var(--color-review)" strokeWidth="2" />
                </pattern>
              </defs>
              <XAxis dataKey="type" tickLine={false} axisLine={false} />
              <Bar
                dataKey="blocked"
                fill="var(--color-blocked)"
                radius={[15, 15, 0, 0]}
                isAnimationActive={false}
              />
              <Bar
                dataKey="review"
                fill={"url(#" + id + ")"}
                radius={[15, 15, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ChartContainer>
        </Card>
        <Card className="rounded-2xl p-4">
          <div>
            <h3 className="font-semibold">Network flow</h3>
            <p className="text-muted-foreground">Requests and scheduled jobs</p>
          </div>
          <ChartContainer
            className="h-[326px] w-full"
            config={{
              requests: { label: "Requests", color: "#f59e0b" },
              jobs: { label: "Jobs", color: "#10b981" },
            }}
          >
            <AreaChart data={volume} accessibilityLayer={false}>
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              {["requests", "jobs"].map((key) => (
                <Area
                  key={key}
                  dataKey={key}
                  type="natural"
                  isAnimationActive={false}
                  stroke={"var(--color-" + key + ")"}
                  strokeWidth={2}
                  fill={"var(--color-" + key + ")"}
                  fillOpacity={0.13}
                />
              ))}
            </AreaChart>
          </ChartContainer>
        </Card>
      </div>
      <div className="grid grid-cols-[3fr_1fr] gap-3">
        <Card className="rounded-2xl p-4">
          <div className="flex items-center gap-3">
            <h3 className="me-auto font-semibold">Cluster load</h3>
            <Badge variant="warning-light">{load.filter(({ busy }) => busy > 0).length} high</Badge>
            <Badge variant="destructive-light">
              {load.filter(({ peak }) => peak > 0).length} critical
            </Badge>
          </div>
          <ChartContainer
            className="h-[198px] w-full"
            config={{
              normal: { label: "Normal", color: "#a3a3a3" },
              busy: { label: "High", color: "#fbbf24" },
              peak: { label: "Critical", color: "#f43f5e" },
            }}
          >
            <BarChart data={load} accessibilityLayer={false}>
              {["normal", "busy", "peak"].map((key) => (
                <Bar
                  key={key}
                  dataKey={key}
                  stackId="load"
                  fill={"var(--color-" + key + ")"}
                  isAnimationActive={false}
                  radius={[8, 8, 0, 0]}
                />
              ))}
            </BarChart>
          </ChartContainer>
        </Card>
        <Card className="rounded-2xl p-4">
          <h3 className="font-semibold">Review queue</h3>
          <Meter label="Pending" value={47} />
          <Meter label="Assigned" value={70} />
          <Meter label="Resolved" value={92} />
        </Card>
      </div>
    </Illustration>
  );
}
