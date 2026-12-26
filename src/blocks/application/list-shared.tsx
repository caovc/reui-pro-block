// Adapted from the free ReUI Frame, Item and Badge compositions (c-frame-1,
// c-item-2/5, c-badge-4). MIT (c) Keenthemes.
import { TrendingDown, TrendingUp } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import { FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export function ListSurface({
  children,
  title,
  width = "max-w-md",
}: {
  children: ReactNode;
  title: string;
  width?: string;
}) {
  return (
    <div className="reui-reference grid min-h-svh place-items-center p-6 max-[359px]:px-3">
      <section aria-label={title} className={cn("w-full min-w-0 text-sm", width)}>
        {children}
      </section>
    </div>
  );
}

export function ListHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <FramePanel fit className="flex flex-wrap items-center justify-between gap-2 p-3.5">
      <h2 className="text-base font-medium">{title}</h2>
      {children}
    </FramePanel>
  );
}

export function PeriodTabs({ label }: { label: string }) {
  return (
    <TabsList aria-label={label} className="h-8 shrink-0">
      <TabsTrigger value="weekly">Weekly</TabsTrigger>
      <TabsTrigger value="all">All Time</TabsTrigger>
    </TabsList>
  );
}

export function Delta({ value }: { value: number }) {
  return (
    <Badge
      variant={value < 0 ? "destructive-light" : "success-light"}
      className="shrink-0 tabular-nums"
    >
      {value < 0 ? <TrendingDown /> : <TrendingUp />}
      <span className="sr-only">{value < 0 ? "Down" : "Up"}</span>
      {Math.abs(value)}%
    </Badge>
  );
}

export function InitialTile({
  name,
  color,
  circle = false,
  small = false,
}: {
  name: string;
  color: string;
  circle?: boolean;
  small?: boolean;
}) {
  return (
    <IconTile
      aria-hidden="true"
      radius={circle ? "full" : "default"}
      size={small ? "sm" : "default"}
      variant="solid"
      className={cn(
        "shrink-0 border-2 border-background font-semibold text-white shadow-sm",
        small ? "text-xs" : "text-sm",
        color,
      )}
    >
      {name.slice(0, 1)}
    </IconTile>
  );
}
