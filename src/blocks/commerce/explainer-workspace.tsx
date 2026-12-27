import {
  ArrowLeftRight,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Clock,
  FileCheck,
  MapPin,
  Package,
  ShoppingCart,
  Star,
  UserRoundCheck,
  UserRoundPlus,
  Users,
  Wallet,
} from "lucide-react";
import { Day, type DayProps } from "react-day-picker";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Calendar } from "@/components/ui/calendar";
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
import type { BlockProps } from "@/data/types";
import { ConsoleStats, Illustration, Meter, Person } from "./explainer-console";
import { TourPlayer, type TourStep } from "./explainer-player";
import { Demand, Headcount, Revenue } from "./explainer-workspace-charts";

const orders = [
  ["BL-2408", "Riley Miles", "Canvas roll", "Packed", 85, "$312", "Paid"],
  ["BL-2407", "Taylor Ford", "Field pack", "Sent", 100, "$489", "Paid"],
  ["BL-2406", "Emery Stone", "Utility box", "On hold", 35, "$149", "Review"],
  ["BL-2405", "Robin Dean", "Studio tray", "Picking", 59, "$238", "Pending"],
] as const;

export function Analytics() {
  return (
    <Illustration active="Overview" workspace="Orders">
      <ConsoleStats
        charts
        stats={[
          ["Net revenue", "$96,380", "this quarter", "+12%", Wallet],
          ["Units moved", "3,828", "this quarter", "+9%", Package],
          ["New buyers", "548", "this quarter", "+18%", UserRoundPlus],
          ["Cart recovery", "34%", "of carts", "-2%", ShoppingCart],
        ]}
      />
      <Revenue />
      <Card className="gap-2 rounded-2xl p-3">
        <h3 className="font-semibold">Order queue</h3>
        <Table className="[&_td]:py-1.5">
          <TableHeader>
            <TableRow>
              {["Order", "Customer", "Product", "Fulfillment", "Amount", "Status"].map((label) => (
                <TableHead key={label}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map(([id, name, product, stage, value, amount, status]) => (
              <TableRow key={id}>
                <TableCell>{id}</TableCell>
                <TableCell>
                  <Person name={name} detail="Online" />
                </TableCell>
                <TableCell>{product}</TableCell>
                <TableCell>
                  <Meter value={value} label={stage} />
                </TableCell>
                <TableCell>{amount}</TableCell>
                <TableCell>
                  <Badge
                    variant={status === "Paid" ? "success-light" : "warning-light"}
                    radius="full"
                  >
                    {status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </Illustration>
  );
}

const crew = [
  ["Morgan Reed", "Harbor North", 96, 3, 2],
  ["Sam Jensen", "East Route", 82, 4, 5],
  ["Harper Miles", "Inventory", 71, 3, 7],
  ["Avery Lake", "Ramp B", 89, 2, 3],
  ["Sky Moore", "West Route", 78, 4, 4],
  ["Fin Ellis", "Site Office", 95, 6, 2],
] as const;

const notices = [
  [ArrowLeftRight, "2 swap requests", "Finish by 3 PM"],
  [Users, "5 standby invitations", "North route"],
  [MapPin, "1 lead away", "Main gate"],
  [Clock, "Timecard review", "Before close"],
  [CalendarClock, "2 short shifts", "Afternoon"],
  [FileCheck, "Break audit", "Three teams"],
] as const;

export function Staffing() {
  return (
    <Illustration active="Planning" workspace="Crew">
      <ConsoleStats
        stats={[
          ["Open gaps", "9", "before start", "-4%", CalendarClock],
          ["Standby", "22", "available", "+4", Users],
          ["Swaps", "6%", "requests", "-2%", ArrowLeftRight],
          ["Site score", "4.7", "average", "+0.2", Star],
          ["Tenure", "153d", "median", "+8d", Clock],
        ]}
      />
      <div className="grid grid-cols-[1.6fr_1fr] gap-4">
        <Card className="gap-2 rounded-2xl p-3">
          <div>
            <h3 className="font-semibold">Coverage review</h3>
            <p className="text-muted-foreground">Team staffing by zone</p>
          </div>
          <Table className="[&_td]:py-2.5">
            <TableHeader>
              <TableRow>
                {["Crew lead", "Coverage", "Relief", "Handovers", "Status"].map((head) => (
                  <TableHead key={head}>{head}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {crew.map(([lead, zone, rate, hours, count]) => (
                <TableRow key={lead}>
                  <TableCell>
                    <Person name={lead} detail={zone} />
                  </TableCell>
                  <TableCell>
                    <Meter value={rate} label="assigned" />
                  </TableCell>
                  <TableCell>{hours}h</TableCell>
                  <TableCell>{count}</TableCell>
                  <TableCell>
                    <Badge variant={rate >= 85 ? "success-light" : "warning-light"} radius="full">
                      {rate >= 85 ? "Ready" : "Check"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <Card className="gap-0 divide-y rounded-2xl py-0">
          <div className="p-3">
            <h3 className="font-semibold">Action queue</h3>
            <p className="text-muted-foreground">Items due today</p>
          </div>
          {notices.map(([Icon, title, detail]) => (
            <Item key={title}>
              <ItemMedia>
                <IconTile variant="soft" className="text-emerald-600">
                  <Icon />
                </IconTile>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{title}</ItemTitle>
                <ItemDescription>{detail}</ItemDescription>
              </ItemContent>
            </Item>
          ))}
        </Card>
      </div>
      <Demand />
    </Illustration>
  );
}

const events: Record<number, string> = {
  3: "Riley off",
  9: "Team sync",
  13: "Check-in",
  15: "Design",
  16: "Panel",
  20: "Review",
  22: "Team sync",
  24: "Alex off",
  27: "Onboarding",
  29: "Workshop",
};

function TeamDay({ children, ...props }: DayProps) {
  const day = props.day.date.getDate();
  const event = props.modifiers.outside ? undefined : events[day];
  return (
    <Day {...props}>
      <span className="block text-end">{children}</span>
      {event && (
        <Badge variant={event.endsWith("off") ? "warning-light" : "success-light"} className="mt-3">
          {event}
        </Badge>
      )}
    </Day>
  );
}

export function People() {
  return (
    <Illustration
      active="People"
      workspace="Roster"
      title="Workforce overview"
      detail="Team size, open roles and time away."
    >
      <ConsoleStats
        stats={[
          ["Headcount", "183", "team members", "+6", Users],
          ["Open roles", "8", "active jobs", "+2", ClipboardCheck],
          ["Retention", "92%", "annualized", "+4%", UserRoundCheck],
          ["Absence", "1.8%", "this month", "-0.6%", CalendarDays],
        ]}
      />
      <div className="grid flex-1 grid-cols-[2fr_1fr] gap-4">
        <Card className="rounded-2xl p-2">
          <Calendar
            month={new Date(2026, 6, 1)}
            today={new Date(2026, 6, 8)}
            weekStartsOn={1}
            hideNavigation
            disableNavigation
            classNames={{
              root: "w-full",
              week: "flex w-full",
              day: "h-[115px] min-w-0 flex-1 border p-2 text-xs",
              today: "bg-emerald-500/10 font-bold",
              weekday: "flex-1 pb-3 text-muted-foreground",
              month_caption: "flex h-10 items-center font-medium",
            }}
            components={{ Day: TeamDay }}
          />
        </Card>
        <div className="grid grid-rows-[1fr_1.45fr] gap-4">
          <Card className="gap-5 rounded-2xl p-4">
            <div>
              <h3 className="font-semibold">Review cycle</h3>
              <p className="text-muted-foreground">Midyear team feedback</p>
            </div>
            <Meter value={45} label="9 of 20 completed" />
            <div className="grid grid-cols-3 gap-2">
              {["4 open", "3 self", "4 team"].map((label) => (
                <p key={label} className="rounded-md bg-muted px-1 py-7 text-center font-medium">
                  {label}
                </p>
              ))}
            </div>
          </Card>
          <Headcount />
        </div>
      </div>
    </Illustration>
  );
}

const steps: TourStep[] = [
  {
    title: "Design with ready-made blocks",
    summary:
      "Start with the pieces of a real dashboard. Combine the order queue, revenue chart and customer metrics in one layout, then adapt the labels to your team.",
    name: "Analytics and order queue",
    screen: <Analytics />,
  },
  {
    title: "Build with MCP workflows",
    summary:
      "Give your agent the component API and the shape of your records. Preview a staffing view with shift coverage and a queue for open requests.",
    name: "Crew coverage, action queue and shift demand",
    screen: <Staffing />,
  },
  {
    title: "Ship with agent skills",
    summary:
      "Use shared review instructions to check the finished screen. Walk through the team calendar, verify totals and test the compact layout.",
    name: "People dashboard and team calendar",
    screen: <People />,
  },
];

export default function WorkspaceTour({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <TourPlayer
        steps={steps}
        dwell={5000}
        vertical
        title="From Idea to UI"
        summary="See three examples of a working layout. Follow a purchase, review a crew schedule or plan the next team meeting."
      />
    </section>
  );
}
