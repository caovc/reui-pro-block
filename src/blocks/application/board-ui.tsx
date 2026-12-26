import { Calendar, File, Flag, MessageSquare, SquareCheck } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { palette } from "./board-definition";
import type { CardData, Stage, Tone } from "./board-model";

export type TileProps = {
  item: CardData;
  stage: Stage;
  update: (changes: Record<string, string>) => void;
};

export function PersonMark({ name, className }: { name: string; className?: string }) {
  const label = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <Avatar size="sm" aria-hidden className={cn("bg-card", className)}>
      <AvatarFallback>{label}</AvatarFallback>
    </Avatar>
  );
}

export function Person({
  name,
  detail,
  compact = false,
  className,
}: {
  name: string;
  detail?: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Item className={cn("min-w-0 flex-1 flex-nowrap gap-2 border-0 p-0", className)}>
      <ItemMedia className="group-has-data-[slot=item-description]/item:self-center">
        <PersonMark name={name} />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-0">
        <ItemTitle className={cn("block max-w-full truncate", compact && "text-xs")}>
          {name}
        </ItemTitle>
        {detail && <ItemDescription className="line-clamp-1 text-xs">{detail}</ItemDescription>}
      </ItemContent>
    </Item>
  );
}

export function Signal({
  label,
  tone = "slate",
  plain = false,
}: {
  label: string;
  tone?: Tone;
  plain?: boolean;
}) {
  const dot = (
    <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", palette[tone].dot)} />
  );
  return plain ? (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      {dot}
      {label}
    </span>
  ) : (
    <Badge variant="outline" className="gap-1.5">
      {dot}
      {label}
    </Badge>
  );
}

export function Meter({ label, value, tone }: { label: string; value: number; tone: Tone }) {
  return (
    <Progress aria-label={label} value={value} className={cn("h-1.5", palette[tone].indicator)} />
  );
}

export function Facts({ item, compact = false }: { item: CardData; compact?: boolean }) {
  const parts = [
    { Icon: File, count: item.files, label: "attachments" },
    { Icon: compact ? Calendar : SquareCheck, count: item.checks, label: "checklist items" },
    { Icon: compact ? Flag : MessageSquare, count: item.comments, label: "comments" },
  ];
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 text-xs text-muted-foreground tabular-nums",
        compact && "text-[11px]",
      )}
    >
      {parts.map(({ Icon, count, label }) => (
        <span key={label} className="inline-flex items-center gap-1">
          <Icon className="size-3.5" />
          {count}
          <span className="sr-only"> {label}</span>
        </span>
      ))}
    </div>
  );
}

export function DetailLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
      {icon}
      {children}
    </div>
  );
}
