import { useId } from "react";
import { Area, AreaChart, Bar, BarChart, ComposedChart, Line, XAxis } from "recharts";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import { ChartContainer } from "@/components/ui/chart";

const orders = [
  { day: "Thu", online: 38, shop: 20, partners: 24 },
  { day: "Fri", online: 60, shop: 41, partners: 18 },
  { day: "Sat", online: 43, shop: 54, partners: 28 },
  { day: "Sun", online: 61, shop: 39, partners: 27 },
  { day: "Mon", online: 69, shop: 41, partners: 32 },
];

const channels = {
  online: { label: "Online", color: "#0ea5e9" },
  shop: { label: "Store", color: "#8b5cf6" },
  partners: { label: "Partners", color: "#eab308" },
};

const shifts = [
  81, 89, 95, 78, 102, 72, 66, 85, 94, 98, 82, 76, 69, 85, 91, 108, 93, 74, 81, 66, 70,
].map((scheduled, index) => ({
  day: index + 1,
  primary: scheduled,
  secondary: 8 + (index % 11),
  target: 88 + (index % 6),
}));

// The free c-chart-14 gradient areas and c-chart-17 forecast line are
// adapted to a static figure. Focus stays on the parent tour controls.
export function Revenue() {
  const id = useId();
  return (
    <div className="grid grid-cols-[3fr_2fr] gap-4">
      <Card className="gap-3 rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Revenue pace</h3>
          <span className="text-muted-foreground">Online and in store</span>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[
            ["Booked", "$96k"],
            ["Over target", "$8k"],
            ["Gross profit", "$31k"],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-muted-foreground">{label}</p>
              <p className="text-2xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
        <ChartContainer className="h-[314px] w-full" config={channels}>
          <AreaChart
            accessibilityLayer={false}
            data={orders}
            margin={{ top: 20, right: 0, left: 0, bottom: 0 }}
          >
            <defs>
              {["online", "shop"].map((key) => (
                <linearGradient key={key} id={id + key} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={"var(--color-" + key + ")"} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={"var(--color-" + key + ")"} stopOpacity={0.06} />
                </linearGradient>
              ))}
            </defs>
            <XAxis dataKey="day" tickLine={false} axisLine={false} />
            {["online", "shop"].map((key) => (
              <Area
                key={key}
                type="natural"
                dataKey={key}
                stackId="booked"
                stroke={"var(--color-" + key + ")"}
                strokeWidth={2}
                fill={"url(#" + id + key + ")"}
                isAnimationActive={false}
              />
            ))}
          </AreaChart>
        </ChartContainer>
      </Card>
      <Card className="gap-3 rounded-2xl p-4">
        <h3 className="font-semibold">Channel mix</h3>
        <div className="grid grid-cols-2">
          <div>
            <p className="text-muted-foreground">Latest orders</p>
            <p className="text-2xl font-semibold">142</p>
          </div>
          <div>
            <p className="text-muted-foreground">Direct share</p>
            <p className="text-2xl font-semibold">49%</p>
          </div>
        </div>
        <ChartContainer className="h-[314px] w-full" config={channels}>
          <BarChart
            data={orders}
            accessibilityLayer={false}
            margin={{ top: 20, right: 0, left: 0, bottom: 0 }}
          >
            <XAxis dataKey="day" tickLine={false} axisLine={false} />
            {Object.keys(channels).map((key) => (
              <Bar
                key={key}
                dataKey={key}
                stackId="channel"
                fill={"var(--color-" + key + ")"}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ChartContainer>
      </Card>
    </div>
  );
}

export function VolumeChart({
  records,
  labels,
  colors,
  className = "h-[208px] w-full",
}: {
  records: { day: number; primary: number; secondary: number; target: number }[];
  labels: [string, string];
  colors: [string, string];
  className?: string;
}) {
  return (
    <ChartContainer
      className={className}
      config={{
        primary: { label: labels[0], color: colors[0] },
        secondary: { label: labels[1], color: colors[1] },
        target: { label: "Target", color: "#f43f5e" },
      }}
    >
      <ComposedChart data={records} accessibilityLayer={false} barCategoryGap="4%">
        <XAxis dataKey="day" tickLine={false} axisLine={false} interval={4} />
        <Bar
          dataKey="primary"
          stackId="volume"
          fill="var(--color-primary)"
          isAnimationActive={false}
        />
        <Bar
          dataKey="secondary"
          stackId="volume"
          fill="var(--color-secondary)"
          isAnimationActive={false}
        />
        <Line
          dataKey="target"
          stroke="var(--color-target)"
          type="monotone"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ChartContainer>
  );
}

export function Demand() {
  return (
    <Card className="gap-3 rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">Demand mix</h3>
          <p className="text-muted-foreground">Scheduled hours and available shifts</p>
        </div>
        <Badge variant="focus-light" radius="full">
          21 days
        </Badge>
      </div>
      <VolumeChart
        records={shifts}
        labels={["Scheduled", "Available"]}
        colors={["#14b8a6", "#99f6e4"]}
      />
    </Card>
  );
}

const people = [
  138, 142, 141, 150, 148, 154, 144, 140, 146, 152, 149, 160, 157, 166, 171, 169, 177, 183,
].map((headcount) => ({ headcount }));

export function Headcount() {
  return (
    <Card className="flex-1 rounded-2xl p-4">
      <div>
        <h3 className="font-semibold">Headcount</h3>
        <p className="text-muted-foreground">18 months of team growth</p>
      </div>
      <ChartContainer
        className="h-[220px] w-full"
        config={{ headcount: { label: "Headcount", color: "var(--foreground)" } }}
      >
        <AreaChart
          data={people}
          accessibilityLayer={false}
          margin={{ top: 20, right: 8, left: 8, bottom: 0 }}
        >
          <Area
            dataKey="headcount"
            type="linear"
            dot
            fill="var(--color-headcount)"
            stroke="var(--color-headcount)"
            fillOpacity={0.12}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
    </Card>
  );
}
