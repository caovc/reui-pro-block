import type { ReactNode } from "react";
import {
  ArrowUpRight,
  Box,
  ChartColumn,
  CodeXml,
  Component,
  Diamond,
  Feather,
  Orbit,
  PanelLeft,
  Sparkles,
  Triangle,
  type LucideIcon,
} from "lucide-react";
import { BrandGlyph } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Separator } from "@/components/ui/separator";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import "../reference.css";
import "./launch-layout.css";

export function Split({
  block,
  children,
  className,
}: {
  block: BlockMeta;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={block.name}
      className={cn(
        "reui-reference @container flex min-h-svh items-center overflow-clip px-4 py-12",
        className,
      )}
    >
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 *:min-w-0 @5xl:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

export function ProductBadge({
  children,
  cloud = false,
  quiet = false,
}: {
  children: ReactNode;
  cloud?: boolean;
  quiet?: boolean;
}) {
  return (
    <Badge
      radius="full"
      size="xl"
      variant={quiet ? "secondary" : "outline"}
      className={cn("h-7", quiet && "bg-black/15 text-inherit")}
    >
      <BrandGlyph className={cn("size-3.5", cloud && "text-sky-600")} />
      {children}
    </Badge>
  );
}

export function StatusBadge({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <Badge
      variant="outline"
      radius="full"
      size="xl"
      className={cn("h-7", dark && "border-transparent bg-white/10 text-inherit")}
    >
      <span className="size-1.5 rounded-full bg-emerald-500" />
      {children}
      <ArrowUpRight className="size-3.5" />
    </Badge>
  );
}

export function AgentTools() {
  return (
    <ul aria-label="Agent tools" className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">
      {[
        { icon: PanelLeft, name: "MCP-ready" },
        { icon: Sparkles, name: "Agent Skills" },
      ].map(({ icon: Icon, name }) => (
        <li key={name} className="flex items-center gap-2">
          <IconTile variant="soft" className="text-inherit after:bg-black/20">
            <Icon className="size-4" />
          </IconTile>
          {name}
        </li>
      ))}
    </ul>
  );
}

const marks: [string, LucideIcon, string][] = [
  ["Pinebeam", Triangle, "text-emerald-500"],
  ["Rivetly", Orbit, "text-rose-500"],
  ["Gridmere", Component, "text-violet-500"],
  ["Oaken", Feather, "text-sky-500"],
  ["Dapple", Box, "text-amber-500"],
  ["Loftkey", Diamond, "text-blue-500"],
  ["Moss Arc", CodeXml, "text-teal-500"],
  ["Bluepeak", ChartColumn, "text-cyan-600"],
];

// Local sample names and Lucide symbols keep the lineup independent of
// registered third-party marks and avoid implying endorsements.
export function BrandRow({ label, color = false }: { label: string; color?: boolean }) {
  return (
    <div className="grid max-w-md gap-3">
      <Separator className={cn("mb-3", !color && "bg-white/10")} />
      <p className={cn("text-sm", color ? "text-muted-foreground" : "opacity-70")}>{label}</p>
      <ul aria-label="Example tools" className="flex flex-wrap items-center gap-x-5 gap-y-3">
        {marks.slice(0, color ? 8 : 4).map(([name, Icon, tint], index) => (
          <li
            key={name}
            className={cn(
              "flex items-center gap-1 text-base font-bold tracking-tight",
              index % 3 === 1 && "font-mono tracking-tighter",
              index % 3 === 2 && "italic",
            )}
          >
            <Icon className={cn("size-4", color && tint)} aria-hidden="true" strokeWidth={2.75} />
            {name}
          </li>
        ))}
      </ul>
    </div>
  );
}
