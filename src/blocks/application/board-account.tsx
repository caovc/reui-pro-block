import { Aperture, Box, Clock3, Hexagon, Layers3, Leaf, Orbit, Star } from "lucide-react";
import { Rating } from "@/components/reui/rating";
import { cn } from "@/lib/utils";
import type { CardData } from "./board-model";
import { DetailLine, Facts } from "./board-ui";

const symbols = [
  { Icon: Leaf, tone: "text-emerald-500" },
  { Icon: Layers3, tone: "text-indigo-500" },
  { Icon: Orbit, tone: "text-amber-500" },
  { Icon: Box, tone: "text-blue-500" },
  { Icon: Aperture, tone: "text-rose-500" },
  { Icon: Hexagon, tone: "text-purple-500" },
];

export function AccountMark({ name }: { name: string }) {
  const index =
    Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % symbols.length;
  const { Icon, tone } = symbols[index];
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2.5">
      <Icon className={cn("size-4.5 shrink-0", tone)} />
      <span className="truncate font-medium">{name}</span>
    </span>
  );
}

export function AccountRating({ value, label }: { value: number; label: string }) {
  return (
    <DetailLine icon={<Star />}>
      <Rating rating={value} size="sm" role="img" aria-label={label + " " + value + " out of 5"} />
    </DetailLine>
  );
}

export function AccountFooter({ item, due }: { item: CardData; due: string }) {
  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-muted-foreground">
      <Facts item={item} />
      <span className="inline-flex items-center gap-1">
        <Clock3 className="size-3.5" />
        {due}
      </span>
    </div>
  );
}
