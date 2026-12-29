import { CalendarDays, ChevronDown, ListChecks, RefreshCw } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { BlockProps } from "@/data/types";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Frame, FrameHeader, FrameTitle, FrameDescription } from "@/components/reui/frame";
import { cn } from "@/lib/utils";
import GridBlock from "./grid";

export function FleetFrame({
  title,
  description,
  actions,
  children,
  className,
  flush = false,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <Frame role="region" aria-label={title} dense={flush} className={cn("min-w-0", className)}>
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-3 py-2">
        <div className="space-y-0.5">
          <FrameTitle>
            <h2>{title}</h2>
          </FrameTitle>
          {description && <FrameDescription className="text-xs">{description}</FrameDescription>}
        </div>
        {actions}
      </FrameHeader>
      {children}
    </Frame>
  );
}

export function FleetRange({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline">
          <CalendarDays />
          {value}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="reui-reference" align="end">
        <DropdownMenuGroup>
          {options.map((option) => (
            <DropdownMenuItem key={option} onSelect={() => onChange(option)}>
              {option}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Retain the previous dashboard's local run queue and CSV access without
// putting a second grid in the initial report or its keyboard order.
export function QueueTools({
  block,
  refresh,
}: {
  block: BlockProps["block"];
  refresh?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            <ListChecks /> Manage run queue <ChevronDown className={cn(open && "rotate-180")} />
          </Button>
        </CollapsibleTrigger>
        {refresh && (
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={refresh}>
            <RefreshCw /> Refresh
          </Button>
        )}
      </div>
      <CollapsibleContent className="mt-3 min-w-0">
        <GridBlock
          block={{ ...block, group: "data-grid", category: "base", name: "Agent run queue" }}
        />
      </CollapsibleContent>
    </Collapsible>
  );
}
