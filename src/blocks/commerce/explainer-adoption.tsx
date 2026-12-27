import { useState } from "react";
import { ArrowUpRight, LayoutPanelLeft, Sparkles, Workflow } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { cn } from "@/lib/utils";
import { ActionDialog } from "./demo-console";

export function StartBuilding({
  footer = false,
  closer = false,
  outline = false,
  onOpenChange,
}: {
  footer?: boolean;
  closer?: boolean;
  outline?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  function show(button: HTMLButtonElement) {
    setAnchor(button);
    changeOpen(true);
  }
  function changeOpen(next: boolean) {
    setOpen(next);
    onOpenChange?.(next);
  }
  const label = closer ? "Take a closer look" : "Start building";
  return (
    <>
      {footer ? (
        <Button
          size="sm"
          variant="outline"
          className="w-full shadow-none"
          aria-haspopup="dialog"
          onClick={(event) => show(event.currentTarget)}
        >
          {label}
        </Button>
      ) : (
        <Badge
          asChild
          size="xl"
          radius="full"
          variant={outline ? "outline" : "secondary"}
          className="h-7 cursor-pointer hover:brightness-95"
        >
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={(event) => show(event.currentTarget)}
          >
            {outline && <Sparkles className="size-3.5" />}
            {label}
            {outline && <ArrowUpRight className="size-3.5" />}
          </button>
        </Badge>
      )}
      <ActionDialog open={open} onOpenChange={changeOpen} returnTo={anchor} />
    </>
  );
}

export function Highlights({ framed = false }: { framed?: boolean }) {
  const benefits = [
    {
      icon: LayoutPanelLeft,
      name: framed ? "Ready-Made Blocks" : "Curated Library",
      summary: framed
        ? "Each screen uses the same type scale, spacing and control styles."
        : "Find complete screens, layouts and individual controls in one place.",
    },
    {
      icon: Workflow,
      name: framed ? "Build with MCP" : "CLI Support",
      summary: framed
        ? "Ask an agent to find a block and check its component API before installing."
        : "Review the package scripts and use the CLI in your project.",
    },
  ];
  return (
    <ItemGroup aria-label="Highlights" className="gap-0">
      {benefits.map(({ icon: Icon, name, summary }, index) => (
        <div key={name} role="listitem">
          {index > 0 && <ItemSeparator className="my-0" />}
          <Item
            className={cn("flex-nowrap items-start rounded-none border-0", framed && "py-[19px]")}
          >
            <ItemMedia className="group-has-data-[slot=item-description]/item:translate-y-0">
              <IconTile
                variant={framed ? "frame" : "outline"}
                size={framed ? "default" : "sm"}
                className={framed ? undefined : "size-7"}
              >
                <Icon className={framed ? "size-4" : "size-3.5"} />
              </IconTile>
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0.5">
              <ItemTitle className="line-clamp-none">{name}</ItemTitle>
              <ItemDescription className="line-clamp-none leading-5">{summary}</ItemDescription>
            </ItemContent>
          </Item>
        </div>
      ))}
    </ItemGroup>
  );
}
