import { IconTile } from "@/components/reui/icon-tile";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { cn } from "@/lib/utils";

// Adapt free c-item-1 to a numbered process with the registry's IconTile frame.
export function NumberedStep({
  step,
  title,
  detail,
  highlighted,
  compact,
}: {
  step: number;
  title: string;
  detail: string;
  highlighted?: boolean;
  compact?: boolean;
}) {
  return (
    <Item
      asChild
      className={cn(
        "flex-nowrap items-start gap-2.5 rounded-none border-0 px-6 py-[22px]",
        compact && "px-5 py-3 first:pt-6 last:pb-6",
      )}
    >
      <li>
        <ItemMedia className="group-has-data-[slot=item-description]/item:translate-y-0">
          <IconTile
            variant="frame"
            size={compact ? "sm" : "default"}
            className={cn(
              "font-medium",
              !compact && "text-base",
              highlighted &&
                "border-lime-300 bg-lime-200 text-lime-950 after:border-lime-600/40 after:bg-lime-500",
            )}
          >
            {step}
          </IconTile>
        </ItemMedia>
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle className="line-clamp-none leading-5">{title}</ItemTitle>
          <ItemDescription className="line-clamp-none leading-5">{detail}</ItemDescription>
        </ItemContent>
      </li>
    </Item>
  );
}
