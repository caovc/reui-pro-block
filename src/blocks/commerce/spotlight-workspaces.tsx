import {
  Accessibility,
  BarChart3,
  Blocks,
  BookOpen,
  Braces,
  CircleCheck,
  Database,
  FileText,
  Gauge,
  Layers,
  LayoutDashboard,
  LockKeyhole,
  MessageSquare,
  PanelsTopLeft,
  RefreshCw,
  Send,
  ShoppingCart,
  Sparkles,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Illustration } from "./explainer-console";
import { CommandRow, RegistryTile } from "./explainer-tour";
import { VolumeChart } from "./explainer-workspace-charts";

const installs = [
  [81, 33, 122],
  [88, 28, 127],
  [97, 37, 135],
  [92, 45, 131],
  [109, 47, 133],
  [95, 50, 140],
  [112, 51, 151],
  [117, 44, 139],
  [95, 38, 139],
  [91, 49, 144],
  [101, 51, 150],
  [113, 47, 160],
  [121, 59, 151],
  [134, 61, 154],
  [124, 55, 149],
  [110, 52, 165],
  [125, 61, 157],
  [135, 66, 150],
  [116, 58, 154],
  [110, 51, 147],
  [105, 40, 145],
].map(([primary, secondary, target], index) => ({ day: index + 1, primary, secondary, target }));

const total = installs.reduce((sum, point) => sum + point.primary + point.secondary, 0);
const goal = installs.reduce((sum, point) => sum + point.target, 0);

export function Installs() {
  return (
    <Card className="min-h-0 flex-1 gap-2 rounded-2xl p-3">
      <div className="flex items-center gap-6">
        <div className="me-auto">
          <h4 className="font-medium">Installs</h4>
          <p className="text-muted-foreground">CLI and MCP installs over time</p>
        </div>
        <p>
          Installs <strong>{total.toLocaleString("en-US")}</strong>
        </p>
        <p>
          Target <strong>{goal.toLocaleString("en-US")}</strong>
        </p>
        <p>
          Gap{" "}
          <strong className="text-emerald-600">
            {total >= goal ? "+" : ""}
            {total - goal}
          </strong>
        </p>
        <Badge variant="outline" radius="full">
          21 day view
        </Badge>
      </div>
      <VolumeChart
        records={installs}
        colors={["#14b8a6", "#99f6e4"]}
        labels={["CLI", "MCP"]}
        className="aspect-auto min-h-0 w-full flex-1"
      />
    </Card>
  );
}

const tasks = [
  ["Scaffold Block", "build", "Start a layout from a short brief.", Blocks, "Stable", "12.4k"],
  ["Sync to Radix", "port", "Convert a Base UI component.", RefreshCw, "Beta", "3.1k"],
  ["Audit A11y", "audit", "Verify keyboard focus and labels.", Accessibility, "Stable", "8.7k"],
  ["Generate Docs", "docs", "Describe the props and usage.", BookOpen, "New", "820"],
  ["Refactor Block", "refactor", "Simplify a complex component.", Braces, "Stable", "5.6k"],
  ["Improve Block", "improve", "Review spacing and type.", Sparkles, "Stable", "4.3k"],
  ["Sync Registry", "sync", "Update the catalog manifest.", Database, "Stable", "9.2k"],
  ["Audit Perf", "perf", "Measure animation and layout cost.", Gauge, "Beta", "2.4k"],
  ["Lint Block", "lint", "Check styling and conventions.", CircleCheck, "Stable", "6.8k"],
  ["Publish Block", "publish", "Prepare a release preview.", Send, "Beta", "1.2k"],
] as const;

export function Workflows() {
  return (
    <Illustration
      active="Application"
      title="Workflows"
      detail="Sample agent skills for the registry. No commands run in this preview."
    >
      {tasks.map(([name, command, detail, icon, label, runs]) => (
        <CommandRow
          key={command}
          name={name}
          command={"bricklane " + command}
          detail={detail}
          icon={icon}
          label={label}
          stable={label === "Stable"}
          metric={runs + " runs"}
        />
      ))}
    </Illustration>
  );
}

const templates = [
  ["Dashboard", "Monitor daily operations.", LayoutDashboard, 18],
  ["SaaS Starter", "Set up a team workspace.", Users, 24],
  ["E-commerce", "Browse a complete store.", ShoppingCart, 32],
  ["AI Chat", "Start a conversation.", MessageSquare, 12],
  ["Admin Panel", "Manage access for your team.", Layers, 21],
  ["Landing", "Introduce a new product.", PanelsTopLeft, 8],
  ["Blog", "Write and edit stories.", FileText, 14],
  ["Portfolio", "Showcase recent projects.", UserRound, 6],
  ["Docs Site", "Organize guides by version.", BookOpen, 40],
  ["Pricing", "Compare plans and limits.", Wallet, 4],
  ["Auth Kit", "Set up a second factor.", LockKeyhole, 9],
  ["Analytics", "Explore usage patterns.", BarChart3, 16],
] as const;

export function Templates() {
  return (
    <Illustration active="Templates" title="Templates" detail="Sample starter projects">
      <div className="grid grid-cols-3 gap-4">
        {templates.map(([name, detail, icon, count], index) => (
          <RegistryTile
            key={name}
            name={name}
            detail={detail}
            icon={icon}
            index={index}
            label={count > 15 ? "Studio" : "Starter"}
            meta={"Next.js · " + count + " pages"}
          />
        ))}
      </div>
    </Illustration>
  );
}

export function Documentation() {
  return (
    <Illustration active="Settings">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BookOpen aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Documentation</EmptyTitle>
          <EmptyDescription>Coming soon</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </Illustration>
  );
}
