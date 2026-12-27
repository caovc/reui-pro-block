import { useId, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, Layers, Plus, Users } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function Access() {
  const [decision, choose] = useState("");
  return (
    <div className="grid justify-items-center gap-2 p-4 text-center text-sm">
      <IconTile size="sm" variant="soft">
        <Layers />
      </IconTile>
      <h3 className="font-semibold">Allow preview access?</h3>
      <p className="text-xs text-muted-foreground">
        Let the sample project read the component list.
      </p>
      {decision ? (
        <div className="flex items-center gap-2">
          <p role="status">Access {decision}.</p>
          <Button size="sm" variant="outline" onClick={() => choose("")}>
            Reset
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => choose("declined")}>
            Decline
          </Button>
          <Button size="sm" onClick={() => choose("allowed")}>
            Allow
          </Button>
        </div>
      )}
    </div>
  );
}

export function Tasks() {
  const [period, setPeriod] = useState("Month");
  const counts = period === "Month" ? [23, 14, 7, 46] : [9, 5, 2, 12];
  const total = counts.reduce((sum, count) => sum + count, 0);
  return (
    <div className="space-y-4 p-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Tasks</h3>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger size="sm" aria-label="Summary period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Month">Month</SelectItem>
            <SelectItem value="Week">Week</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Progress value={(counts[3] * 100) / total} aria-label="Done" />
      <div className="grid grid-cols-4 gap-2">
        {["Open", "Active", "Review", "Done"].map((title, index) => (
          <div className="rounded-md bg-muted px-0.5 py-2 text-center text-xs" key={title}>
            <strong className="block text-sm">{counts[index]}</strong>
            {title}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Totals() {
  return (
    <Frame className="grid grid-cols-2 gap-1 p-1 @sm:grid-cols-4">
      {[
        ["Orders", "9,340"],
        ["New", "218"],
        ["Sales", "$83k"],
        ["Buyers", "684"],
      ].map(([label, value]) => (
        <FramePanel key={label} className="grid gap-1 p-2">
          <span className="text-xs text-muted-foreground">{label}</span>
          <strong>{value}</strong>
          <Badge size="xs" variant="success-light">
            <ArrowUpRight />
            Up
          </Badge>
        </FramePanel>
      ))}
    </Frame>
  );
}

export function Team() {
  const [added, setAdded] = useState(false);
  return (
    <Empty className="gap-3 p-4">
      <AvatarGroup>
        {["EB", "AL", "SK"].map((initials) => (
          <Avatar key={initials}>
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
      <EmptyHeader>
        <EmptyTitle>{added ? "3 demo members" : "No team members"}</EmptyTitle>
        <EmptyDescription>
          {added
            ? "Everyone can now review this example."
            : "Invite your sample team to the project."}
        </EmptyDescription>
      </EmptyHeader>
      <Button size="sm" onClick={() => setAdded(!added)}>
        {added ? <Check /> : <Users />}
        {added ? "Undo" : "Invite members"}
      </Button>
    </Empty>
  );
}

export function Actions() {
  const [view, setView] = useState("Default");
  return (
    <ButtonGroup aria-label="Layout actions">
      <Button size="sm" variant="outline" onClick={() => setView("Default")}>
        Reset
      </Button>
      <Button size="sm" variant="outline" onClick={() => setView("Group")}>
        {view}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline" aria-label="Layout options">
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {["Group", "Sort", "Filter"].map((name) => (
            <DropdownMenuItem key={name} onSelect={() => setView(name)}>
              {name}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}

export function Activity() {
  return (
    <Tabs defaultValue="Month" className="gap-2 p-3">
      <TabsList className="h-6 w-full" aria-label="Trend period">
        {["Week", "Month", "Year"].map((value) => (
          <TabsTrigger className="text-xs" value={value} key={value}>
            {value}
          </TabsTrigger>
        ))}
      </TabsList>
      {[
        ["Week", "85", "0,44 24,15 48,22 78,16 105,28 145,12 172,29 200,7"],
        ["Month", "1,578", "0,46 24,35 42,38 68,27 90,30 107,10 130,23 160,12 182,15 200,2"],
        ["Year", "8,542", "0,27 28,48 55,25 86,36 140,11 166,26 200,10"],
      ].map(([label, value, points]) => (
        <TabsContent value={label} key={label}>
          <strong>{value} km</strong>
          <svg className="w-full text-emerald-500" viewBox="0 0 200 52" aria-hidden="true">
            <polyline points={points} fill="none" stroke="currentColor" strokeWidth={2} />
          </svg>
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function Method() {
  const id = useId();
  return (
    <div className="grid gap-2 p-3 text-xs">
      <span className="font-semibold">Payment method</span>
      <RadioGroup defaultValue="Card" aria-label="Payment method">
        {["Card", "Wallet", "Transfer"].map((name) => (
          <div className="flex items-center gap-2" key={name}>
            <RadioGroupItem id={id + name} value={name} />
            <label htmlFor={id + name}>{name}</label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
}

export function Adoption() {
  const seats = 25;
  const enabled = 21;
  return (
    <div className="grid gap-1 p-3 text-xs">
      <div className="flex items-center justify-between">
        Feature adoption
        <Plus className="size-3" />
      </div>
      <strong className="text-xl">{(enabled / seats) * 100}%</strong>
      <div
        className="grid grid-cols-5 gap-0.5"
        aria-label={enabled + " of " + seats + " seats active"}
      >
        {Array.from({ length: seats }, (_, index) => (
          <span
            className={index < enabled ? "h-1 rounded bg-indigo-500" : "h-1 rounded bg-muted"}
            key={index}
          />
        ))}
      </div>
    </div>
  );
}
