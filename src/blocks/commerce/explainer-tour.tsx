import {
  BarChart3,
  Bell,
  Blocks,
  BookOpen,
  CalendarDays,
  Check,
  ClipboardList,
  Command,
  Database,
  Download,
  Grid2X2,
  Layers,
  LayoutDashboard,
  LockKeyhole,
  MessageCircle,
  MousePointer,
  PackagePlus,
  Palette,
  PanelTop,
  Puzzle,
  Search,
  SlidersHorizontal,
  Terminal,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Card } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ReactNode } from "react";
import type { BlockProps } from "@/data/types";
import { ConsoleStats, Illustration, Meter } from "./explainer-console";
import { TourPlayer, type TourStep } from "./explainer-player";

const blocks = [
  ["Order desk", LayoutDashboard, 96, "2.3", "4.2k", "Trending"],
  ["Plan picker", MousePointer, 84, "1.6", "3.5k", "Stable"],
  ["Customer list", Grid2X2, 72, "3.0", "2.7k", "Updated"],
  ["Account setup", LockKeyhole, 61, "1.2", "2.1k", "New"],
  ["Sales review", BarChart3, 55, "1.8", "1.8k", "Stable"],
  ["Team roster", Users, 42, "1.1", "1.5k", "Review"],
] as const;

const recent = [
  [PackagePlus, "Order desk updated", "2 hours ago"],
  [Database, "Customer list published", "Today"],
  [Workflow, "Workflow connected", "Today"],
  [PanelTop, "New layout added", "Yesterday"],
  [BookOpen, "Theme guide refreshed", "Yesterday"],
  [Layers, "Starter kit released", "Monday"],
] as const;

export function Overview({ footer }: { footer?: ReactNode }) {
  return (
    <Illustration
      active="Overview"
      title="Registry overview"
      detail="Sample library activity for the last seven days."
    >
      <ConsoleStats
        stats={[
          ["Blocks", "864", "examples", "+21", Layers],
          ["Components", "158", "parts", "+6", Puzzle],
          ["Templates", "18", "starter kits", "+2", PanelTop],
          ["Installs", "91k", "this month", "+11%", Download],
          ["Agent calls", "38k", "tool runs", "+8%", Command],
        ]}
      />
      <div className="grid grid-cols-[1.55fr_1fr] gap-4">
        <Card className="gap-0 rounded-2xl py-0">
          <div className="flex items-center justify-between border-b p-3">
            <div>
              <h4 className="font-medium">Popular blocks</h4>
              <p className="text-muted-foreground">Relative installs this week</p>
            </div>
            <Badge variant="focus-light" radius="full">
              {blocks.length} blocks
            </Badge>
          </div>
          <Table className="[&_td]:p-3">
            <TableHeader>
              <TableRow>
                {["Block", "Installs", "Version", "Uses", "Status"].map((label) => (
                  <TableHead key={label}>{label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {blocks.map(([label, Icon, usage, version, uses, status], index) => (
                <TableRow key={label}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <IconTile
                        size="sm"
                        variant="soft"
                        className={index % 2 ? "text-violet-500" : "text-sky-500"}
                      >
                        <Icon />
                      </IconTile>
                      {label}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Meter label="of peak" value={usage} />
                  </TableCell>
                  <TableCell>v{version}</TableCell>
                  <TableCell>{uses}</TableCell>
                  <TableCell>
                    <Badge variant={index % 2 ? "outline" : "success-light"} radius="full">
                      {status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Card className="gap-0 divide-y rounded-2xl py-0">
          <div className="p-3">
            <h4 className="font-medium">Recent activity</h4>
            <p className="text-muted-foreground">Library updates</p>
          </div>
          {recent.map(([Icon, name, when]) => (
            <Item key={name}>
              <ItemMedia>
                <IconTile>
                  <Icon />
                </IconTile>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{name}</ItemTitle>
                <ItemDescription>{when}</ItemDescription>
              </ItemContent>
              <Badge variant="outline" radius="full">
                Logged
              </Badge>
            </Item>
          ))}
        </Card>
      </div>
      {footer}
    </Illustration>
  );
}

const categories = [
  ["Data grids", "Sort, group and filter records.", Grid2X2, 23],
  ["Charts", "Compare revenue and traffic.", BarChart3, 16],
  ["Calendar", "Plan meetings and shifts.", CalendarDays, 9],
  ["Forms", "Collect and validate input.", SlidersHorizontal, 38],
  ["Overlays", "Confirm an action or open a panel.", Layers, 14],
  ["Notifications", "Show progress and alerts.", Bell, 8],
  ["Navigation", "Move between workspace areas.", PanelTop, 22],
  ["Search", "Find a record or action.", Search, 12],
  ["Chat", "Build conversation views.", MessageCircle, 16],
  ["Uploads", "Add files from a local folder.", Download, 6],
  ["Buttons", "Group actions and toggles.", MousePointer, 21],
  ["Authentication", "Verify access and sign in.", LockKeyhole, 12],
] as const;

const tones = [
  "text-sky-500",
  "text-emerald-500",
  "text-amber-500",
  "text-teal-500",
  "text-violet-500",
  "text-rose-500",
];

export function RegistryTile({
  name,
  detail,
  icon: Icon,
  index,
  label,
  meta,
}: {
  name: string;
  detail: string;
  icon: LucideIcon;
  index: number;
  label?: string;
  meta: string;
}) {
  return (
    <Card className="gap-6 rounded-2xl p-3">
      <div className="flex items-start justify-between">
        <IconTile variant="soft" className={tones[index % tones.length]}>
          <Icon />
        </IconTile>
        {label && (
          <Badge variant="outline" radius="full">
            {label}
          </Badge>
        )}
      </div>
      <div>
        <h4 className="text-base font-semibold">{name}</h4>
        <p className="mt-1 text-muted-foreground">{detail}</p>
      </div>
      <p className="text-muted-foreground">{meta}</p>
    </Card>
  );
}

export function Components({ expanded = false }: { expanded?: boolean }) {
  return (
    <Illustration active="Components" title="Components" detail="Browse the library by category.">
      <div className="grid grid-cols-3 gap-4">
        {categories
          .slice(0, expanded ? categories.length : 9)
          .map(([name, detail, Icon, count], index) => (
            <RegistryTile
              key={name}
              name={name}
              detail={detail}
              icon={Icon}
              index={index}
              label={index % 3 === 0 ? "Popular" : undefined}
              meta={count + " components · " + count * 430 + " installs"}
            />
          ))}
      </div>
    </Illustration>
  );
}

const installs = [
  ["Table", "table", "Review records in rows and columns.", Grid2X2],
  ["Sidebar", "sidebar", "Add a collapsible navigation rail.", LayoutDashboard],
  ["Field", "field", "Pair inputs with labels and hints.", ClipboardList],
  ["Card", "card", "Group related details in one surface.", PanelTop],
  ["Chart", "chart", "Visualize sample data.", BarChart3],
  ["Calendar", "calendar", "Choose a date or a range.", CalendarDays],
  ["Command", "command", "Search actions by name.", Terminal],
] as const;

export function CommandRow({
  name,
  detail,
  icon: Icon,
  command,
  stable,
  label,
  metric,
}: {
  name: string;
  detail: string;
  icon: LucideIcon;
  command: string;
  stable: boolean;
  label: string;
  metric: string;
}) {
  return (
    <Item variant="outline" className="bg-card py-3">
      <ItemMedia>
        <IconTile variant="frame" size="sm">
          <Icon />
        </IconTile>
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          {name}
          <code className="rounded-md bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
            {command}
          </code>
        </ItemTitle>
        <ItemDescription>{detail}</ItemDescription>
      </ItemContent>
      <div className="space-y-1 text-end">
        <Badge variant={stable ? "success-light" : "warning-light"} radius="full">
          {label}
        </Badge>
        <p className="text-muted-foreground">{metric}</p>
      </div>
    </Item>
  );
}

export function Installation() {
  return (
    <Illustration
      active="Application"
      title="Install"
      detail="Example commands for a local project. Nothing runs in this preview."
    >
      {installs.map(([name, item, detail, Icon], index) => (
        <CommandRow
          key={item}
          name={name}
          detail={detail}
          icon={Icon}
          command={"shadcn add " + item}
          stable={index < 4}
          label={index < 4 ? "Added" : "Planned"}
          metric={24 - index * 3 + "k installs"}
        />
      ))}
    </Illustration>
  );
}

const tools = [
  ["Relay", "Post release notes to the team channel.", MessageCircle],
  ["Ledger", "Check payment status and payouts.", ClipboardList],
  ["Stone", "Sync customer records and events.", Database],
  ["Loomer", "Track each automation run.", Workflow],
  ["Meetings", "Collect notes and next steps.", Users],
  ["Sketchbook", "Coordinate palette changes.", Palette],
  ["Pulse", "Review user comments.", Bell],
  ["Archive", "Index internal documents.", BookOpen],
  ["Beacon", "Publish service updates.", Blocks],
  ["Shift desk", "Keep the team roster up to date.", CalendarDays],
  ["Cabinet", "Share project files with your team.", Layers],
  ["Huddle", "Capture notes from team reviews.", Users],
] as const;

export function Connections({ expanded = false }: { expanded?: boolean }) {
  return (
    <Illustration
      active="Settings"
      title="Integrations"
      detail="Example connections for the release workflow."
    >
      <div className="grid grid-cols-3 gap-4">
        {tools.slice(0, expanded ? tools.length : 9).map(([name, detail, Icon], index) => (
          <Card key={name} className="gap-4 rounded-2xl py-0">
            <div className="flex items-center gap-3 px-4 pt-5">
              <IconTile variant="soft" className={tones[index % tones.length]}>
                <Icon />
              </IconTile>
              <h4 className="font-medium">{name}</h4>
            </div>
            <p className="min-h-12 px-4 text-muted-foreground">{detail}</p>
            <div className="flex items-center justify-between border-t p-3">
              <span>Demo connection</span>
              {index % 3 === 1 ? (
                <Badge variant="outline">Offline</Badge>
              ) : (
                <Badge variant="success-light">
                  <Check />
                  Connected
                </Badge>
              )}
            </div>
          </Card>
        ))}
      </div>
    </Illustration>
  );
}

const steps: TourStep[] = [
  {
    title: "Set Up Bricklane",
    summary: "Select a library and a style for your project.",
    name: "Registry overview and popular blocks",
    screen: <Overview />,
  },
  {
    title: "Pick Your UI",
    summary: "Browse examples to find the right controls.",
    name: "Component category grid",
    screen: <Components />,
  },
  {
    title: "Add with CLI",
    summary: "Check the command for each component.",
    name: "Example CLI installation list",
    screen: <Installation />,
  },
  {
    title: "Fit and Ship",
    summary: "Connect your data and verify each integration.",
    name: "Sample integration connections",
    screen: <Connections />,
  },
];

export default function ProductTour({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <TourPlayer
        steps={steps}
        dwell={6000}
        title="From Idea to UI"
        summary="Choose a starting point, review the install steps and connect your data. Follow the four steps in this sample project."
      />
    </section>
  );
}
