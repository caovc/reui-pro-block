import { useState } from "react";
import {
  BookOpen,
  Box,
  CalendarDays,
  CircleCheck,
  CodeXml,
  Database,
  Globe,
  Grid2X2,
  Layers,
  MessageSquare,
  PlugZap,
  Search,
  ShieldCheck,
  Sparkles,
  Terminal,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import type { BlockProps } from "@/data/types";
import { LaunchAction } from "./launch-actions";
import { Split } from "./launch-layout";
import { changeConnection } from "./launch-model";
import { Ground } from "./launch-scene";

const tools: [name: string, icon: LucideIcon, x: number, y: number, color: string, hint: string][] =
  [
    ["Registry", Layers, 100, 116, "#2dd4bf", "Two sample blocks added"],
    ["Code", CodeXml, 228, 92, "#34d399", "Review updated"],
    ["Deploy", Globe, 356, 68, "#a78bfa", "Preview available"],
    ["Security", ShieldCheck, 548, 118, "#fb923c", "Three checks complete"],
    ["AI", Sparkles, 423, 143, "#818cf8", "Draft ready"],
    ["Automation", Zap, 296, 168, "#ef4444", "Queue cleared"],
    ["CLI", Terminal, 168, 192, "#0ea5e9", "Version checked"],
    ["Calendar", CalendarDays, 41, 220, "#fbbf24", "Team meeting added"],
    ["Chat", MessageSquare, 82, 294, "#60a5fa", "New comment"],
    ["Data", Database, 210, 270, "#fb7185", "12 example rows imported"],
    ["Docs", BookOpen, 337, 245, "#2dd4bf", "Guide refreshed"],
  ];

type Hub = { selected: string[]; toggle: (name: string) => void };

function Catalog({ selected, toggle }: Hub) {
  const [query, setQuery] = useState("");
  const shown = tools.filter(([name]) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) setQuery("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant="secondary" size="lg" className="bg-white/10 text-white hover:bg-white/20">
          <Grid2X2 data-icon="inline-start" />
          Browse integrations
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[88dvh] overflow-auto">
        <DialogHeader className="pe-6">
          <DialogTitle>Integrations</DialogTitle>
          <DialogDescription>
            Use the switches to change the local preview. No accounts are linked.
          </DialogDescription>
        </DialogHeader>
        <InputGroup>
          <InputGroupInput
            placeholder="Search integrations"
            aria-label="Search integrations"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
        </InputGroup>
        {shown.length ? (
          <ItemGroup aria-label="Demo connections" className="gap-0 divide-y">
            {shown.map(([name, Icon, , , color, hint]) => (
              <Item key={name} role="listitem" className="flex-nowrap rounded-none px-0">
                <ItemMedia>
                  <IconTile variant="soft" style={{ color }}>
                    <Icon />
                  </IconTile>
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle>{name}</ItemTitle>
                  <ItemDescription>{hint}</ItemDescription>
                </ItemContent>
                <Switch
                  aria-label={name}
                  checked={selected.includes(name)}
                  onCheckedChange={() => toggle(name)}
                />
              </Item>
            ))}
          </ItemGroup>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No integrations found</EmptyTitle>
            </EmptyHeader>
            <Button size="sm" variant="outline" onClick={() => setQuery("")}>
              Clear search
            </Button>
          </Empty>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ToolScene({ selected, toggle }: Hub) {
  return (
    <div className="relative aspect-[620/500]" role="group" aria-label="Integration tiles">
      <Ground caption="Tools for Every Stack" />
      <TooltipProvider>
        {tools.map(([name, Icon, x, y, color, hint], index) => (
          <Tooltip key={name}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                aria-label={name}
                aria-pressed={selected.includes(name)}
                className="launch-tool absolute h-[16%] w-[13%] -translate-x-1/2 -translate-y-1/2 border-0 p-0 hover:bg-transparent focus-visible:ring-teal-300 dark:hover:bg-transparent"
                style={{ left: (x / 620) * 100 + "%", top: (y / 500) * 100 + "%" }}
                onClick={() => toggle(name)}
              >
                <svg viewBox="0 0 82 80" className="size-full overflow-visible" aria-hidden="true">
                  <g className="launch-floating" style={{ animationDelay: -(index % 5) + "s" }}>
                    <path
                      d="M2 23V52Q2 54 6 57L36 75Q41 78 46 75L76 57Q80 54 80 52V23Z"
                      stroke="#191b1d"
                      fill="#050506"
                    />
                    <path
                      className="launch-key"
                      d="M5 20 36 2Q41 -1 46 2L77 20Q83 23 77 26L46 44Q41 47 36 44L5 26Q-1 23 5 20Z"
                      stroke="#3b3c3d"
                      fill="#08090a"
                    />
                    <g
                      color={color}
                      transform="translate(41 23) scale(1 .65) rotate(45) translate(-13 -13)"
                    >
                      <Icon className="size-[26px]" strokeWidth={3} />
                    </g>
                  </g>
                </svg>
              </Button>
            </TooltipTrigger>
            <TooltipContent className="reui-reference" sideOffset={5}>
              {name} · {hint}
            </TooltipContent>
          </Tooltip>
        ))}
      </TooltipProvider>
    </div>
  );
}

export default function IntegrationHero({ block }: BlockProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [last, setLast] = useState("");
  function toggle(name: string) {
    setSelected((previous) => changeConnection(previous, name));
    setLast(name);
  }
  return (
    <Split block={block} className="launch-night">
      <div className="relative z-10 grid gap-7">
        <Badge variant="outline" radius="full" size="xl" className="h-7 border-white/15 text-white">
          Your Ecosystem
        </Badge>
        <h1 className="max-w-md text-3xl font-semibold tracking-[-0.035em] @3xl:text-5xl">
          Connect Your Developer Stack
        </h1>
        <p className="max-w-md text-white/70">
          Bring your development tools into one MCP workflow. Try a sample connection and see where
          agents can use your services.
        </p>
        <div className="flex flex-wrap gap-4">
          <LaunchAction kind="connect" className="bg-blue-600 text-white hover:bg-blue-500">
            <PlugZap data-icon="inline-start" />
            Connect MCP
          </LaunchAction>
          <Catalog selected={selected} toggle={toggle} />
        </div>
        <Separator className="max-w-md bg-white/10" />
        <ul className="flex flex-wrap gap-x-5 gap-y-3 text-sm">
          {["Demo integrations", "Agent ready", "Open standards"].map((label) => (
            <li key={label} className="flex items-center gap-1.5">
              <CircleCheck className="size-4 text-emerald-400" />
              {label}
            </li>
          ))}
        </ul>
        {last && (
          <p role="status" className="flex items-center gap-2 text-sm text-white/80">
            <Box className="size-4" />
            {last} {selected.includes(last) ? "connected" : "disconnected"} in this preview.
          </p>
        )}
      </div>
      <ToolScene selected={selected} toggle={toggle} />
    </Split>
  );
}
