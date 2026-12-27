import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
  Activity,
  BarChart3,
  Blocks,
  Boxes,
  CalendarDays,
  ChevronRight,
  LayoutDashboard,
  PanelsTopLeft,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const registryMenu = [
  ["Overview", LayoutDashboard],
  ["Blocks", Blocks],
  ["Marketing", null],
  ["Application", null],
  ["Commerce", null],
  ["Components", Boxes],
  ["Templates", PanelsTopLeft],
  ["Analytics", BarChart3],
  ["Settings", Settings],
] as const;

const teamMenu = [
  ["Overview", LayoutDashboard],
  ["People", Users],
  ["Directory", null],
  ["Invitations", null],
  ["Roles", null],
  ["Planning", CalendarDays],
  ["Security", ShieldCheck],
  ["Billing", Wallet],
  ["Settings", Settings],
] as const;

// A fixed design canvas keeps these non-interactive illustrations legible at
// full size. The tab panel and the interactive demo stay at the actual width.
export function Illustration({
  children,
  active,
  workspace = "Registry",
  title,
  detail,
}: {
  children: ReactNode;
  active: string;
  workspace?: string;
  title?: string;
  detail?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const outer = host.current;
    const inner = canvas.current;
    if (!outer || !inner) return;
    const scale = () => {
      inner.style.transform = "scale(" + outer.getBoundingClientRect().width / 1400 + ")";
    };
    scale();
    const observer = new ResizeObserver(scale);
    observer.observe(outer);
    return () => observer.disconnect();
  }, []);

  const registry = workspace === "Registry";
  return (
    <div className="explainer-screen">
      <div ref={host} className="absolute inset-0">
        <div
          ref={canvas}
          dir="ltr"
          className={cn(
            "absolute start-0 top-0 flex h-[1000px] w-[1400px] origin-top-left flex-col overflow-hidden rounded-2xl border bg-background text-sm text-foreground",
            registry && "p-1.5 shadow-2xl",
          )}
        >
          <div className="flex h-10 shrink-0 items-center gap-3 rounded-t-xl border bg-card px-3">
            <BrandMark className="size-6" />
            <span className="font-medium">Bricklane</span>
            <ChevronRight className="size-4 text-muted-foreground" />
            <span>{workspace}</span>
            <ChevronRight className="size-4 text-muted-foreground" />
            <span>Preview</span>
            <Badge variant="outline" radius="full" className="ms-auto">
              <Activity />
              Sample data
            </Badge>
          </div>
          <div className="flex min-h-0 flex-1 rounded-b-xl border-x border-b bg-muted/40">
            <aside className="flex w-56 shrink-0 flex-col gap-1 border-e p-2">
              <div className="flex items-center gap-2 rounded-lg border bg-card p-2 text-muted-foreground">
                <Search className="size-4" />
                Search<Kbd className="ms-auto">⌘K</Kbd>
              </div>
              <p className="px-2 py-2 text-xs text-muted-foreground">Workspace</p>
              {(registry ? registryMenu : teamMenu).map(([label, Icon]) => (
                <div
                  key={label}
                  data-current={active === label}
                  className={cn(
                    "flex items-center gap-2 rounded-lg p-2 text-muted-foreground",
                    !Icon && "ms-4 border-s ps-4",
                    active === label && "bg-muted font-semibold text-foreground",
                  )}
                >
                  {Icon && <Icon className="size-4" />}
                  {label}
                  {Icon && active !== label && <ChevronRight className="ms-auto size-3" />}
                </div>
              ))}
              <Card className="mt-auto gap-1 p-3">
                <strong>Theme preview</strong>
                <p className="text-muted-foreground">Explore your local palette.</p>
                <div className="mt-2 h-16 rounded-lg bg-linear-to-tr from-sky-500 via-violet-400 to-amber-300" />
              </Card>
            </aside>
            <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
              {title && (
                <div>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-muted-foreground">{detail}</p>
                </div>
              )}
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type Metric = [name: string, value: string, label: string, change: string, icon: LucideIcon];

export function ConsoleStats({ stats, charts = false }: { stats: Metric[]; charts?: boolean }) {
  const colors = [
    "text-sky-500",
    "text-emerald-500",
    "text-amber-500",
    "text-violet-500",
    "text-rose-500",
  ];
  return (
    <div className="grid auto-cols-fr grid-flow-col gap-3">
      {stats.map(([name, value, label, change, Icon], index) => (
        <Card key={name} className="relative gap-4 rounded-2xl p-3">
          <div className="flex items-center gap-2">
            <IconTile variant="soft" size="sm" className={colors[index]}>
              <Icon />
            </IconTile>
            <span className="text-base font-semibold">{name}</span>
          </div>
          <div>
            <strong className="block text-3xl font-semibold tracking-tight">{value}</strong>
            <div className="flex items-center justify-between gap-1 text-muted-foreground">
              {label}
              <Badge
                variant={change.startsWith("-") ? "warning-light" : "success-light"}
                radius="full"
              >
                {change}
              </Badge>
            </div>
          </div>
          {charts && (
            <div className={cn("absolute end-4 top-12 flex h-9 items-end gap-1", colors[index])}>
              {[28, 50, 38, 74, 42, 62, 70, 60, 70, 85, 95].map((height, i) => (
                <span
                  key={i}
                  className="w-1.5 bg-current"
                  style={{ height: ((height + index * 7) % 100) + "%" }}
                />
              ))}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}

export function Person({ name, detail }: { name: string; detail: string }) {
  const initials = name
    .split(" ")
    .map((part) => part[0])
    .join("");
  return (
    <div className="flex items-center gap-2">
      <Avatar>
        <AvatarFallback>{initials}</AvatarFallback>
      </Avatar>
      <div>
        <p className="font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

export function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-36 space-y-1">
      <span className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <strong className="text-sm text-foreground">{value}%</strong>
        {label}
      </span>
      <Progress
        aria-label={label}
        value={value}
        className={cn(
          "h-1.5",
          value >= 85
            ? "[&_[data-slot=progress-indicator]]:bg-emerald-500"
            : "[&_[data-slot=progress-indicator]]:bg-violet-500",
        )}
      />
    </div>
  );
}
